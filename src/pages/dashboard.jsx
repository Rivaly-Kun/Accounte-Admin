/* eslint-disable react-hooks/purity */
import { useEffect, useMemo, useState } from "react";
import { onValue, push, ref, set, update, remove } from "firebase/database";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";
import { signOut } from "firebase/auth";
import Sidebar from "../components/admin/Sidebar";
import TopBar from "../components/admin/TopBar";
import OverviewSection from "../components/admin/sections/OverviewSection";
import UsersSection from "../components/admin/sections/UsersSection";
import OrdersSection from "../components/admin/sections/OrdersSection";
import InventorySection from "../components/admin/sections/InventorySection";
import PaymentsSection from "../components/admin/sections/PaymentsSection";
import ResellApprovalsSection from "../components/admin/sections/ResellApprovalsSection";
import ReportsSection from "../components/admin/sections/ReportsSection";
import ActivitySection from "../components/admin/sections/ActivitySection";
import EmptyState from "../components/admin/EmptyState";
import { db, storage, auth } from "../services/firebase";

const navItems = [
  { id: "overview", label: "Dashboard", icon: "📊", description: "Pulse" },
  { id: "users", label: "Users", icon: "👥", description: "Roster" },
  { id: "orders", label: "Orders", icon: "📦", description: "Fulfillment" },
  { id: "inventory", label: "Inventory", icon: "📚", description: "Stock" },
  { id: "payments", label: "Payments", icon: "💳", description: "Wallet" },
  { id: "reports", label: "Reports", icon: "🚩", description: "Incidents" },
  { id: "approvals", label: "Resell", icon: "✔️", description: "Review" },
  { id: "activity", label: "Activity", icon: "🕒", description: "Logs" },
];

const DB_ROOT = "adminPortal";
const DB_PATHS = {
  users: `${DB_ROOT}/users`,
  orders: `${DB_ROOT}/orders`,
  inventory: `${DB_ROOT}/inventory`,
  books: `${DB_ROOT}/inventory/books`,
  payments: `${DB_ROOT}/payments`,
  approvals: `${DB_ROOT}/resellQueue`,
  listings: `${DB_ROOT}/listings`,
  activity: `${DB_ROOT}/activityLog`,
  quickActions: `${DB_ROOT}/quickActions`,
  reports: "reports",
  clientMembers: "members",
  clientOrders: "orders",
  clientSellerOrders: "sellerOrders",
};

const FALLBACK_QUICK_ACTIONS = [
  {
    id: "qa-pending-orders",
    label: "Review pending orders",
    description: "Jump to orders queue",
    icon: "📦",
    shortcut: "Shift+O",
    targetNav: "orders",
  },
  {
    id: "qa-review-reports",
    label: "Investigate reports",
    description: "Open student incident reports",
    icon: "🚩",
    shortcut: "Shift+R",
    targetNav: "reports",
  },
  {
    id: "qa-resell-queue",
    label: "Approve resell books",
    description: "Go to marketplace approvals",
    icon: "🛒",
    shortcut: "Shift+A",
    targetNav: "approvals",
  },
];

const EMPTY_DATA = {
  users: [],
  orders: [],
  marketOrders: [],
  inventory: [],
  books: [],
  payments: [],
  approvals: [],
  listings: [],
  activity: [],
  quickActions: [],
  reports: [],
};

const pesoFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

const formatPeso = (value) => pesoFormatter.format(Number(value) || 0);

const parseCurrencyValue = (value) => {
  const numeric = Number(String(value ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(numeric) ? numeric : 0;
};

const ensureArray = (value) => {
  if (!value) {
    return [];
  }
  if (Array.isArray(value)) {
    return value
      .map((entry, index) =>
        entry
          ? {
              ...entry,
              id: entry.id ?? `item-${index}`,
              _pathId: entry._pathId ?? entry.id ?? String(index),
            }
          : null
      )
      .filter(Boolean);
  }
  return Object.entries(value).map(([key, entry]) => ({
    ...(entry ?? {}),
    id: entry?.id ?? key,
    _pathId: key,
  }));
};

const relativeTimeFrom = (timestamp) => {
  if (!timestamp) {
    return "moments ago";
  }
  const numeric = Number(timestamp);
  if (Number.isNaN(numeric)) {
    return "moments ago";
  }
  const diffMs = Date.now() - numeric;
  if (diffMs < 60_000) {
    return "just now";
  }
  const diffMinutes = Math.round(diffMs / 60_000);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
};

const normalizeRecords = (key, value) => {
  const base = ensureArray(value);
  if (key === "activity") {
    return base
      .map((item) => {
        const createdAt = Number(item.createdAt ?? Date.now());
        return {
          ...item,
          createdAt,
          timestamp:
            item.timestamp ??
            new Date(createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
        };
      })
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  }
  if (key === "inventory") {
    return base.map((item) => {
      const available = Number(item.available ?? 0);
      const capacity =
        Number(item.capacity ?? item.capacityPercent ?? 100) || 100;
      const capacityPercent =
        item.capacityPercent ??
        Math.min(100, Math.round((available / capacity) * 100));
      return {
        ...item,
        available,
        reserved: Number(item.reserved ?? 0),
        capacityPercent,
      };
    });
  }
  if (key === "books") {
    // Normalize inventory books data
    return base.map((item) => ({
      ...item,
      title: item.title || "Untitled Book",
      author: item.author || "Unknown Author",
      department: item.department || "General",
      condition: item.condition || "good",
      quantity: Number(item.quantity) || 0,
      askingPrice: Number(item.askingPrice) || 0,
      estimatedValue:
        Number(item.estimatedValue) || Number(item.askingPrice) || 0,
      status: item.status || "available",
      addedAt: item.addedAt || Date.now(),
    }));
  }
  if (key === "listings") {
    return base
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
      .map((item) => ({
        ...item,
        updatedAgo: item.updatedAgo ?? relativeTimeFrom(item.updatedAt),
      }));
  }
  if (key === "reports") {
    console.log("📋 REPORTS - Raw base data:", base);
    const normalized = base
      .map((item) => {
        const createdAt =
          Number(item.createdAt) || Date.parse(item.timestamp) || Date.now();
        console.log(
          `📋 REPORTS - Processing item ${item.reportId}:`,
          item,
          "createdAt:",
          createdAt
        );
        return {
          ...item,
          status: item.status || "pending",
          createdAt,
          timestamp: item.timestamp || new Date(createdAt).toISOString(),
        };
      })
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    console.log("📋 REPORTS - Normalized array:", normalized);
    return normalized;
  }
  return base;
};

const extractItemsList = (order) => {
  if (!order?.items) return [];
  if (Array.isArray(order.items)) return order.items;
  if (typeof order.items === "object") return Object.values(order.items);
  return [];
};

const dedupeOrders = (orders) => {
  const map = new Map();
  orders.forEach((order) => {
    const key = order.id || order._pathId;
    const safeKey =
      key || `${order.userId || order.buyerId || ""}:${order.sellerId || ""}`;
    if (!map.has(safeKey)) {
      map.set(safeKey, order);
    }
  });
  return Array.from(map.values());
};

const normalizeOrderShape = (order, { id, userId, sellerId }) => {
  const normalizedItems = Array.isArray(order?.items)
    ? order.items
    : order?.items && typeof order.items === "object"
    ? Object.values(order.items)
    : [];
  const firstItem = normalizedItems[0] || {};
  const derivedBookTitle =
    order?.bookTitle || firstItem.title || firstItem.book || firstItem.id || "";
  const derivedTotal = Number(
    order?.total ??
      order?.totalAmount ??
      order?.price ??
      firstItem.askingPrice ??
      0
  );

  return {
    id,
    _pathId: id,
    userId,
    sellerId,
    ...order,
    items: normalizedItems,
    bookTitle: derivedBookTitle,
    total: derivedTotal,
    orderType: order?.orderType || "standard",
    status: order?.status || "pending",
    createdAt: order?.createdAt || order?.placedAt || Date.now(),
  };
};

const isAdminManagedOrder = (order) => {
  if (!order) return false;
  if (order.requiresAdminReview) return true;
  if (order.sellerType === "admin" || order.sellerId === "admin") {
    return true;
  }
  return extractItemsList(order).some(
    (item) =>
      item?.sellerType === "admin" ||
      !item?.sellerId ||
      item?.sellerId === "admin"
  );
};

const isPending = (item) => {
  console.log("🔍 Checking item status:", item?.status, "Item:", item);
  return (item?.status ?? "pending") === "pending";
};

function Dashboard() {
  const [activeNav, setActiveNav] = useState(navItems[0].id);
  const [adminData, setAdminData] = useState(EMPTY_DATA);
  const [isStreaming, setIsStreaming] = useState(true);
  const [dataError, setDataError] = useState("");
  const [lastSynced, setLastSynced] = useState(null);

  useEffect(() => {
    const unsubscribers = [];
    let loadCounter = 0;
    const totalPaths = Object.keys(DB_PATHS).length;

    const markLoaded = () => {
      loadCounter += 1;
      if (loadCounter >= totalPaths) {
        setIsStreaming(false);
      }
    };

    // Subscribe to all admin portal paths
    Object.entries(DB_PATHS).forEach(([key, path]) => {
      console.log(`📡 Subscribing to ${key} at path: ${path}`);
      // Skip client-side paths for now, we'll aggregate them
      if (
        key === "clientUsers" ||
        key === "clientOrders" ||
        key === "clientSellerOrders"
      ) {
        markLoaded();
        return;
      }

      const pathRef = ref(db, path);
      const unsubscribe = onValue(
        pathRef,
        (snapshot) => {
          console.log(`✅ Received data for ${key}:`, snapshot.val());
          setAdminData((prev) => ({
            ...prev,
            [key]: normalizeRecords(key, snapshot.val()),
          }));
          setLastSynced(Date.now());
          markLoaded();
        },
        (error) => {
          console.error(`Failed to subscribe to ${key}`, error);
          setDataError(
            "Unable to sync admin data. Check your Firebase Realtime Database rules and network."
          );
          markLoaded();
        }
      );
      unsubscribers.push(unsubscribe);
    });

    // Aggregate all user data from the client side (members collection)
    // We need to combine members data with marketplace data to get emails
    const membersRef = ref(db, "members");
    const marketplaceRef = ref(db, "marketplace");
    const ordersRootRef = ref(db, "orders");
    const sellerOrdersRootRef = ref(db, "sellerOrders");
    const marketOrdersRef = ref(db, "marketOrders");

    // Helper function to build user data with enrichment from other sources
    const buildEnrichedUsers = (
      membersData,
      marketplaceData,
      ordersData,
      sellerOrdersData,
      marketOrdersData
    ) => {
      if (!membersData) return [];

      // Build email lookup from marketplace listings
      const emailLookup = {};
      if (marketplaceData) {
        Object.values(marketplaceData).forEach((listing) => {
          if (listing.sellerId && listing.sellerEmail) {
            emailLookup[listing.sellerId] = listing.sellerEmail;
          }
          if (listing.seller?.uid && listing.seller?.email) {
            emailLookup[listing.seller.uid] = listing.seller.email;
          }
        });
      }

      // Also get emails from orders
      if (ordersData) {
        Object.entries(ordersData).forEach(([userId, userOrders]) => {
          if (userOrders && typeof userOrders === "object") {
            Object.values(userOrders).forEach((order) => {
              if (order.buyerEmail) {
                emailLookup[userId] = order.buyerEmail;
              }
            });
          }
        });
      }

      // Get emails from market orders
      if (marketOrdersData) {
        Object.entries(marketOrdersData).forEach(([userId, userOrders]) => {
          if (userOrders && typeof userOrders === "object") {
            Object.values(userOrders).forEach((order) => {
              if (order.buyerEmail) {
                emailLookup[userId] = order.buyerEmail;
              }
            });
          }
        });
      }

      // Count items listed per seller from marketplace
      const itemsListedCount = {};
      if (marketplaceData) {
        Object.values(marketplaceData).forEach((listing) => {
          const sellerId = listing.sellerId || listing.seller?.uid;
          if (sellerId) {
            itemsListedCount[sellerId] = (itemsListedCount[sellerId] || 0) + 1;
          }
        });
      }

      // Count items sold per seller from completed seller orders
      const itemsSoldCount = {};
      if (sellerOrdersData) {
        Object.entries(sellerOrdersData).forEach(([sellerId, sellerOrders]) => {
          if (sellerOrders && typeof sellerOrders === "object") {
            Object.values(sellerOrders).forEach((order) => {
              if (order.status === "completed") {
                itemsSoldCount[sellerId] =
                  (itemsSoldCount[sellerId] || 0) + (order.items?.length || 1);
              }
            });
          }
        });
      }

      return Object.entries(membersData).map(([uid, userData]) => ({
        id: uid,
        uid,
        name:
          `${userData.firstName || ""} ${userData.lastName || ""}`.trim() ||
          userData.displayName ||
          emailLookup[uid]?.split("@")[0] ||
          "Unknown",
        email: emailLookup[uid] || userData.email || "No email",
        studentId: userData.studentId || uid.substring(0, 8),
        program: userData.program || "Not specified",
        department: userData.department || "General",
        itemsSold: itemsSoldCount[uid] || userData.itemsSold || 0,
        itemsListed: itemsListedCount[uid] || userData.itemsListed || 0,
        status: userData.status || "active",
        isVerified: userData.isVerified || false,
        createdAt: userData.createdAt || Date.now(),
        photoURL: userData.profileImageUrl || userData.photoURL,
        coverPhotoUrl: userData.coverPhotoUrl,
        firstName: userData.firstName,
        lastName: userData.lastName,
      }));
    };

    // Cache for enrichment data
    let cachedMembers = null;
    let cachedMarketplace = null;
    let cachedOrders = null;
    let cachedSellerOrders = null;
    let cachedMarketOrders = null;

    const updateUsersWithEnrichment = () => {
      if (cachedMembers) {
        const enrichedUsers = buildEnrichedUsers(
          cachedMembers,
          cachedMarketplace,
          cachedOrders,
          cachedSellerOrders,
          cachedMarketOrders
        );
        console.log("✅ Enriched users:", enrichedUsers);
        setAdminData((prev) => ({
          ...prev,
          users: enrichedUsers,
        }));
        setLastSynced(Date.now());
      }
    };

    const membersUnsub = onValue(
      membersRef,
      (snapshot) => {
        cachedMembers = snapshot.val();
        console.log("🔍 Members snapshot:", cachedMembers);
        if (!cachedMembers) {
          console.log("❌ No members data found");
        }
        updateUsersWithEnrichment();
        markLoaded();
      },
      (error) => {
        console.error("❌ Failed to load members", error);
        markLoaded();
      }
    );
    unsubscribers.push(membersUnsub);

    // Subscribe to marketplace for email enrichment
    const marketplaceEnrichUnsub = onValue(
      marketplaceRef,
      (snapshot) => {
        cachedMarketplace = snapshot.val();
        updateUsersWithEnrichment();
      },
      () => {}
    );
    unsubscribers.push(marketplaceEnrichUnsub);

    // Subscribe to orders for email enrichment
    const ordersEnrichUnsub = onValue(
      ordersRootRef,
      (snapshot) => {
        cachedOrders = snapshot.val();
        updateUsersWithEnrichment();
      },
      () => {}
    );
    unsubscribers.push(ordersEnrichUnsub);

    // Subscribe to seller orders for sold count
    const sellerOrdersEnrichUnsub = onValue(
      sellerOrdersRootRef,
      (snapshot) => {
        cachedSellerOrders = snapshot.val();
        updateUsersWithEnrichment();
      },
      () => {}
    );
    unsubscribers.push(sellerOrdersEnrichUnsub);

    // Subscribe to market orders for email enrichment
    const marketOrdersEnrichUnsub = onValue(
      marketOrdersRef,
      (snapshot) => {
        cachedMarketOrders = snapshot.val();
        updateUsersWithEnrichment();
      },
      () => {}
    );
    unsubscribers.push(marketOrdersEnrichUnsub);

    // Aggregate all orders from all users
    const ordersRef = ref(db, "orders");
    const ordersUnsub = onValue(
      ordersRef,
      (snapshot) => {
        const ordersData = snapshot.val();
        if (!ordersData) {
          markLoaded();
          return;
        }

        const aggregatedOrders = [];
        const marketplaceOrders = [];
        Object.entries(ordersData).forEach(([uid, userOrders]) => {
          if (userOrders && typeof userOrders === "object") {
            Object.entries(userOrders).forEach(([orderId, order]) => {
              const normalizedItems = Array.isArray(order.items)
                ? order.items
                : order.items && typeof order.items === "object"
                ? Object.values(order.items)
                : [];
              const flattenedOrder = normalizeOrderShape(order, {
                id: orderId,
                userId: uid,
                sellerId: order.sellerId,
              });

              const isMarketplace =
                flattenedOrder.orderType === "marketplace" ||
                String(orderId).startsWith("MKT-");

              if (isMarketplace) {
                marketplaceOrders.push(flattenedOrder);
              } else if (isAdminManagedOrder(flattenedOrder)) {
                aggregatedOrders.push(flattenedOrder);
              }
            });
          }
        });

        const dedupedAdminOrders =
          dedupeOrders(aggregatedOrders).filter(isAdminManagedOrder);
        const dedupedMarketOrders = dedupeOrders(marketplaceOrders);

        setAdminData((prev) => ({
          ...prev,
          orders: dedupedAdminOrders.sort(
            (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
          ),
          marketOrders: dedupedMarketOrders.sort(
            (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
          ),
        }));
        setLastSynced(Date.now());
        markLoaded();
      },
      (error) => {
        console.error("Failed to load orders", error);
        markLoaded();
      }
    );
    unsubscribers.push(ordersUnsub);

    // Aggregate all seller orders
    const sellerOrdersRef = ref(db, "sellerOrders");
    const sellerOrdersUnsub = onValue(
      sellerOrdersRef,
      (snapshot) => {
        const sellerOrdersData = snapshot.val();
        if (!sellerOrdersData) {
          markLoaded();
          return;
        }

        const aggregatedSellerOrders = [];
        const marketplaceSellerOrders = [];
        Object.entries(sellerOrdersData).forEach(([uid, userSellerOrders]) => {
          if (userSellerOrders && typeof userSellerOrders === "object") {
            Object.entries(userSellerOrders).forEach(([orderId, order]) => {
              const normalizedItems = Array.isArray(order.items)
                ? order.items
                : order.items && typeof order.items === "object"
                ? Object.values(order.items)
                : [];
              const sellerOrder = normalizeOrderShape(order, {
                id: orderId,
                userId: order.userId,
                sellerId: uid,
              });

              const isMarketplace =
                sellerOrder.orderType === "marketplace" ||
                String(orderId).startsWith("MKT-");

              if (isMarketplace) {
                marketplaceSellerOrders.push(sellerOrder);
              } else if (
                sellerOrder.sellerType === "admin" ||
                sellerOrder.sellerId === "admin"
              ) {
                aggregatedSellerOrders.push(sellerOrder);
              }
            });
          }
        });

        // Merge seller orders into orders array
        setAdminData((prev) => {
          const filteredExisting = (prev.orders || []).filter(
            isAdminManagedOrder
          );
          const existingOrderIds = new Set(filteredExisting.map((o) => o.id));
          const newSellerOrders = aggregatedSellerOrders.filter(
            (so) => !existingOrderIds.has(so.id)
          );

          const existingMarketplaceIds = new Set(
            (prev.marketOrders || []).map((o) => o.id)
          );
          const newMarketplaceOrders = marketplaceSellerOrders.filter(
            (mo) => !existingMarketplaceIds.has(mo.id)
          );

          return {
            ...prev,
            orders: dedupeOrders([...filteredExisting, ...newSellerOrders])
              .filter(isAdminManagedOrder)
              .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
            marketOrders: dedupeOrders([
              ...(prev.marketOrders || []),
              ...newMarketplaceOrders,
            ]).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
          };
        });
        setLastSynced(Date.now());
        markLoaded();
      },
      (error) => {
        console.error("Failed to load seller orders", error);
        markLoaded();
      }
    );
    unsubscribers.push(sellerOrdersUnsub);

    // Listen for explicit payments (if any)
    const paymentsRef = ref(db, DB_PATHS.payments);
    const paymentsUnsub = onValue(
      paymentsRef,
      (snapshot) => {
        const paymentsData = snapshot.val();
        const normalized = paymentsData
          ? Object.entries(paymentsData).map(([id, payment]) => ({
              id,
              ...payment,
              orderId: payment.orderId || id,
              amount: payment.amount ?? payment.total ?? payment.price ?? 0,
              status: payment.status || "completed",
              createdAt: payment.createdAt || payment.processedAt || Date.now(),
              processedAt: payment.processedAt || payment.updatedAt,
            }))
          : [];

        setAdminData((prev) => ({
          ...prev,
          payments: normalized,
        }));
        setLastSynced(Date.now());
        markLoaded();
      },
      (error) => {
        console.error("Failed to load payments", error);
        markLoaded();
      }
    );
    unsubscribers.push(paymentsUnsub);

    // Aggregate admin portal orders as fallback/source of truth
    const adminPortalOrdersRef = ref(db, "adminPortal/orders");
    const adminPortalOrdersUnsub = onValue(
      adminPortalOrdersRef,
      (snapshot) => {
        const adminOrdersData = snapshot.val();
        if (!adminOrdersData) return;

        const adminOrders = Object.entries(adminOrdersData).map(
          ([orderId, order]) =>
            normalizeOrderShape(order, {
              id: orderId,
              userId: order.userId || order.buyerId,
              sellerId: order.sellerId,
            })
        );

        setAdminData((prev) => {
          const merged = dedupeOrders([...(prev.orders || []), ...adminOrders])
            .filter(isAdminManagedOrder)
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

          return {
            ...prev,
            orders: merged,
          };
        });
        setLastSynced(Date.now());
      },
      () => {}
    );
    unsubscribers.push(adminPortalOrdersUnsub);

    // Load pending + approved marketplace listings with merged state
    let pendingListingsCache = [];
    let approvedListingsCache = [];

    const mergeApprovalLists = () => {
      const combinedApprovals = [
        ...pendingListingsCache,
        ...approvedListingsCache,
      ];
      console.log("🎯 Combined approvals:", combinedApprovals);
      setAdminData((prev) => ({
        ...prev,
        approvals: combinedApprovals,
      }));
      setLastSynced(Date.now());
    };

    const pendingRef = ref(db, "adminPortal/pendingListings");
    const pendingUnsub = onValue(
      pendingRef,
      (snapshot) => {
        const pendingData = snapshot.val();
        console.log("📚 Raw pending listings data:", pendingData);

        pendingListingsCache = pendingData
          ? Object.entries(pendingData).map(([id, listing]) => ({
              ...listing,
              id,
              book: listing.title,
              bookId: listing.id,
              student: listing.sellerName || "Unknown",
              program: listing.department || "General",
              condition: listing.condition || "good",
              askingPrice: `₱${Number(listing.askingPrice).toLocaleString()}`,
              marketPrice: `₱${Number(
                listing.estimatedValue || listing.askingPrice
              ).toLocaleString()}`,
              photos: (listing.image1Url ? 1 : 0) + (listing.image2Url ? 1 : 0),
              requestedAgo: new Date(listing.addedAt).toLocaleDateString(),
              status: "pending",
              seller: {
                uid: listing.sellerId,
                name: listing.sellerName,
                email: listing.sellerEmail,
              },
            }))
          : [];

        console.log("✅ Transformed pending listings:", pendingListingsCache);
        mergeApprovalLists();
      },
      (error) => {
        console.error("Failed to load pending listings", error);
      }
    );
    unsubscribers.push(pendingUnsub);

    const marketRef = ref(db, "marketplace");
    const marketUnsub = onValue(
      marketRef,
      (marketSnapshot) => {
        const marketData = marketSnapshot.val();
        console.log("📦 Raw marketplace data:", marketData);

        approvedListingsCache = marketData
          ? Object.entries(marketData).map(([id, listing]) => {
              console.log(`📋 Processing marketplace listing ${id}:`, listing);
              return {
                ...listing,
                id,
                book: listing.book || listing.title,
                author: listing.author || "Unknown",
                isbn: listing.isbn || "",
                bookId: listing.bookId || listing.id || id,
                student:
                  listing.seller?.name || listing.sellerName || "Unknown",
                program: listing.program || listing.department || "General",
                condition: listing.condition || "good",
                description: listing.description || "",
                quantity: listing.quantity || 1,
                askingPrice:
                  typeof listing.askingPrice === "string"
                    ? listing.askingPrice
                    : `₱${Number(listing.askingPrice).toLocaleString()}`,
                estimatedValue: listing.estimatedValue || listing.askingPrice,
                marketPrice:
                  typeof listing.marketPrice === "string"
                    ? listing.marketPrice
                    : `₱${Number(
                        listing.estimatedValue || listing.askingPrice
                      ).toLocaleString()}`,
                photos:
                  (listing.image1Url ? 1 : 0) + (listing.image2Url ? 1 : 0),
                image1Url: listing.image1Url || null,
                image2Url: listing.image2Url || null,
                requestedAgo: new Date(
                  listing.addedAt || listing.approvedAt
                ).toLocaleDateString(),
                status: listing.status || "approved",
                listingStatus: listing.listingStatus || "active",
                seller: {
                  uid: listing.seller?.uid || listing.sellerId,
                  name: listing.seller?.name || listing.sellerName,
                  email: listing.seller?.email || listing.sellerEmail,
                },
              };
            })
          : [];

        console.log(
          "✅ Transformed marketplace listings:",
          approvedListingsCache
        );
        mergeApprovalLists();
      },
      (error) => {
        console.error("Failed to load marketplace listings", error);
      }
    );
    unsubscribers.push(marketUnsub);

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  // Monitor reports data changes
  useEffect(() => {
    console.log("🔔 REPORTS STATE CHANGED");
    console.log("🔔 Current adminData.reports:", adminData.reports);
    console.log("🔔 Reports length:", adminData.reports?.length || 0);
    if (adminData.reports && adminData.reports.length > 0) {
      console.log("🔔 First report:", adminData.reports[0]);
      console.log("🔔 All reports:", adminData.reports);
    } else {
      console.log("🔔 NO REPORTS DATA");
    }
  }, [adminData.reports]);

  const quickActionItems = useMemo(() => {
    const source = adminData.quickActions.length
      ? adminData.quickActions
      : FALLBACK_QUICK_ACTIONS;
    return source.map((action, index) => ({
      ...action,
      id: action.id ?? `quick-${index}`,
      icon: action.icon ?? "⚙️",
    }));
  }, [adminData.quickActions]);

  const pendingApprovals = useMemo(() => {
    // Don't filter here - let the component handle filtering with tabs
    console.log("📋 All approvals:", adminData.approvals);
    return adminData.approvals;
  }, [adminData.approvals]);

  const computedPayments = useMemo(() => {
    const userLookup = new Map(
      (adminData.users || []).map((u) => [u.id || u.uid, u])
    );

    const normalizePayment = (payment) => {
      const amount = parseCurrencyValue(
        payment.amount ?? payment.total ?? payment.price ?? 0
      );
      const userId = payment.userId || payment.buyerId;
      const user = userLookup.get(userId);
      const userName =
        payment.userName ||
        payment.student ||
        (user
          ? [user.firstName, user.lastName].filter(Boolean).join(" ") ||
            user.name ||
            user.email
          : undefined) ||
        payment.buyerName ||
        payment.buyer ||
        "Unknown";
      const userEmail =
        payment.userEmail ||
        payment.buyerEmail ||
        user?.email ||
        userId ||
        "N/A";

      return {
        id: payment.id || payment.reference || payment.orderId,
        reference: payment.reference || payment.orderId || payment.id,
        orderId: payment.orderId || payment.id,
        userId,
        userName,
        userEmail,
        amount,
        method: payment.method || payment.paymentMethod || "Cash",
        status: payment.status || "pending",
        orderDetails:
          payment.orderDetails ||
          payment.bookTitle ||
          payment.book ||
          "Order payment",
        processedAt:
          payment.processedAt ||
          payment.completedAt ||
          payment.approvedAt ||
          payment.updatedAt ||
          payment.createdAt,
        createdAt: payment.createdAt || payment.processedAt || Date.now(),
      };
    };

    const normalizePaymentFromOrder = (order) => {
      const items = extractItemsList(order);
      const first = items[0] || {};
      return normalizePayment({
        id: `pay-${order.id}`,
        reference: order.id,
        orderId: order.id,
        userId: order.userId || order.buyerId,
        userName: order.buyerName || order.buyer,
        userEmail: order.buyerEmail,
        amount:
          order.total ?? order.totalAmount ?? order.price ?? first.askingPrice,
        method: order.paymentMethod,
        status: order.status,
        orderDetails: order.bookTitle || first.title || "Order payment",
        processedAt: order.updatedAt || order.completedAt || order.approvedAt,
        createdAt: order.createdAt,
      });
    };

    const orderPayments = (adminData.orders || [])
      .filter((order) => ["approved", "completed"].includes(order.status))
      .map(normalizePaymentFromOrder);

    const marketplacePayments = (adminData.marketOrders || [])
      .filter((order) => ["approved", "completed"].includes(order.status))
      .map(normalizePaymentFromOrder);

    const explicitPayments = (adminData.payments || []).map(normalizePayment);

    const paymentMap = new Map();
    const upsert = (p) => {
      const key = p.orderId || p.reference || p.id;
      if (!paymentMap.has(key)) {
        paymentMap.set(key, p);
      }
    };

    explicitPayments.forEach(upsert);
    orderPayments.forEach(upsert);
    marketplacePayments.forEach(upsert);

    return Array.from(paymentMap.values()).sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );
  }, [
    adminData.orders,
    adminData.marketOrders,
    adminData.payments,
    adminData.users,
  ]);

  const pendingApprovalsCount = useMemo(() => {
    return adminData.approvals.filter((a) => a.status === "pending").length;
  }, [adminData.approvals]);

  const stats = useMemo(() => {
    const activeUsers = adminData.users.filter(
      (user) => user.status === "active"
    ).length;
    const verifiedUsers = adminData.users.filter(
      (user) => user.isVerified
    ).length;
    const pendingOrders = adminData.orders.filter(
      (order) => order.status === "pending"
    ).length;
    const releasedFunds = computedPayments.reduce(
      (sum, payment) =>
        sum +
        (payment.status === "completed"
          ? parseCurrencyValue(payment.amount)
          : 0),
      0
    );
    const queuedFunds = computedPayments.reduce(
      (sum, payment) =>
        sum +
        (payment.status === "pending" ? parseCurrencyValue(payment.amount) : 0),
      0
    );

    return [
      {
        label: "Active users",
        value: activeUsers,
        trend: `${verifiedUsers} verified`,
        trendLabel: "KYC complete",
        icon: "👥",
      },
      {
        label: "Pending orders",
        value: pendingOrders,
        trend: `${pendingOrders} require action`,
        trendLabel: "fulfillment queue",
        icon: "📦",
        variant: pendingOrders > 0 ? "warning" : "neutral",
      },
      {
        label: "Wallet released",
        value: formatPeso(releasedFunds),
        trend: `+${formatPeso(queuedFunds)} queued`,
        trendLabel: "today",
        icon: "💳",
        variant: "success",
      },
      {
        label: "Resell queue",
        value: pendingApprovalsCount,
        trend: `${pendingApprovalsCount} awaiting QA`,
        trendLabel: "resell review",
        icon: "🛡️",
        variant: pendingApprovalsCount ? "warning" : "neutral",
      },
    ];
  }, [
    adminData.users,
    adminData.orders,
    computedPayments,
    pendingApprovalsCount,
  ]);

  const recentListings = useMemo(() => {
    const inventoryListings = (adminData.books || []).map((book) => {
      const timestamp =
        Number(book.updatedAt) || Number(book.addedAt) || Date.now();
      return {
        id: book.id,
        title: book.title || "Untitled",
        program: book.department || "General",
        price: formatPeso(book.askingPrice || book.estimatedValue || 0),
        status: book.status || "inventory",
        updatedAt: timestamp,
        updatedAgo: relativeTimeFrom(timestamp),
      };
    });

    const approvalListings = (pendingApprovals || []).map((listing) => {
      const timestamp =
        Number(listing.updatedAt) ||
        Number(listing.approvedAt) ||
        (typeof listing.addedAt === "string"
          ? Date.parse(listing.addedAt)
          : Number(listing.addedAt)) ||
        Date.now();
      return {
        id: `approval-${listing.id}`,
        title: listing.book || listing.title || "Untitled",
        program: listing.program || listing.department || "General",
        price:
          typeof listing.askingPrice === "string"
            ? listing.askingPrice
            : formatPeso(listing.askingPrice || listing.estimatedValue || 0),
        status: listing.status || listing.listingStatus || "pending",
        updatedAt: timestamp,
        updatedAgo: relativeTimeFrom(timestamp),
      };
    });

    return [...inventoryListings, ...approvalListings]
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 4);
  }, [adminData.books, pendingApprovals]);

  const activityItems = useMemo(
    () => adminData.activity.slice(0, 8),
    [adminData.activity]
  );

  const handleLogout = async () => {
    try {
      await signOut(auth);
      // Clear any local storage or session data if needed
      localStorage.clear();
      sessionStorage.clear();
      // Redirect to login or home page
      window.location.href = "/";
    } catch (error) {
      console.error("Logout failed:", error);
      // Fallback: force reload to clear state
      window.location.reload();
    }
  };

  const handleCtaClick = () => {
    setActiveNav("approvals");
  };

  const handleQuickAction = (action) => {
    if (!action) {
      return;
    }

    // Navigate to the requested module if provided
    if (action.targetNav) {
      setActiveNav(action.targetNav);
    }

    switch (action.id) {
      case "qa-pending-orders":
        console.info("Quick action: Navigated to pending orders queue");
        break;
      case "qa-review-reports":
        console.info("Quick action: Opened reports tab for investigations");
        break;
      case "qa-resell-queue":
        console.info("Quick action: Jumped to resell approvals");
        break;
      default:
        console.info("Quick action triggered:", action);
    }
  };

  const withPath = (entity) => entity?._pathId ?? entity?.id;

  const findUserRecord = (userId) =>
    adminData.users.find(
      (user) =>
        user.id === userId ||
        user.uid === userId ||
        user.studentId === userId ||
        user.email === userId
    );

  const logActivity = async (description, meta) => {
    try {
      const entry = {
        description,
        meta,
        createdAt: Date.now(),
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      const logRef = push(ref(db, DB_PATHS.activity));
      await set(logRef, entry);
    } catch (error) {
      console.error("Failed to record activity", error);
    }
  };

  const handleArchiveReportedUser = async (report) => {
    try {
      const reportedUserId = report?.reportedUserId;
      if (!reportedUserId) {
        console.warn("No reportedUserId provided for archive action", report);
        return;
      }

      await update(ref(db, `members/${reportedUserId}`), {
        status: "archived",
        updatedAt: Date.now(),
      });

      setAdminData((prev) => ({
        ...prev,
        users: prev.users.map((user) =>
          user.id === reportedUserId || user.uid === reportedUserId
            ? { ...user, status: "archived" }
            : user
        ),
      }));

      await logActivity(
        `Reported user ${reportedUserId} archived`,
        `Triggered by report ${report.reportId || report.id}`
      );
    } catch (error) {
      console.error("Failed to archive reported user", error);
      setDataError("Unable to archive reported user. Check Firebase rules.");
    }
  };

  const handleDeleteReportedUser = async (report) => {
    try {
      const reportedUserId = report?.reportedUserId;
      if (!reportedUserId) {
        console.warn("No reportedUserId provided for delete action", report);
        return;
      }

      const userRecord = findUserRecord(reportedUserId) || {
        id: reportedUserId,
        uid: reportedUserId,
        name: report.reportedUserName || reportedUserId,
        email: report.reportedUserEmail || "unknown@students",
      };

      await handleDeleteUser(userRecord);

      await logActivity(
        `Reported user ${reportedUserId} deleted`,
        `Triggered by report ${report.reportId || report.id}`
      );
    } catch (error) {
      console.error("Failed to delete reported user", error);
      setDataError("Unable to delete reported user. Check Firebase rules.");
    }
  };

  const handleReportStatus = async (report, status) => {
    try {
      const reportId = report.id || report.reportId;
      if (!reportId) {
        return;
      }

      await update(ref(db, `reports/${reportId}`), {
        status,
        updatedAt: Date.now(),
        resolvedAt: status === "resolved" ? Date.now() : report.resolvedAt,
      });

      await logActivity(
        `Report ${report.reportId || reportId} → ${status}`,
        `${report.reasons?.join(", ") || "Report"} handled`
      );
    } catch (error) {
      console.error("Failed to update report", error);
      setDataError("Unable to update report status. Check Firebase rules.");
    }
  };

  const handleUserStatus = async (user, status) => {
    try {
      const uid = user.uid || user.id;

      // Update in main members collection
      await update(ref(db, `members/${uid}`), {
        status,
        updatedAt: Date.now(),
      });

      await logActivity(
        `User ${user.name} marked ${status}`,
        "Community moderation"
      );
    } catch (error) {
      console.error("Failed to update user status", error);
      setDataError("Unable to update user status. Check Firebase rules.");
    }
  };

  const handleToggleVerification = async (user) => {
    try {
      const uid = user.uid || user.id;
      const newVerifiedStatus = !user.isVerified;

      // Update in main members collection
      await update(ref(db, `members/${uid}`), {
        isVerified: newVerifiedStatus,
        updatedAt: Date.now(),
      });

      await logActivity(
        `Verification ${newVerifiedStatus ? "enabled" : "disabled"} for ${
          user.name
        }`,
        "KYC workflow"
      );
    } catch (error) {
      console.error("Failed to toggle verification", error);
      setDataError(
        "Unable to update verification status. Check Firebase rules."
      );
    }
  };

  const handleDeleteUser = async (user) => {
    try {
      const uid = user.uid || user.id;

      // Delete user from members collection
      await remove(ref(db, `members/${uid}`));

      // Delete user's orders if they exist
      await remove(ref(db, `orders/${uid}`)).catch(() => {});

      // Delete user's seller orders if they exist
      await remove(ref(db, `sellerOrders/${uid}`)).catch(() => {});

      await logActivity(
        `User ${user.name} (${user.email}) deleted permanently`,
        "User management"
      );

      setAdminData((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== uid),
      }));
    } catch (error) {
      console.error("Failed to delete user", error);
      setDataError("Unable to delete user. Check Firebase rules.");
    }
  };

  const handleOrderStatus = async (order, status) => {
    try {
      const key = withPath(order);
      let userId = order.userId || order.buyerId;
      const sellerId = order.sellerId;

      // Extract bookId and quantity from items array or order directly
      // Note: items use 'id' field for the book ID, not 'bookId'
      let bookId = order.bookId;
      let quantity = order.quantity || 1;

      if (
        !bookId &&
        order.items &&
        Array.isArray(order.items) &&
        order.items.length > 0
      ) {
        bookId = order.items[0].id || order.items[0].bookId;
        quantity = order.items[0].quantity || 1;
      } else if (!bookId && order.items && typeof order.items === "object") {
        // Handle if items is an object instead of array
        const firstItem = Object.values(order.items)[0];
        bookId = firstItem?.id || firstItem?.bookId;
        quantity = firstItem?.quantity || 1;
      }

      // If approving order, decrement inventory stock
      if (status === "approved" && bookId) {
        const bookRef = ref(db, `${DB_PATHS.inventory}/books/${bookId}`);
        const bookSnapshot = await new Promise((resolve) => {
          onValue(
            bookRef,
            (snapshot) => {
              resolve(snapshot.val());
            },
            { onlyOnce: true }
          );
        });

        if (bookSnapshot && bookSnapshot.quantity >= quantity) {
          await update(bookRef, {
            quantity: bookSnapshot.quantity - quantity,
            updatedAt: Date.now(),
          });
          await logActivity(
            `Inventory updated for order ${order.id ?? key}`,
            `Deducted ${quantity} from stock`
          );
        }
      }

      // If userId is not present on the admin order record, try to resolve it
      if (!userId) {
        const matched = adminData.orders.find(
          (o) => (o.id === key || o._pathId === key) && (o.userId || o.buyerId)
        );
        if (matched) {
          userId = matched.userId || matched.buyerId;
        }
      }

      // Update in buyer's orders
      if (userId) {
        await update(ref(db, `orders/${userId}/${key}`), {
          status,
          updatedAt: Date.now(),
        });
      }

      // Update in seller's orders if exists
      if (sellerId) {
        await update(ref(db, `sellerOrders/${sellerId}/${key}`), {
          status,
          updatedAt: Date.now(),
        });
      }

      // Also update in admin portal if exists
      const normalizedForPersist = normalizeOrderShape(order, {
        id: key,
        userId,
        sellerId,
      });
      await update(ref(db, `${DB_PATHS.orders}/${key}`), {
        ...normalizedForPersist,
        status,
        updatedAt: Date.now(),
      }).catch(() => {
        // Ignore if doesn't exist in admin portal
      });

      await logActivity(
        `Order ${order.id ?? key} → ${status}`,
        `${order.bookTitle || "Order"} - ${status}`
      );

      // Optimistically update local state to prevent list clearing/glitches
      setAdminData((prev) => {
        const updateStatus = (o) => {
          const sameId = o.id === (order.id || key) || o._pathId === key;
          const sameUser = (o.userId || o.buyerId) === (userId || o.userId);
          const sameSeller = (o.sellerId || "") === (sellerId || "");
          if (sameId && (sameUser || sameSeller)) {
            return { ...o, status, updatedAt: Date.now() };
          }
          return o;
        };

        const updatedOrders = dedupeOrders(prev.orders.map(updateStatus)).sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );

        return {
          ...prev,
          orders: updatedOrders,
        };
      });
    } catch (error) {
      console.error("Failed to update order", error);
      setDataError("Unable to update order status. Check Firebase rules.");
    }
  };

  const handleRevertOrder = async (order) => {
    try {
      const key = withPath(order);
      let userId = order.userId || order.buyerId;
      const sellerId = order.sellerId;

      // Extract bookId and quantity from items array or order directly
      // Note: items use 'id' field for the book ID, not 'bookId'
      let bookId = order.bookId;
      let quantity = order.quantity || 1;

      if (
        !bookId &&
        order.items &&
        Array.isArray(order.items) &&
        order.items.length > 0
      ) {
        bookId = order.items[0].id || order.items[0].bookId;
        quantity = order.items[0].quantity || 1;
      } else if (!bookId && order.items && typeof order.items === "object") {
        // Handle if items is an object instead of array
        const firstItem = Object.values(order.items)[0];
        bookId = firstItem?.id || firstItem?.bookId;
        quantity = firstItem?.quantity || 1;
      }

      // Restore inventory stock
      if (bookId) {
        const bookRef = ref(db, `${DB_PATHS.inventory}/books/${bookId}`);
        const bookSnapshot = await new Promise((resolve) => {
          onValue(
            bookRef,
            (snapshot) => {
              resolve(snapshot.val());
            },
            { onlyOnce: true }
          );
        });

        if (bookSnapshot) {
          await update(bookRef, {
            quantity: bookSnapshot.quantity + quantity,
            updatedAt: Date.now(),
          });
          await logActivity(
            `Inventory restored for order ${order.id ?? key}`,
            `Added ${quantity} back to stock`
          );
        }
      }

      // Update order status to rejected in all locations
      const updateData = {
        status: "rejected",
        revertedAt: Date.now(),
        updatedAt: Date.now(),
      };

      // If userId is not present on the admin order record, try to resolve it
      if (!userId) {
        const matched = adminData.orders.find(
          (o) => (o.id === key || o._pathId === key) && (o.userId || o.buyerId)
        );
        if (matched) {
          userId = matched.userId || matched.buyerId;
        }
      }

      // Update in buyer's orders
      if (userId) {
        await update(ref(db, `orders/${userId}/${key}`), updateData);
      }

      // Update in seller's orders if exists
      if (sellerId) {
        await update(ref(db, `sellerOrders/${sellerId}/${key}`), updateData);
      }

      // Update in admin portal
      const normalizedForPersist = normalizeOrderShape(order, {
        id: key,
        userId,
        sellerId,
      });
      await update(ref(db, `${DB_PATHS.orders}/${key}`), {
        ...normalizedForPersist,
        ...updateData,
      }).catch(() => {
        // Ignore if doesn't exist in admin portal
      });

      await logActivity(
        `Order ${order.id ?? key} reverted → rejected`,
        `${order.bookTitle || "Order"} - Stock restored and order rejected`
      );

      // Optimistically reflect reverted status locally
      setAdminData((prev) => {
        const updateStatus = (o) => {
          const sameId = o.id === (order.id || key) || o._pathId === key;
          const sameUser = (o.userId || o.buyerId) === (userId || o.userId);
          const sameSeller = (o.sellerId || "") === (sellerId || "");
          if (sameId && (sameUser || sameSeller)) {
            return { ...o, status: "rejected", updatedAt: Date.now() };
          }
          return o;
        };

        const updatedOrders = dedupeOrders(prev.orders.map(updateStatus)).sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );

        return {
          ...prev,
          orders: updatedOrders,
        };
      });
    } catch (error) {
      console.error("Failed to revert order", error);
      setDataError("Unable to revert order. Check Firebase rules.");
    }
  };

  const handleResellDecision = async (listing, decision) => {
    try {
      const listingId = listing.id || listing.bookId;

      if (decision === "approved") {
        // Move approved listing to marketplace
        const marketplaceData = {
          ...listing,
          status: "approved",
          listingStatus: "active",
          approvedAt: Date.now(),
          approvedBy: "admin",
        };

        await set(ref(db, `marketplace/${listingId}`), marketplaceData);

        // Remove from pending listings
        await remove(ref(db, `adminPortal/pendingListings/${listingId}`));

        await logActivity(
          `Book "${listing.book}" approved and published`,
          `Listed by ${listing.student}`
        );
      } else if (decision === "rejected") {
        // Remove from pending listings
        await remove(ref(db, `adminPortal/pendingListings/${listingId}`));

        await logActivity(
          `Book "${listing.book}" rejected`,
          `Rejected pending listing by ${listing.student}`
        );
      } else if (decision === "archive") {
        // Archive the listing in marketplace
        await update(ref(db, `marketplace/${listingId}`), {
          listingStatus: "archived",
          archivedAt: Date.now(),
          archivedBy: "admin",
        });

        await logActivity(
          `Book "${listing.book}" archived`,
          `Listing hidden from marketplace`
        );
      } else if (decision === "unarchive") {
        // Unarchive the listing in marketplace
        await update(ref(db, `marketplace/${listingId}`), {
          listingStatus: "active",
          unarchivedAt: Date.now(),
        });

        await logActivity(
          `Book "${listing.book}" unarchived`,
          `Listing restored to marketplace`
        );
      } else if (decision === "delete") {
        // Permanently delete from marketplace
        await remove(ref(db, `marketplace/${listingId}`));

        await logActivity(
          `Book "${listing.book}" deleted permanently`,
          `Removed by admin`
        );

        // Remove from admin view immediately
        setAdminData((prev) => ({
          ...prev,
          approvals: prev.approvals.filter((a) => a.id !== listingId),
        }));
      }
    } catch (error) {
      console.error("Failed to update resell decision", error);
      setDataError("Unable to update listing. Check Firebase rules.");
    }
  };

  const handleAddBook = async (formData) => {
    try {
      let image1Url = null;
      let image2Url = null;

      // Upload first image
      if (formData.image1) {
        const image1StoreRef = storageRef(
          storage,
          `inventory/${formData.department}/${Date.now()}_front_${
            formData.image1.name
          }`
        );
        await uploadBytes(image1StoreRef, formData.image1);
        image1Url = await getDownloadURL(image1StoreRef);
      }

      // Upload second image
      if (formData.image2) {
        const image2StoreRef = storageRef(
          storage,
          `inventory/${formData.department}/${Date.now()}_back_${
            formData.image2.name
          }`
        );
        await uploadBytes(image2StoreRef, formData.image2);
        image2Url = await getDownloadURL(image2StoreRef);
      }

      const bookEntry = {
        title: formData.title,
        author: formData.author,
        isbn: formData.isbn || "",
        department: formData.department,
        condition: formData.condition,
        askingPrice: Number(formData.askingPrice),
        estimatedValue:
          Number(formData.estimatedValue) || Number(formData.askingPrice),
        quantity: Number(formData.quantity),
        description: formData.description,
        image1Url,
        image2Url,
        addedAt: Date.now(),
        status: "available",
      };

      const bookRef = push(ref(db, `${DB_PATHS.inventory}/books`));
      await set(bookRef, bookEntry);

      await logActivity(
        `Book "${formData.title}" added to inventory`,
        `Department: ${formData.department}, Qty: ${formData.quantity}`
      );
    } catch (error) {
      console.error("Failed to add book", error);
      setDataError("Unable to add book to inventory. Check Firebase rules.");
    }
  };

  const handleEditBook = async (bookId, formData) => {
    try {
      // Get existing book data
      const bookSnapshot = await new Promise((resolve) => {
        const bookRef = ref(db, `${DB_PATHS.inventory}/books/${bookId}`);
        onValue(
          bookRef,
          (snapshot) => {
            resolve(snapshot.val());
          },
          { onlyOnce: true }
        );
      });

      let image1Url = bookSnapshot?.image1Url || null;
      let image2Url = bookSnapshot?.image2Url || null;

      // Upload first image if new one provided
      if (formData.image1 && formData.image1 instanceof File) {
        const image1StoreRef = storageRef(
          storage,
          `inventory/${formData.department}/${Date.now()}_front_${
            formData.image1.name
          }`
        );
        await uploadBytes(image1StoreRef, formData.image1);
        image1Url = await getDownloadURL(image1StoreRef);
      }

      // Upload second image if new one provided
      if (formData.image2 && formData.image2 instanceof File) {
        const image2StoreRef = storageRef(
          storage,
          `inventory/${formData.department}/${Date.now()}_back_${
            formData.image2.name
          }`
        );
        await uploadBytes(image2StoreRef, formData.image2);
        image2Url = await getDownloadURL(image2StoreRef);
      }

      const bookEntry = {
        title: formData.title,
        author: formData.author,
        isbn: formData.isbn || "",
        department: formData.department,
        condition: formData.condition,
        askingPrice: Number(formData.askingPrice),
        estimatedValue:
          Number(formData.estimatedValue) || Number(formData.askingPrice),
        quantity: Number(formData.quantity),
        description: formData.description,
        image1Url,
        image2Url,
        updatedAt: Date.now(),
        status: "available",
      };

      await update(ref(db, `${DB_PATHS.inventory}/books/${bookId}`), bookEntry);

      await logActivity(
        `Book "${formData.title}" updated`,
        `Department: ${formData.department}`
      );
    } catch (error) {
      console.error("Failed to update book", error);
      setDataError("Unable to update book. Check Firebase rules.");
    }
  };

  const handleDeleteBook = async (bookId) => {
    try {
      const existing = adminData.books?.find((b) => b.id === bookId);

      await remove(ref(db, `${DB_PATHS.inventory}/books/${bookId}`));

      setAdminData((prev) => ({
        ...prev,
        books: prev.books.filter((book) => book.id !== bookId),
      }));

      await logActivity(
        `Book "${existing?.title || bookId}" deleted`,
        "Removed from inventory by admin"
      );
    } catch (error) {
      console.error("Failed to delete book", error);
      setDataError("Unable to delete book. Check Firebase rules.");
    }
  };

  const handleEditMarketplaceBook = async (bookId, formData) => {
    try {
      // Get existing marketplace listing data
      const listingSnapshot = await new Promise((resolve) => {
        const listingRef = ref(db, `marketplace/${bookId}`);
        onValue(
          listingRef,
          (snapshot) => {
            resolve(snapshot.val());
          },
          { onlyOnce: true }
        );
      });

      let image1Url = listingSnapshot?.image1Url || null;
      let image2Url = listingSnapshot?.image2Url || null;

      // Upload first image if new one provided
      if (formData.image1 && formData.image1 instanceof File) {
        const image1StoreRef = storageRef(
          storage,
          `marketplace/${formData.department}/${Date.now()}_front_${
            formData.image1.name
          }`
        );
        await uploadBytes(image1StoreRef, formData.image1);
        image1Url = await getDownloadURL(image1StoreRef);
      }

      // Upload second image if new one provided
      if (formData.image2 && formData.image2 instanceof File) {
        const image2StoreRef = storageRef(
          storage,
          `marketplace/${formData.department}/${Date.now()}_back_${
            formData.image2.name
          }`
        );
        await uploadBytes(image2StoreRef, formData.image2);
        image2Url = await getDownloadURL(image2StoreRef);
      }

      const updatedListing = {
        book: formData.title,
        author: formData.author,
        isbn: formData.isbn || "",
        program: formData.department,
        condition: formData.condition,
        askingPrice: Number(formData.askingPrice),
        estimatedValue:
          Number(formData.estimatedValue) || Number(formData.askingPrice),
        quantity: Number(formData.quantity),
        description: formData.description,
        image1Url,
        image2Url,
        updatedAt: Date.now(),
      };

      await update(ref(db, `marketplace/${bookId}`), updatedListing);

      // Update local state
      setAdminData((prev) => ({
        ...prev,
        approvals: prev.approvals.map((listing) =>
          listing.id === bookId ? { ...listing, ...updatedListing } : listing
        ),
      }));

      await logActivity(
        `Marketplace listing "${formData.title}" updated`,
        `Updated by admin`
      );
    } catch (error) {
      console.error("Failed to update marketplace listing", error);
      setDataError("Unable to update listing. Check Firebase rules.");
    }
  };

  const sectionConfig = {
    overview: {
      component: OverviewSection,
      props: {
        id: "overview",
        stats,
        quickActions: quickActionItems,
        recentListings,
        lastUpdatedLabel: lastSynced
          ? `Last synced ${relativeTimeFrom(lastSynced)}`
          : "Syncing...",
        onQuickAction: handleQuickAction,
      },
    },
    users: {
      component: UsersSection,
      props: {
        id: "users",
        users: adminData.users || [],
        onUpdateStatus: handleUserStatus,
        onToggleVerification: handleToggleVerification,
        onDeleteUser: handleDeleteUser,
      },
    },
    orders: {
      component: OrdersSection,
      props: {
        id: "orders",
        orders: adminData.orders,
        users: adminData.users || [],
        onUpdateStatus: handleOrderStatus,
        onRevertOrder: handleRevertOrder,
      },
    },
    inventory: {
      component: InventorySection,
      props: {
        id: "inventory",
        books: adminData.books,
        onAddBook: handleAddBook,
        onEditBook: handleEditBook,
        onDeleteBook: handleDeleteBook,
      },
    },
    payments: {
      component: PaymentsSection,
      props: {
        id: "payments",
        payments: computedPayments,
      },
    },
    reports: {
      component: ReportsSection,
      props: {
        id: "reports",
        reports: adminData.reports || [],
        onUpdateReport: handleReportStatus,
        onArchiveUser: handleArchiveReportedUser,
        onDeleteUser: handleDeleteReportedUser,
      },
    },
    approvals: {
      component: ResellApprovalsSection,
      props: {
        id: "approvals",
        approvals: pendingApprovals,
        marketOrders: adminData.marketOrders || [],
        onDecision: handleResellDecision,
        onEditBook: handleEditMarketplaceBook,
      },
    },
    activity: {
      component: ActivitySection,
      props: {
        id: "activity",
        activities: activityItems,
      },
    },
  };

  const ActiveSection = sectionConfig[activeNav]?.component;
  const activeProps = sectionConfig[activeNav]?.props ?? {};

  // Debug: Log users data when on users tab
  if (activeNav === "users") {
    console.log("📊 Rendering users tab with data:", adminData.users);
    console.log("📊 Users count:", adminData.users?.length || 0);
  }

  // Debug: Log reports data when on reports tab
  if (activeNav === "reports") {
    console.log("🚩 REPORTS TAB RENDERED");
    console.log("🚩 adminData.reports:", adminData.reports);
    console.log("🚩 Reports count:", adminData.reports?.length || 0);
    console.log("🚩 Full adminData state:", adminData);
  }

  const renderContent = () => {
    if (dataError) {
      return (
        <EmptyState
          icon="⚠️"
          title="Unable to load admin data"
          description={dataError}
        />
      );
    }

    if (!ActiveSection) {
      return (
        <EmptyState
          icon="🗂️"
          title="Select a module"
          description="Choose a tab to view its real-time data stream."
        />
      );
    }

    return <ActiveSection {...activeProps} />;
  };

  return (
    <div className="flex min-h-screen bg-linear-to-br from-[#f8f4f0] via-[#f5ebe1] to-[#f0e3d5]">
      <Sidebar
        navItems={navItems}
        activeNav={activeNav}
        onSelect={setActiveNav}
        onLogout={handleLogout}
      />
      <main className="flex-1 overflow-y-auto bg-[#fdf7f0]">
        <TopBar
          title="Accounté admin command center"
          subtitle="Monitor buyers, sellers, and circulation in real time"
          ctaLabel="Review resell queue"
          onCtaClick={handleCtaClick}
        />
        <div className="border-b border-[#ead7c3] bg-white/80 px-6 py-3">
          <div className="flex flex-wrap gap-2">
            {navItems.map((item) => (
              <button
                key={`tab-${item.id}`}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  activeNav === item.id
                    ? "bg-[#4a0617] text-white shadow"
                    : "bg-white text-[#7d4a43] hover:bg-[#f6e9dc]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-4 px-6 py-8">
          {isStreaming && !dataError && (
            <div className="rounded-2xl border border-dashed border-[#ead7c3] bg-white/70 px-4 py-3 text-sm text-[#7d4a43]">
              Syncing live data from Firebase Realtime Database…
            </div>
          )}
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
