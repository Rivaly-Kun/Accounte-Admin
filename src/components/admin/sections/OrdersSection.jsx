import { useState, useRef, useEffect } from "react";
import PropTypes from "prop-types";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { ref, get, getDatabase } from "firebase/database";
import {
  adminOverlay,
  adminShell,
  badgeSoft,
  dangerButton,
  ghostButton,
  headingLabel,
  panelSurface,
  primaryButton,
  secondaryButton,
  statusBadges,
  surfaceMuted,
} from "../theme";

const statusStyles = statusBadges;

const formatPeso = (value) => {
  const numeric = Number(value) || 0;
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(numeric);
};

const formatDate = (timestamp) => {
  if (!timestamp) return "N/A";
  const date = new Date(timestamp);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const OrdersSection = ({
  id,
  orders,
  onUpdateStatus,
  onRevertOrder,
  users = [],
}) => {
  const [activeTab, setActiveTab] = useState("pending");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [buyerInfo, setBuyerInfo] = useState({ firstName: "", lastName: "" });

  // Fetch buyer name from Firebase members collection
  const fetchBuyerName = async (userId) => {
    console.log("=== FETCHING BUYER INFO ===");
    console.log("userId:", userId);
    console.log("selectedOrder:", selectedOrder);

    try {
      const db = getDatabase();
      console.log("Database ref:", db);

      const memberRef = ref(db, `members/${userId}`);
      console.log("Member ref path:", `members/${userId}`);

      const snapshot = await get(memberRef);
      console.log("Snapshot exists:", snapshot.exists());
      console.log("Snapshot value:", snapshot.val());

      if (snapshot.exists()) {
        const data = snapshot.val();
        console.log("Data from Firebase:", data);
        console.log("firstName:", data.firstName);
        console.log("lastName:", data.lastName);

        setBuyerInfo({
          firstName: data.firstName || "",
          lastName: data.lastName || "",
        });
        console.log("State updated with:", {
          firstName: data.firstName,
          lastName: data.lastName,
        });
      } else {
        console.log("No data found at path members/" + userId);
      }
    } catch (error) {
      console.error("Error fetching buyer info:", error);
      console.error("Error code:", error.code);
      console.error("Error message:", error.message);
    }
  };

  // Fetch buyer info when modal opens
  useEffect(() => {
    console.log("=== useEffect TRIGGERED ===");
    console.log("isModalOpen:", isModalOpen);
    console.log("selectedOrder:", selectedOrder);

    if (isModalOpen && selectedOrder) {
      console.log(
        "Calling fetchBuyerName with:",
        selectedOrder.userId || selectedOrder.buyerId
      );
      fetchBuyerName(selectedOrder.userId || selectedOrder.buyerId);
    } else {
      console.log(
        "Conditions not met - isModalOpen:",
        isModalOpen,
        "selectedOrder:",
        !!selectedOrder
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModalOpen, selectedOrder?.id]);

  const normalizeItems = (order) => {
    if (!order || !order.items) return [];
    if (Array.isArray(order.items)) return order.items;
    if (typeof order.items === "object") return Object.values(order.items);
    return [];
  };

  // Helper to get book title from items array
  const getBookTitle = (order) => {
    if (order.bookTitle) return order.bookTitle;
    const items = normalizeItems(order);
    const first = items[0];
    if (first) {
      return first.title || first.book || first.id || "Unknown Book";
    }
    return "Unknown Book";
  };

  // Helper to get buyer name from users
  const getBuyerDisplayName = (order) => {
    const userId = order.userId || order.buyerId;
    const user = users.find((u) => u.id === userId);
    if (user && user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return order.buyerName || order.buyer || "Unknown";
  };

  // Helper to get seller name
  const getSellerDisplayName = (order) => {
    if (order.sellerType === "admin" || order.sellerId === "admin") {
      return "Admin Store";
    }
    return order.sellerName || order.seller || "Unknown";
  };

  const stats = {
    pending: orders.filter((o) => o.status === "pending").length,
    approved: orders.filter((o) => o.status === "approved").length,
    completed: orders.filter((o) => o.status === "completed").length,
    rejected: orders.filter((o) => o.status === "rejected").length,
  };

  const filteredOrders = orders.filter((order) => order.status === activeTab);

  const pdfRef = useRef(null);

  const downloadPDF = async () => {
    if (!pdfRef.current) return;

    try {
      const canvas = await html2canvas(pdfRef.current, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pageHeight = pdf.internal.pageSize.getHeight();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const imgHeight = (canvas.height * pageWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, pageWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pageWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`Order-${selectedOrder.id}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
    }
  };

  const tabs = [
    { id: "pending", label: "Pending", count: stats.pending, color: "amber" },
    {
      id: "approved",
      label: "Approved",
      count: stats.approved,
      color: "emerald",
    },
    {
      id: "completed",
      label: "Completed",
      count: stats.completed,
      color: "sky",
    },
    { id: "rejected", label: "Rejected", count: stats.rejected, color: "rose" },
  ];

  const showActionsColumn = ["pending", "approved", "completed"].includes(
    activeTab
  );

  return (
    <section id={id} className={`${panelSurface} space-y-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={headingLabel}>orders</p>
          <h2 className="text-2xl font-semibold text-slate-900">
            Fulfillment queue
          </h2>
          <p className="text-sm text-slate-500">
            Track pending approvals, pickups, and archived outcomes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span className={`${badgeSoft} text-emerald-700`}>
            Review & approve orders
          </span>
          <span className={`${badgeSoft}`}>{orders.length} total</span>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
              activeTab === tab.id
                ? "border-emerald-200 bg-emerald-50/70 text-emerald-800 shadow-sm"
                : "border-slate-100 bg-white/80 text-slate-500 hover:border-emerald-100 hover:text-emerald-700"
            }`}
          >
            <div className="flex items-center justify-between">
              <span>{tab.label}</span>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                {tab.count}
              </span>
            </div>
            <p className="text-xs font-normal text-slate-400">
              {tab.label} orders
            </p>
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div
          className={`${surfaceMuted} flex flex-col items-center text-center`}
        >
          <span className="mb-3 text-5xl" aria-hidden>
            📦
          </span>
          <p className="text-sm font-semibold text-slate-900">
            No {activeTab} orders
          </p>
          <p className="text-xs text-slate-500">
            {activeTab === "pending"
              ? "Orders awaiting review will appear here"
              : `${
                  activeTab.charAt(0).toUpperCase() + activeTab.slice(1)
                } orders will appear once processed`}
          </p>
        </div>
      ) : (
        <div className="overflow-auto rounded-3xl border border-slate-100/80 bg-white/90 shadow-sm">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-400">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Book</th>
                <th className="px-5 py-3">Buyer</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Status</th>
                {showActionsColumn && <th className="px-5 py-3">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-900">
              {filteredOrders.map((order, idx) => (
                <tr
                  key={
                    order.id
                      ? `${order.id}-${order.userId || order.buyerId || idx}`
                      : idx
                  }
                  className="bg-white transition hover:bg-emerald-50/40 even:bg-slate-50/60"
                >
                  <td className="px-5 py-4">
                    <p className="font-mono text-xs text-slate-500">
                      {order.id?.substring(0, 8) || "N/A"}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">
                      {getBookTitle(order)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Qty:{" "}
                      {normalizeItems(order)[0]?.quantity ||
                        order.quantity ||
                        1}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-slate-900">
                      {getBuyerDisplayName(order)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {order.buyerEmail || order.buyerId || "N/A"}
                    </p>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-900">
                    {formatPeso(
                      order.total || order.totalAmount || order.price || 0
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    {formatDate(order.createdAt || order.placedAt)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        statusStyles[order.status] || statusStyles.pending
                      }`}
                    >
                      {order.status || "pending"}
                    </span>
                  </td>
                  {showActionsColumn && (
                    <td className="px-5 py-4">
                      {activeTab === "pending" && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(order, "approved")}
                            className={`${primaryButton} px-3 py-1.5 text-xs`}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(order, "rejected")}
                            className={`${dangerButton} px-3 py-1.5 text-xs`}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                      {activeTab === "approved" && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrder(order);
                              setIsModalOpen(true);
                            }}
                            className={`${ghostButton} border px-3 py-1.5 text-xs`}
                          >
                            View details
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(order, "completed")}
                            className={`${primaryButton} px-3 py-1.5 text-xs`}
                          >
                            Mark completed
                          </button>
                        </div>
                      )}
                      {activeTab === "completed" && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(order);
                            setIsModalOpen(true);
                          }}
                          className={`${ghostButton} border px-3 py-1.5 text-xs`}
                        >
                          View details
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Order Details Modal */}
      {isModalOpen && selectedOrder && (
        <div className={adminOverlay}>
          <div className={`${adminShell} max-w-3xl`}>
            <div ref={pdfRef} className="space-y-6 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className={headingLabel}>order details</p>
                  <h3 className="text-2xl font-semibold text-slate-900">
                    #{selectedOrder.id}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {formatDate(
                      selectedOrder.createdAt || selectedOrder.placedAt
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setSelectedOrder(null);
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 text-xl text-slate-500 transition hover:text-emerald-600"
                >
                  ×
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className={`${surfaceMuted}`}>
                  <p className={headingLabel}>status</p>
                  <span
                    className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      statusStyles[selectedOrder.status] || statusStyles.pending
                    }`}
                  >
                    {selectedOrder.status || "pending"}
                  </span>
                </div>
                <div className={`${surfaceMuted}`}>
                  <p className={headingLabel}>amount</p>
                  <p className="mt-2 text-lg font-semibold text-slate-900">
                    {formatPeso(
                      selectedOrder.total ||
                        selectedOrder.totalAmount ||
                        selectedOrder.price ||
                        0
                    )}
                  </p>
                </div>
                <div className={`${surfaceMuted}`}>
                  <p className={headingLabel}>buyer id</p>
                  <p className="mt-2 font-mono text-xs text-slate-500">
                    {selectedOrder.userId?.substring(0, 12) || "N/A"}
                  </p>
                </div>
                <div className={`${surfaceMuted}`}>
                  <p className={headingLabel}>order ref</p>
                  <p className="mt-2 font-mono text-xs text-slate-500">
                    {selectedOrder.orderId || selectedOrder.id}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className={`${surfaceMuted}`}>
                  <h4 className="text-sm font-semibold text-slate-900">
                    Buyer information
                  </h4>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {buyerInfo.firstName && buyerInfo.lastName
                      ? `${buyerInfo.firstName} ${buyerInfo.lastName}`
                      : "Loading..."}
                  </p>
                  <p className="text-xs text-slate-500">
                    {selectedOrder.buyerEmail ||
                      selectedOrder.userId ||
                      selectedOrder.buyerId ||
                      "N/A"}
                  </p>
                </div>
                <div className={`${surfaceMuted}`}>
                  <h4 className="text-sm font-semibold text-slate-900">
                    Seller information
                  </h4>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {getSellerDisplayName(selectedOrder)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {selectedOrder.pickupLocation || "Pickup to be coordinated"}
                  </p>
                </div>
              </div>

              <div className={`${surfaceMuted} space-y-3`}>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Items ordered
                  </h4>
                  <span className={`${badgeSoft} text-emerald-700`}>
                    {normalizeItems(selectedOrder).length || 0} titles
                  </span>
                </div>
                <div className="space-y-3">
                  {normalizeItems(selectedOrder).length > 0 ? (
                    normalizeItems(selectedOrder).map((item, idx) => (
                      <div
                        key={idx}
                        className="flex gap-3 rounded-2xl border border-white/80 bg-white/95 p-3 shadow-sm"
                      >
                        {item.image1Url && (
                          <img
                            src={item.image1Url}
                            alt="Book cover"
                            className="h-16 w-12 rounded-xl object-cover"
                          />
                        )}
                        <div className="flex-1">
                          <p className="font-semibold text-slate-900">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.author}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Qty: {item.quantity || 1} ×{" "}
                            {formatPeso(item.askingPrice || item.price || 0)}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">No items recorded</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 border-t border-emerald-50/70 pt-4">
                <button
                  type="button"
                  onClick={downloadPDF}
                  className={`${primaryButton} flex-1 justify-center`}
                >
                  📥 Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setSelectedOrder(null);
                  }}
                  className={`${secondaryButton} flex-1 justify-center`}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

OrdersSection.propTypes = {
  id: PropTypes.string.isRequired,
  orders: PropTypes.arrayOf(PropTypes.object).isRequired,
  onUpdateStatus: PropTypes.func.isRequired,
  onRevertOrder: PropTypes.func.isRequired,
  users: PropTypes.arrayOf(PropTypes.object),
};

export default OrdersSection;
