import {
  FiAlertTriangle,
  FiBell,
  FiBox,
  FiCreditCard,
  FiSettings,
  FiShoppingBag,
  FiTag,
  FiTruck,
  FiUserPlus,
} from "react-icons/fi";

export const PRIORITY_STYLE = {
  CRITICAL: {
    label: "Critical",
    bg: "#fef2f2",
    color: "#be123c",
    border: "#fecdd3",
    dot: "#e11d48",
  },
  HIGH: {
    label: "High",
    bg: "#fff7ed",
    color: "#c2410c",
    border: "#fed7aa",
    dot: "#f97316",
  },
  NORMAL: {
    label: "Normal",
    bg: "#f5f0ff",
    color: "#6d28d9",
    border: "#ddd6fe",
    dot: "#7c3aed",
  },
  LOW: {
    label: "Low",
    bg: "#f8fafc",
    color: "#64748b",
    border: "#e2e8f0",
    dot: "#94a3b8",
  },
};

export const getNotificationVisual = (notification = {}) => {
  const category = String(notification.category || "").toUpperCase();
  const type = String(notification.type || "").toUpperCase();

  if (type === "SHIPPING_FAILED" || type === "PAYMENT_FAILED" || type === "REFUND_FAILED" || type === "SYSTEM_CRITICAL_ERROR") {
    return {
      Icon: FiAlertTriangle,
      iconBg: "#fef2f2",
      iconColor: "#e11d48",
      badgeText: category === "PAYMENTS" ? "Payment Alert" : category === "SHIPPING" ? "Shipping Alert" : "System Alert",
    };
  }

  switch (category) {
    case "ORDERS":
      return {
        Icon: FiShoppingBag,
        iconBg: "#f5f0ff",
        iconColor: "#7c3aed",
        badgeText: "Order",
      };
    case "PAYMENTS":
      return {
        Icon: FiCreditCard,
        iconBg: "#eef2ff",
        iconColor: "#4f46e5",
        badgeText: "Payment",
      };
    case "PRODUCTS":
      return {
        Icon: FiBox,
        iconBg: type === "OUT_OF_STOCK" ? "#fef2f2" : "#fff7ed",
        iconColor: type === "OUT_OF_STOCK" ? "#e11d48" : "#d97706",
        badgeText: "Inventory",
      };
    case "SHIPPING":
      return {
        Icon: FiTruck,
        iconBg: "#f5f0ff",
        iconColor: "#6d28d9",
        badgeText: "Shipping",
      };
    case "CUSTOMERS":
      return {
        Icon: FiUserPlus,
        iconBg: "#ecfdf5",
        iconColor: "#059669",
        badgeText: "Customer",
      };
    case "COUPONS":
      return {
        Icon: FiTag,
        iconBg: "#fdf4ff",
        iconColor: "#9333ea",
        badgeText: "Coupon",
      };
    case "SYSTEM":
      return {
        Icon: FiSettings,
        iconBg: "#f5f0ff",
        iconColor: "#5b21b6",
        badgeText: "System",
      };
    default:
      return {
        Icon: FiBell,
        iconBg: "#f5f0ff",
        iconColor: "#7c3aed",
        badgeText: "Alert",
      };
  }
};

export const resolveNotificationRoute = (notification = {}) => {
  const entityType = String(notification.entityType || "").toUpperCase();
  const type = String(notification.type || "").toUpperCase();
  const meta = notification.metadata || {};
  const entityId = notification.entityId || meta.orderId || meta.productId || null;

  if (type === "SHIPPING_SETTINGS_UPDATED") {
    return "/admin/pricing-settings";
  }
  if (type === "PAYMENT_SETTINGS_UPDATED") {
    return "/admin/pricing-settings";
  }

  if (entityType === "ORDER" || meta.orderId) {
    const orderId = meta.orderId || entityId;
    return orderId ? `/admin/billing?orderId=${encodeURIComponent(orderId)}` : "/admin/billing";
  }

  if (entityType === "PAYMENT") {
    return "/admin/billing?tab=payments";
  }

  if (entityType === "SHIPPING") {
    return "/admin/pricing-settings";
  }

  if (entityType === "PRODUCT" || meta.productId) {
    const productId = meta.productId || entityId;
    return productId
      ? `/admin/ProductManagement?view=products&productId=${encodeURIComponent(productId)}`
      : "/admin/ProductManagement";
  }

  if (entityType === "COUPON") {
    return "/admin/coupons";
  }

  if (entityType === "USER") {
    return "/admin/user-management";
  }

  return "/admin/notifications";
};

export const formatRelativeTime = (dateInput) => {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";

  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSeconds < 45) return "Just now";
  const mins = Math.floor(diffSeconds / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};
