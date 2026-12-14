export const ADMIN_PERMISSION_MODULES = [
  {
    key: "dashboard",
    label: "Dashboard",
    description: "Store analytics, sales summary & overview",
  },
  {
    key: "products",
    label: "Product Management",
    description: "Categories, products, variants & stock",
  },
  {
    key: "users",
    label: "User Management",
    description: "Customer directory & profiles",
  },
  {
    key: "coupons",
    label: "Coupons & Offers",
    description: "Promo codes, limits & discounts",
  },
  {
    key: "pricing",
    label: "Shipping & Tax",
    description: "Tax toggle, default rule & shipping fee",
  },
  {
    key: "tax_rules",
    label: "Tax Rules",
    description: "HSN codes, tax percentages & dates",
  },
  {
    key: "carousel",
    label: "Carousel Management",
    description: "Homepage & category hero banners",
  },
  {
    key: "faqs",
    label: "FAQs",
    description: "Storefront help questions & answers",
  },
  {
    key: "about",
    label: "About",
    description: "Atelier showcase cards & reels",
  },
  {
    key: "inquiries",
    label: "Inquiries",
    description: "Customer contact form messages",
  },
  {
    key: "billing",
    label: "Billing",
    description: "Orders, payments, shipping & refunds",
  },
];

export const ALL_ADMIN_PERMISSION_KEYS = ADMIN_PERMISSION_MODULES.map((m) => m.key);

export const ADMIN_PERMISSION_LABELS = ADMIN_PERMISSION_MODULES.reduce((acc, mod) => {
  acc[mod.key] = mod.label;
  return acc;
}, {});

export const getStoredAdminUser = () => {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const resolveUserPermissions = (user) => {
  if (!user) return [];
  const role = typeof user.role === "string" ? user.role.toLowerCase() : "";
  if (role === "super admin" || role === "superadmin") {
    return [...ALL_ADMIN_PERMISSION_KEYS];
  }
  if (role !== "admin") return [];
  // Backward compatibility: legacy admin records without hasCustomPermissions keep full module access
  if (!user.hasCustomPermissions && !Array.isArray(user.permissions)) {
    return [...ALL_ADMIN_PERMISSION_KEYS];
  }
  if (!user.hasCustomPermissions && Array.isArray(user.permissions) && user.permissions.length === 0) {
    return [...ALL_ADMIN_PERMISSION_KEYS];
  }
  const set = new Set((user.permissions || []).map((p) => String(p).toLowerCase()));
  return ALL_ADMIN_PERMISSION_KEYS.filter((key) => set.has(key));
};

export const hasAdminModulePermission = (user, permissionKey) => {
  if (!user || !permissionKey) return false;
  const role = typeof user.role === "string" ? user.role.toLowerCase() : "";
  if (role === "super admin" || role === "superadmin") return true;
  if (role !== "admin") return false;
  return resolveUserPermissions(user).includes(String(permissionKey).toLowerCase());
};

export const isRouteAllowedForUser = (user, route) => {
  if (!route) return false;
  if (route.layout === "/auth") return false;

  const role = typeof user?.role === "string" ? user.role.toLowerCase() : "";
  const isSuper = role === "super admin" || role === "superadmin";

  if (route.superAdminOnly) {
    return isSuper;
  }
  if (isSuper) {
    return route.layout === "/admin";
  }
  if (role !== "admin") return false;

  if (!route.permissionKey) {
    return route.layout === "/admin";
  }
  if (Array.isArray(route.permissionKey)) {
    return route.permissionKey.some((k) => hasAdminModulePermission(user, k));
  }
  return hasAdminModulePermission(user, route.permissionKey);
};

export const getFirstAllowedAdminPath = (user, allRoutes = []) => {
  const firstExact = (allRoutes || []).find(
    (r) =>
      r.layout === "/admin" &&
      r.path !== "/profile" &&
      r.path !== "/logout" &&
      typeof r.permissionKey === "string" &&
      isRouteAllowedForUser(user, r)
  );
  if (firstExact) return `/admin${firstExact.path}`;
  const firstNav = (allRoutes || []).find(
    (r) =>
      r.layout === "/admin" &&
      r.path !== "/profile" &&
      r.path !== "/logout" &&
      isRouteAllowedForUser(user, r)
  );
  if (firstNav) return `/admin${firstNav.path}`;
  return "/admin/profile";
};
