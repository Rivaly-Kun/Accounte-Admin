import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import InventoryModal from "./InventoryModal";

const ResellApprovalsSection = ({
  id,
  approvals,
  marketOrders,
  onDecision,
  onEditBook,
}) => {
  const [activeTab, setActiveTab] = useState("pending");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // If there are no pending items, automatically jump to Approved to show all marketplace books
  useEffect(() => {
    const hasPending = approvals.some((item) => item.status === "pending");
    const hasApproved = approvals.some((item) => item.status === "approved");

    if (activeTab === "pending" && !hasPending && hasApproved) {
      setActiveTab("approved");
    }
  }, [approvals, marketOrders.length, activeTab]);

  console.log("🎯 ResellApprovalsSection - All approvals received:", approvals);
  console.log("🎯 Active tab:", activeTab);

  const normalizeItems = (items) => {
    if (!items) return [];
    if (Array.isArray(items)) return items;
    if (typeof items === "object") return Object.values(items);
    return [];
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "Unknown date";
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return String(timestamp);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Filter approvals based on active tab
  const isActivityTab = activeTab === "activity";
  const baseFilteredApprovals = isActivityTab
    ? marketOrders
    : approvals.filter((listing) => {
        console.log(`🔍 Checking listing ${listing.id}:`, {
          status: listing.status,
          listingStatus: listing.listingStatus,
          activeTab,
        });

        if (activeTab === "pending") return listing.status === "pending";
        if (activeTab === "approved") return listing.status === "approved";
        if (activeTab === "archived")
          return listing.listingStatus === "archived";
        return false;
      });

  // Apply search filter for approved tab
  const filteredApprovals = (() => {
    if (activeTab !== "approved" || !searchQuery.trim()) {
      return baseFilteredApprovals;
    }
    const query = searchQuery.toLowerCase();
    return baseFilteredApprovals.filter(
      (listing) =>
        listing.book?.toLowerCase().includes(query) ||
        listing.title?.toLowerCase().includes(query) ||
        listing.author?.toLowerCase().includes(query) ||
        listing.program?.toLowerCase().includes(query) ||
        listing.department?.toLowerCase().includes(query) ||
        listing.student?.toLowerCase().includes(query) ||
        listing.isbn?.toLowerCase().includes(query)
    );
  })();

  console.log(`✅ Filtered ${activeTab} listings:`, filteredApprovals);

  const tabs = [
    {
      id: "pending",
      label: "Pending",
      count: approvals.filter((a) => a.status === "pending").length,
    },
    {
      id: "approved",
      label: "Approved",
      count: approvals.filter((a) => a.status === "approved").length,
    },
    {
      id: "archived",
      label: "Archived",
      count: approvals.filter((a) => a.listingStatus === "archived").length,
    },
    {
      id: "activity",
      label: "Activity",
      count: marketOrders.length,
    },
  ];

  const handleEditClick = (listing) => {
    // Transform marketplace listing to inventory format for the modal
    setEditingListing({
      id: listing.id,
      title: listing.book,
      author: listing.author || "Unknown",
      isbn: listing.isbn || "",
      department: listing.program,
      condition: listing.condition,
      askingPrice:
        typeof listing.askingPrice === "string"
          ? Number(listing.askingPrice.replace(/[₱,]/g, ""))
          : listing.askingPrice,
      estimatedValue: listing.estimatedValue || listing.askingPrice,
      quantity: listing.quantity || 1,
      description: listing.description || "",
      image1Url: listing.image1Url || null,
      image2Url: listing.image2Url || null,
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingListing(null);
  };

  const handleSaveEdit = async (formData) => {
    setIsLoading(true);
    try {
      await onEditBook(editingListing.id, formData);
      setIsModalOpen(false);
      setEditingListing(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      id={id}
      className="space-y-4 rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-[#f0e2d3]/60"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#c69b86]">
            Marketplace Listings
          </p>
          <h2 className="text-2xl font-black text-[#3b1115]">
            Manage resell books
          </h2>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#f1e0d0] pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setSearchQuery("");
            }}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? "bg-[#4a0617] text-white"
                : "border border-[#f1e0d0] text-[#7d4a43] hover:border-[#4a0617] hover:text-[#4a0617]"
            }`}
          >
            {tab.label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === tab.id
                  ? "bg-white text-[#4a0617]"
                  : "bg-[#f0e2d3] text-[#7d4a43]"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search Bar for Approved Tab */}
      {activeTab === "approved" && (
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search by title, author, program, student, or ISBN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 rounded-2xl border border-[#f1e0d0] bg-white px-4 py-2 text-sm text-[#3b1115] shadow-sm outline-none focus:border-[#4a0617] focus:ring-2 focus:ring-[#4a0617]/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-sm font-semibold text-[#7d4a43] hover:text-[#4a0617]"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {filteredApprovals.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#f1e0d0] bg-white p-12 text-center">
          <span className="mb-3 text-5xl" aria-hidden>
            {isActivityTab ? "🛒" : "✅"}
          </span>
          <p className="text-sm font-semibold text-[#3b1115]">
            {isActivityTab ? "No marketplace orders" : "No pending approvals"}
          </p>
          <p className="text-xs text-[#b08978]">
            {isActivityTab
              ? "Student-to-student transactions will appear here"
              : "Resell requests will appear here for review"}
          </p>
        </div>
      ) : isActivityTab ? (
        <div className="space-y-3">
          {filteredApprovals.map((order) => {
            const items = normalizeItems(order.items);
            const primaryItem = items[0] || {};
            return (
              <div
                key={order.id || order.orderId}
                className="rounded-2xl border border-[#f1e0d0] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#c69b86]">
                      {order.orderId || order.id}
                    </p>
                    <p className="text-lg font-bold text-[#3b1115]">
                      {primaryItem.title ||
                        primaryItem.book ||
                        "Marketplace order"}
                    </p>
                    <p className="text-xs text-[#b08978]">
                      Buyer: {order.buyerName || order.buyerEmail || "Unknown"}
                    </p>
                    <p className="text-xs text-[#b08978]">
                      Seller:{" "}
                      {primaryItem.sellerName ||
                        order.sellerName ||
                        "Student seller"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-[#4a0617]">
                      {order.total || primaryItem.askingPrice || "₱0"}
                    </p>
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        order.status === "completed"
                          ? "bg-emerald-50 text-emerald-700"
                          : order.status === "failed"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {order.status || "pending"}
                    </span>
                    <p className="mt-1 text-xs text-[#b08978]">
                      {formatTimestamp(order.createdAt || order.placedAt)}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedActivity(order);
                      setIsActivityModalOpen(true);
                    }}
                    className="rounded-xl border border-[#4a0617] px-4 py-2 text-sm font-semibold text-[#4a0617] transition hover:bg-[#f8f4f0]"
                  >
                    View Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredApprovals.map((listing) => (
            <div
              key={listing.id}
              className="rounded-2xl border border-[#f1e0d0] bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#3b1115]">
                    {listing.book}
                  </p>
                  <p className="text-xs text-[#b08978]">
                    {listing.student} • {listing.program}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-black text-[#4a0617]">
                    {listing.askingPrice}
                  </p>
                  <p className="text-xs text-[#b08978]">
                    est. MSRP {listing.marketPrice}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-[#7d4a43]">
                <span className="rounded-full bg-[#f7efe6] px-3 py-1 text-xs font-semibold text-[#c68573]">
                  {listing.condition}
                </span>
                <span className="text-xs text-[#b08978]">
                  Photos: {listing.photos} files
                </span>
                <span className="text-xs text-[#b08978]">
                  Requested {listing.requestedAgo}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {activeTab === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedListing(listing);
                        setIsDetailsModalOpen(true);
                      }}
                      className="flex-1 rounded-xl border border-[#4a0617] px-4 py-2 text-sm font-semibold text-[#4a0617] transition hover:bg-[#f8f4f0]"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecision(listing, "approved")}
                      className="flex-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecision(listing, "rejected")}
                      className="flex-1 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </>
                )}
                {(activeTab === "approved" || activeTab === "archived") && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleEditClick(listing)}
                      className="flex-1 rounded-xl bg-[#4a0617] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#6d1b2c]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDecision(
                          listing,
                          listing.listingStatus === "archived"
                            ? "unarchive"
                            : "archive"
                        )
                      }
                      className={`flex-1 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                        listing.listingStatus === "archived"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-800"
                      }`}
                    >
                      {listing.listingStatus === "archived"
                        ? "Unarchive"
                        : "Archive"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Are you sure you want to delete "${listing.book}"? This action cannot be undone.`
                          )
                        ) {
                          onDecision(listing, "delete");
                        }
                      }}
                      className="flex-1 rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 transition hover:border-red-500 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <InventoryModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveEdit}
        editingBook={editingListing}
        isLoading={isLoading}
      />

      {/* Listing Details Modal */}
      {isDetailsModalOpen && selectedListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="border-b border-[#f1e0d0] bg-[#fdf6ef] px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#c69b86]">
                  Listing Details
                </p>
                <h3 className="text-xl font-bold text-[#3b1115]">
                  {selectedListing.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsDetailsModalOpen(false);
                  setSelectedListing(null);
                }}
                className="text-2xl text-[#8b6f5f] hover:text-[#4a0617]"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Images */}
              <div className="grid grid-cols-2 gap-4">
                {selectedListing.image1Url && (
                  <img
                    src={selectedListing.image1Url}
                    alt="Front"
                    className="w-full rounded-lg object-cover h-48"
                  />
                )}
                {selectedListing.image2Url && (
                  <img
                    src={selectedListing.image2Url}
                    alt="Back"
                    className="w-full rounded-lg object-cover h-48"
                  />
                )}
              </div>

              {/* Book Info */}
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                    Title
                  </p>
                  <p className="text-lg font-bold text-[#3b1115]">
                    {selectedListing.title}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                    Author
                  </p>
                  <p className="text-sm text-[#3b1115]">
                    {selectedListing.author}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                      ISBN
                    </p>
                    <p className="text-sm text-[#3b1115] font-mono">
                      {selectedListing.isbn || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                      Department
                    </p>
                    <p className="text-sm text-[#3b1115]">
                      {selectedListing.department}
                    </p>
                  </div>
                </div>
              </div>

              {/* Pricing & Condition */}
              <div className="rounded-2xl border border-[#f1e0d0] bg-[#fdf6ef] p-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                      Asking Price
                    </p>
                    <p className="text-lg font-bold text-[#4a0617]">
                      ₱{selectedListing.askingPrice}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                      Est. Value
                    </p>
                    <p className="text-lg font-bold text-[#7d4a43]">
                      ₱{selectedListing.estimatedValue}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                      Condition
                    </p>
                    <span className="inline-block rounded-full bg-[#f7efe6] px-3 py-1 text-xs font-semibold text-[#c68573] capitalize">
                      {selectedListing.condition}
                    </span>
                  </div>
                </div>
              </div>

              {/* Seller Info */}
              <div className="rounded-2xl border border-[#f1e0d0] bg-[#fdf6ef] p-4">
                <h4 className="mb-3 text-sm font-bold text-[#3b1115]">
                  Seller Information
                </h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-[#8b6f5f]">Name</p>
                    <p className="font-semibold text-[#3b1115]">
                      {selectedListing.sellerName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#8b6f5f]">Email</p>
                    <p className="font-semibold text-[#3b1115] text-xs">
                      {selectedListing.sellerEmail}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-[#8b6f5f]">Seller ID</p>
                    <p className="font-semibold text-[#3b1115] text-xs font-mono">
                      {selectedListing.sellerId}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              {selectedListing.description && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                    Description
                  </p>
                  <p className="text-sm text-[#3b1115] leading-relaxed">
                    {selectedListing.description}
                  </p>
                </div>
              )}

              {/* Added Date */}
              <div className="text-xs text-[#b08978]">
                Listed on{" "}
                {new Date(selectedListing.addedAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => {
                  setIsDetailsModalOpen(false);
                  setSelectedListing(null);
                }}
                className="w-full rounded-lg border border-[#f1e0d0] px-4 py-2 text-sm font-semibold text-[#3b1115] transition hover:bg-[#f8f4f0]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Marketplace Activity Modal */}
      {isActivityModalOpen && selectedActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="border-b border-[#f1e0d0] bg-[#fdf6ef] px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#c69b86]">
                  Marketplace Activity
                </p>
                <h3 className="text-xl font-bold text-[#3b1115]">
                  {selectedActivity.orderId || selectedActivity.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsActivityModalOpen(false);
                  setSelectedActivity(null);
                }}
                className="text-2xl text-[#8b6f5f] hover:text-[#4a0617]"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                    Buyer
                  </p>
                  <p className="font-semibold text-[#3b1115]">
                    {selectedActivity.buyerName ||
                      selectedActivity.buyerEmail ||
                      "Unknown"}
                  </p>
                  <p className="text-xs text-[#b08978]">
                    {selectedActivity.buyerEmail || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86]">
                    Status
                  </p>
                  <span className="inline-flex rounded-full bg-[#f7efe6] px-3 py-1 text-xs font-semibold text-[#c68573] capitalize">
                    {selectedActivity.status || "pending"}
                  </span>
                  <p className="mt-2 text-xs text-[#b08978]">
                    {formatTimestamp(selectedActivity.createdAt)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c69b86] mb-2">
                  Items
                </p>
                <div className="space-y-2">
                  {normalizeItems(selectedActivity.items).map((item, idx) => (
                    <div
                      key={`${
                        selectedActivity.id || selectedActivity.orderId
                      }-${idx}`}
                      className="rounded-2xl border border-[#f1e0d0] bg-[#fdf6ef] p-4"
                    >
                      <p className="text-sm font-semibold text-[#3b1115]">
                        {item.title || item.book}
                      </p>
                      <p className="text-xs text-[#b08978]">
                        Seller: {item.sellerName || "Student seller"}
                      </p>
                      <p className="text-xs text-[#b08978]">
                        Price:{" "}
                        {item.askingPrice || selectedActivity.total || "₱0"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#f1e0d0] bg-[#fdf6ef] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#7d4a43]">Total</p>
                  <p className="text-lg font-black text-[#4a0617]">
                    {selectedActivity.total || "₱0"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <InventoryModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveEdit}
        editingBook={editingListing}
        isLoading={isLoading}
      />
    </section>
  );
};

ResellApprovalsSection.propTypes = {
  id: PropTypes.string.isRequired,
  approvals: PropTypes.arrayOf(PropTypes.object).isRequired,
  marketOrders: PropTypes.arrayOf(PropTypes.object),
  onDecision: PropTypes.func.isRequired,
  onEditBook: PropTypes.func.isRequired,
};

ResellApprovalsSection.defaultProps = {
  marketOrders: [],
};

export default ResellApprovalsSection;
