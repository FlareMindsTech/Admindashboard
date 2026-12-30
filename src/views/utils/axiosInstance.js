//axiosInstance.js
import axios from "axios";

// --- Configuration ---
// Read from environment variable with deployed backend fallback
const RAW_BASE_URL = process.env.REACT_APP_BASE_URL || "https://api.labelaadvi.com";

// Sanitize URL: strip trailing slash and /api if present so we cleanly append /api
export const SERVER_BASE_URL = (RAW_BASE_URL || "").trim().replace(/\/+$/, "").replace(/\/api$/, "");
const API_BASE_URL = `${SERVER_BASE_URL}/api`; // Base URL for axios instance
const BASE_URL = `${SERVER_BASE_URL}/api`; // Base URL for fetch calls (includes /api)
const TIMEOUT_MS = 10000;

// =========================================================
// 1. GENERAL USER AXIOS INSTANCE
// =========================================================
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      config.headers.token = token;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// =========================================================
// 2️⃣ ADMIN / SUPER ADMIN AXIOS INSTANCE
// =========================================================
const adminAxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

adminAxiosInstance.interceptors.request.use(
  (config) => {
    const adminToken =
      localStorage.getItem("adminToken") ||
      sessionStorage.getItem("adminToken") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("token");
    if (adminToken) {
      config.headers.Authorization = `Bearer ${adminToken}`;
      config.headers.token = adminToken;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// =========================================================
// AUTH STORAGE CLEANUP (Targeted keys only)
// =========================================================
const AUTH_STORAGE_KEYS = [
  "token",
  "adminToken",
  "user",
  "admin",
  "role",
  "persist:root",
];

export const removeAuthStorage = () => {
  for (const key of AUTH_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage error
    }
    try {
      sessionStorage.removeItem(key);
    } catch {
      // ignore storage error
    }
  }
};

// =========================================================
// 3️⃣ COMMON RESPONSE INTERCEPTOR (401 Unauthorized handler)
// =========================================================
const unauthorizedResponseHandler = (error) => {
  if (error.response && error.response.status === 401) {
    console.warn("⚠️ Unauthorized (401). Clearing auth data...");
    removeAuthStorage();
  }
  return Promise.reject(error);
};

axiosInstance.interceptors.response.use(
  (res) => res,
  unauthorizedResponseHandler
);

adminAxiosInstance.interceptors.response.use(
  (response) => response,
  unauthorizedResponseHandler
);

// =========================================================
// 4. EXPORTS
// =========================================================
export default axiosInstance;
export { adminAxiosInstance };

// =========================================================
// 5. Helper function to get token (checks both storages)
// =========================================================
const getToken = () =>
  localStorage.getItem("token") || sessionStorage.getItem("token");

// =========================================================
// 6. API CALL FUNCTIONS
// =========================================================

// ----- Admin APIs -----
export const getAllAdmins = async () => {
  try {
    const response = await fetch(`${BASE_URL}/admins/all?_=${Date.now()}`, {
      method: "GET",
      headers: getAdminAuthHeaders(true),
      cache: "no-store",
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching admins:", error);
    throw error;
  }
};

export const createAdmin = async (adminData) => {
  try {
    const response = await fetch(`${BASE_URL}/admins/create`, {
      method: "POST",
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(adminData),
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error creating admin:", error);
    throw error;
  }
};

export const updateAdmin = async (adminId, updatedData) => {
  try {
    const response = await fetch(`${BASE_URL}/admins/update/${adminId}`, {
      method: "PUT",
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(updatedData),
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error updating admin:", error);
    throw error;
  }
};

export const inActiveAdmin = async (adminId) => {
  try {
    const token = getToken();

    const response = await fetch(`${BASE_URL}/admins/delete/${adminId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        token,
      },
    });

    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }

    return await response.json();   // Example: { message: "Admin marked as Inactive successfully" }

  } catch (error) {
    console.error("Error deleting admin:", error);
    throw error;
  }
};


// ----- Category APIs -----
export const getAllCategories = async () => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/categories/all`, {
      method: "GET",
      headers: { "Content-Type": "application/json", token },
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching categories:", error);
    throw error;
  }
};

export const createCategories = async (categoryData) => {
  try {
    const token = getToken();
    const isFormData = typeof FormData !== "undefined" && categoryData instanceof FormData;
    const headers = isFormData
      ? { token }
      : { "Content-Type": "application/json", token };

    const response = await fetch(`${BASE_URL}/categories/create`, {
      method: "POST",
      headers,
      body: isFormData ? categoryData : JSON.stringify(categoryData),
    });
    if (!response.ok) {
      let errorMsg = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMsg = errorData.message || errorMsg;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMsg);
    }
    return await response.json();
  } catch (error) {
    if (error?.name === "TypeError" && String(error.message).includes("Failed to fetch")) {
      const friendly = new Error(
        "Upload blocked or image exceeds server proxy size limit (try an image under 1MB, or configure Nginx client_max_body_size)."
      );
      console.error("Error creating category:", friendly);
      throw friendly;
    }
    console.error("Error creating category:", error);
    throw error;
  }
};

export const updateCategories = async (categoryId, updatedData) => {
  try {
    const token = getToken();
    const isFormData = typeof FormData !== "undefined" && updatedData instanceof FormData;
    const headers = isFormData
      ? { token }
      : { "Content-Type": "application/json", token };

    const response = await fetch(`${BASE_URL}/categories/update/${categoryId}`, {
      method: "PUT",
      headers,
      body: isFormData ? updatedData : JSON.stringify(updatedData),
    });
    if (!response.ok) {
      let errorMsg = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMsg = errorData.message || errorMsg;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMsg);
    }
    return await response.json();
  } catch (error) {
    if (error?.name === "TypeError" && String(error.message).includes("Failed to fetch")) {
      const friendly = new Error(
        "Upload blocked or image exceeds server proxy size limit (try an image under 1MB, or configure Nginx client_max_body_size)."
      );
      console.error("Error updating category:", friendly);
      throw friendly;
    }
    console.error("Error updating category:", error);
    throw error;
  }
};


export const deleteCategory = async (categoryId) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/categories/delete/${categoryId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json", token },
    });

    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting category:", error);
    throw error;
  }
};


// Controlled 30 System Main Colors (read-only mirror used only if /api/colors endpoint is not yet reachable)
export const SYSTEM_MAIN_COLORS = [
  { _id: "black", sortOrder: 1, name: "Black", slug: "black", hex: "#181416", isFallback: true },
  { _id: "white", sortOrder: 2, name: "White", slug: "white", hex: "#faf7f2", border: "#dcd1c4", isLight: true, isFallback: true },
  { _id: "red", sortOrder: 3, name: "Red", slug: "red", hex: "#b91c2c", isFallback: true },
  { _id: "maroon", sortOrder: 4, name: "Maroon", slug: "maroon", hex: "#822735", isFallback: true },
  { _id: "pink", sortOrder: 5, name: "Pink", slug: "pink", hex: "#ec6c9f", isFallback: true },
  { _id: "rose", sortOrder: 6, name: "Rose", slug: "rose", hex: "#b56576", isFallback: true },
  { _id: "magenta", sortOrder: 7, name: "Magenta", slug: "magenta", hex: "#c2185b", isFallback: true },
  { _id: "purple", sortOrder: 8, name: "Purple", slug: "purple", hex: "#6a307d", isFallback: true },
  { _id: "lavender", sortOrder: 9, name: "Lavender", slug: "lavender", hex: "#a78bfa", isLight: true, isFallback: true },
  { _id: "blue", sortOrder: 10, name: "Blue", slug: "blue", hex: "#1d4ed8", isFallback: true },
  { _id: "navy-blue", sortOrder: 11, name: "Navy Blue", slug: "navy-blue", hex: "#172554", isFallback: true },
  { _id: "sky-blue", sortOrder: 12, name: "Sky Blue", slug: "sky-blue", hex: "#5ba4cf", isFallback: true },
  { _id: "green", sortOrder: 13, name: "Green", slug: "green", hex: "#15803d", isFallback: true },
  { _id: "dark-green", sortOrder: 14, name: "Dark Green", slug: "dark-green", hex: "#0f4c3a", isFallback: true },
  { _id: "mint-green", sortOrder: 15, name: "Mint Green", slug: "mint-green", hex: "#6ee7b7", isLight: true, isFallback: true },
  { _id: "yellow", sortOrder: 16, name: "Yellow", slug: "yellow", hex: "#eab308", isLight: true, isFallback: true },
  { _id: "mustard", sortOrder: 17, name: "Mustard", slug: "mustard", hex: "#ca8a04", isFallback: true },
  { _id: "orange", sortOrder: 18, name: "Orange", slug: "orange", hex: "#d9531e", isFallback: true },
  { _id: "peach", sortOrder: 19, name: "Peach", slug: "peach", hex: "#f4a28c", isLight: true, isFallback: true },
  { _id: "brown", sortOrder: 20, name: "Brown", slug: "brown", hex: "#78350f", isFallback: true },
  { _id: "beige", sortOrder: 21, name: "Beige", slug: "beige", hex: "#d6c3a5", border: "#c4b092", isLight: true, isFallback: true },
  { _id: "cream", sortOrder: 22, name: "Cream", slug: "cream", hex: "#f5ebd6", border: "#d8cbb0", isLight: true, isFallback: true },
  { _id: "gold", sortOrder: 23, name: "Gold", slug: "gold", hex: "#c5a059", isFallback: true },
  { _id: "silver", sortOrder: 24, name: "Silver", slug: "silver", hex: "#9ca3af", border: "#7e8591", isLight: true, isFallback: true },
  { _id: "grey", sortOrder: 25, name: "Grey", slug: "grey", hex: "#6b7280", isFallback: true },
  { _id: "teal", sortOrder: 26, name: "Teal", slug: "teal", hex: "#0d9488", isFallback: true },
  { _id: "turquoise", sortOrder: 27, name: "Turquoise", slug: "turquoise", hex: "#14b8a6", isFallback: true },
  { _id: "wine", sortOrder: 28, name: "Wine", slug: "wine", hex: "#5b1929", isFallback: true },
  { _id: "coral", sortOrder: 29, name: "Coral", slug: "coral", hex: "#f26b5b", isFallback: true },
  { _id: "multicolor", sortOrder: 30, name: "Multicolor", slug: "multicolor", hex: "#c5a059", isMulticolor: true, isFallback: true },
];

// ----- Color APIs -----
export const getAllColors = async () => {
  try {
    const response = await fetch(`${BASE_URL}/colors`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    const payload = await response.json();
    if (Array.isArray(payload?.data) && payload.data.length > 0) {
      return payload;
    }
    return { success: true, count: SYSTEM_MAIN_COLORS.length, data: SYSTEM_MAIN_COLORS, fromFallback: true };
  } catch (error) {
    console.warn("Color API unreachable, using controlled 30 Main Colors list:", error?.message);
    return { success: true, count: SYSTEM_MAIN_COLORS.length, data: SYSTEM_MAIN_COLORS, fromFallback: true };
  }
};

// ----- Product APIs -----
export const getAllProducts = async () => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/products/all`, {
      method: "GET",
      headers: { "Content-Type": "application/json", token },
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

export const createProducts = async (productData) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/products/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "token": token
      },
      body: JSON.stringify(productData),
    });

    console.log("Response status:", response.status);

    if (!response.ok) {

      let errorMessage = `Error: ${response.status}`;

      try {
        const errorData = await response.json();

        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {

        const text = await response.text();

        errorMessage = text || errorMessage;
      }

      throw new Error(errorMessage);
    }

    const data = await response.json();

    return data;
  } catch (error) {
    throw error;
  }
};

export const uploadImage = async (file) => {
  try {
    const token = getToken();
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${BASE_URL}/products/upload`, {
      method: "POST",
      headers: { token },
      body: formData,
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("Error uploading image, backend response:", text);
      throw new Error("Image upload failed");
    }

    const data = await res.json();
    return data.url;
  } catch (error) {
    console.error("Error uploading image:", error);
    throw error;
  }
};

export const updateProducts = async (productId, updatedData) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/products/update/${productId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", token },
      body: JSON.stringify(updatedData),
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error updating product:", error);
    throw error;
  }
};

export const deleteProducts = async (productId) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/products/delete/${productId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json", token },
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error deleting product:", error);
    throw error;
  }
};

const buildQueryString = (params = {}) => {
  const clean = {};
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") clean[k] = String(v);
  });
  const qs = new URLSearchParams(clean).toString();
  return qs ? `?${qs}` : "";
};

// ----- User APIs -----
export const getAllUsers = async (params = {}) => {
  try {
    const token = getToken();
    const qs = buildQueryString(params);
    const response = await fetch(`${BASE_URL}/users/all${qs}`, {
      method: "GET",
      headers: { "Content-Type": "application/json", token },
    });
    if (response.status === 404) {
      return { success: true, users: [], totalUsers: 0 };
    }
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching users:", error);
    throw error;
  }
};

export const createUser = async (userData) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/users/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", token },
      body: JSON.stringify(userData),
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error creating user:", error);
    throw error;
  }
};

export const updateUser = async (userId, updatedData) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/users/update/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", token },
      body: JSON.stringify(updatedData),
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error updating user:", error);
    throw error;
  }
};

export const deleteUser = async (userId) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/users/delete/${userId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        token,
      },
    });

    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error deleting user:", error);
    throw error;
  }
};


export const getAllOrders = async (params = {}) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/orders/all${buildQueryString(params)}`, {
      method: "GET",
      headers: { "Content-Type": "application/json", token },
    });
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching Orders:", error);
    throw error;
  }
};

export const getAdminMe = async () => {
  const response = await adminAxiosInstance.get(`/admins/me?_=${Date.now()}`);
  return response.data;
};

export const getAdminById = async (adminId) => {
  const response = await adminAxiosInstance.get(`/admins/byId/${adminId}?_=${Date.now()}`);
  return response.data;
};

export const getDashboardSummary = async (params = {}) => {
  const response = await adminAxiosInstance.get(`/admin/dashboard/summary${buildQueryString(params)}`);
  return response.data;
};

export const getDashboardRevenue = async (params = {}) => {
  const response = await adminAxiosInstance.get(`/admin/dashboard/revenue${buildQueryString(params)}`);
  return response.data;
};

export const getDashboardOrders = async (params = {}) => {
  const response = await adminAxiosInstance.get(`/admin/dashboard/orders${buildQueryString(params)}`);
  return response.data;
};

export const getDashboardProducts = async (params = {}) => {
  const response = await adminAxiosInstance.get(`/admin/dashboard/products${buildQueryString(params)}`);
  return response.data;
};

export const getDashboardCategories = async (params = {}) => {
  const response = await adminAxiosInstance.get(`/admin/dashboard/categories${buildQueryString(params)}`);
  return response.data;
};

export const refundOrder = async (orderId, amount, reason) => {
  const response = await adminAxiosInstance.post(`/orders/refund/${orderId}`, { amount, reason });
  return response.data;
};

export const cancelOrderAdmin = async (orderId, reason) => {
  const response = await adminAxiosInstance.post(`/orders/cancel/${orderId}`, { reason });
  return response.data;
};

export const updateOrderReturnStatus = async (orderId, returnStatus, note) => {
  const response = await adminAxiosInstance.put(`/orders/return-status/${orderId}`, {
    returnStatus,
    note,
  });
  return response.data;
};

export const createOrders = async (orderData) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/orders/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json", token },
      body: JSON.stringify(orderData),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Error: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error("Error creating order:", error);
    throw error;
  }
};

export const updateOrders = async (orderId, updatedData) => {
  try {
    const token = getToken();

    const response = await fetch(`${BASE_URL}/orders/update/${orderId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        token,
      },
      body: JSON.stringify(updatedData),
    });

    if (!response.ok) {
      let errorMessage = `Error updating order: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (e) {
        // Fallback if not JSON
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating order:", error);
    throw error;
  }
};


// Upload Product image

// Add this function to your existing axiosInstance.js file, after the existing uploadImage function

// Upload Product Image with productId
export const uploadProductImage = async (productId, file) => {
  try {
    const token = getToken();
    const formData = new FormData();
    formData.append("file", file);
    formData.append("productId", productId);

    const res = await fetch(`${BASE_URL}/products/upload`, {
      method: "POST",
      headers: {
        token: `${token}`,
        // Don't set Content-Type for FormData, let browser set it
      },
      body: formData,
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error("Upload failed response:", errorText);
      throw new Error(`Image upload failed: ${res.status} ${res.statusText}`);
    }

    return await res.json();
  } catch (error) {
    if (error?.name === "TypeError" && String(error.message).includes("Failed to fetch")) {
      const friendly = new Error(
        "Upload blocked or image exceeds server proxy size limit (try an image under 1MB, or configure Nginx client_max_body_size)."
      );
      console.error("Error uploading image:", friendly);
      throw friendly;
    }
    console.error("Error uploading image:", error);
    throw error;
  }
};

// Delete Product Image
export const deleteProductImage = async (productId, public_id) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/products/delete-image`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        token: `${token}`,
      },
      body: JSON.stringify({ productId, public_id }),
    });

    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // non-JSON response
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    console.error("Error deleting image:", error);
    throw error;
  }
};


// offer details api 

export const createOffer = async (offerData) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/offers/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        token,
      },
      body: JSON.stringify(offerData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating offer:", error);
    throw error;
  }
};

export const getAllOffers = async () => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/offers/all`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        token,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching offers:", error);
    throw error;
  }
};
export const updateOffer = async (offerId, offerData) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/offers/update/${offerId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        token,
      },
      body: JSON.stringify(offerData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating offer:", error);
    throw error;
  }
};

export const deleteOffer = async (offerId) => {
  try {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/offers/delete/${offerId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        token,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `Error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting offer:", error);
    throw error;
  }
};

// ----- Carousel Management APIs -----
const getAdminAuthHeaders = (isJson = false) => {
  const adminToken =
    localStorage.getItem("adminToken") ||
    sessionStorage.getItem("adminToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");
  const headers = {};
  if (isJson) headers["Content-Type"] = "application/json";
  if (adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
    headers.token = adminToken;
  }
  return headers;
};

export const getAllCarouselsAdmin = async (params = {}) => {
  try {
    const response = await adminAxiosInstance.get(
      `/carousel/admin/all${buildQueryString(params)}`
    );
    return response.data;
  } catch (error) {
    // Graceful fallback if the remote API server has not yet deployed /api/carousel/admin/all
    if (error?.response?.status === 404) {
      try {
        const legacyRes = await adminAxiosInstance.get("/carousel/all");
        const urls = Array.isArray(legacyRes?.data?.data) ? legacyRes.data.data : [];
        const legacyCarousel =
          urls.length > 0
            ? [
                {
                  _id: "legacy-homepage-carousel",
                  title: "Homepage Carousel (Legacy)",
                  categoryId: null,
                  status: "active",
                  sortOrder: 1,
                  isLegacy: true,
                  images: urls.map((url, idx) => ({
                    _id: `legacy-img-${idx}`,
                    url,
                    alt: "Homepage Carousel",
                    sortOrder: idx + 1,
                  })),
                },
              ]
            : [];
        return {
          success: true,
          total: legacyCarousel.length,
          data: legacyCarousel,
          legacyMode: true,
        };
      } catch (legacyErr) {
        if (legacyErr?.response?.status === 404) {
          return {
            success: true,
            total: 0,
            data: [],
            legacyMode: true,
          };
        }
        throw legacyErr;
      }
    }
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to load carousels"
    );
  }
};

export const createCarousel = async (formData) => {
  try {
    const response = await fetch(`${BASE_URL}/carousel`, {
      method: "POST",
      headers: getAdminAuthHeaders(false),
      body: formData,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.message || `Failed to create carousel (${response.status})`);
    }
    return payload;
  } catch (error) {
    if (error?.name === "TypeError" && String(error.message).includes("Failed to fetch")) {
      throw new Error(
        "Upload blocked or images exceed server proxy size limit. Try slightly smaller banner images."
      );
    }
    throw error;
  }
};

export const updateCarousel = async (carouselId, updateData) => {
  try {
    const response = await adminAxiosInstance.put(`/carousel/${carouselId}`, updateData);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to update carousel");
  }
};

export const uploadCarouselImages = async (carouselId, formData) => {
  try {
    const response = await fetch(`${BASE_URL}/carousel/${carouselId}/images`, {
      method: "POST",
      headers: getAdminAuthHeaders(false),
      body: formData,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.message || `Failed to upload images (${response.status})`);
    }
    return payload;
  } catch (error) {
    if (error?.name === "TypeError" && String(error.message).includes("Failed to fetch")) {
      throw new Error(
        "Upload blocked or images exceed server proxy size limit. Try slightly smaller banner images."
      );
    }
    throw error;
  }
};

export const reorderCarouselImages = async (carouselId, payload) => {
  try {
    const response = await adminAxiosInstance.put(
      `/carousel/${carouselId}/images/reorder`,
      payload
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to reorder carousel images"
    );
  }
};

export const reorderCarousels = async (payload) => {
  try {
    const response = await adminAxiosInstance.put(`/carousel/reorder`, payload);
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to reorder carousels"
    );
  }
};

export const deleteCarouselImage = async (carouselId, imageId) => {
  try {
    const response = await adminAxiosInstance.delete(
      `/carousel/${carouselId}/images/${imageId}`
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to delete carousel image"
    );
  }
};

export const deleteCarousel = async (carouselId) => {
  try {
    const response = await adminAxiosInstance.delete(`/carousel/${carouselId}`);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to delete carousel");
  }
};

// ----- FAQ Management APIs -----
export const getAdminFaqs = async (params = {}) => {
  try {
    const response = await adminAxiosInstance.get(`/faqs/admin${buildQueryString(params)}`);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to load FAQs");
  }
};

export const createFaq = async (payload) => {
  try {
    const response = await adminAxiosInstance.post("/faqs", payload);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to create FAQ");
  }
};

export const updateFaq = async (faqId, payload) => {
  try {
    const response = await adminAxiosInstance.put(`/faqs/${faqId}`, payload);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to update FAQ");
  }
};

export const toggleFaqStatus = async (faqId, isActive) => {
  try {
    const body = typeof isActive === "boolean" ? { isActive } : {};
    const response = await adminAxiosInstance.patch(`/faqs/${faqId}/status`, body);
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to update FAQ status"
    );
  }
};

export const deleteFaq = async (faqId) => {
  try {
    const response = await adminAxiosInstance.delete(`/faqs/${faqId}`);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to delete FAQ");
  }
};

// ----- Store Pricing Settings (Shipping & Tax) & Tax Rules APIs -----
export const getPricingSettings = async () => {
  try {
    const response = await adminAxiosInstance.get("/settings/pricing");
    return response.data;
  } catch (error) {
    if (error?.response?.status === 404) {
      return {
        success: true,
        legacyMode: true,
        data: {
          taxEnabled: false,
          defaultTaxRuleId: null,
          defaultTaxRule: null,
          taxRate: 0,
          shippingFee: 0,
          freeShippingThreshold: 0,
        },
      };
    }
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to load pricing settings"
    );
  }
};

export const updatePricingSettings = async (payload) => {
  try {
    const response = await adminAxiosInstance.put("/settings/pricing", payload);
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to update pricing settings"
    );
  }
};

export const getTaxRules = async (params = {}) => {
  try {
    const response = await adminAxiosInstance.get(`/tax-rules${buildQueryString(params)}`);
    return response.data;
  } catch (error) {
    if (error?.response?.status === 404) {
      return { success: true, data: [], legacyMode: true };
    }
    throw new Error(error?.response?.data?.message || error.message || "Failed to load tax rules");
  }
};

export const createTaxRule = async (payload) => {
  try {
    const response = await adminAxiosInstance.post("/tax-rules", payload);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to create tax rule");
  }
};

export const updateTaxRule = async (ruleId, payload) => {
  try {
    const response = await adminAxiosInstance.put(`/tax-rules/${ruleId}`, payload);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to update tax rule");
  }
};

export const toggleTaxRuleStatus = async (ruleId, isActive) => {
  try {
    const body = typeof isActive === "boolean" ? { isActive } : {};
    const response = await adminAxiosInstance.patch(`/tax-rules/${ruleId}/status`, body);
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to update tax rule status"
    );
  }
};

// ----- About Section Management APIs -----
export const getAdminAboutCards = async (params = {}) => {
  try {
    const response = await adminAxiosInstance.get(`/about/admin${buildQueryString(params)}`);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to load About cards");
  }
};

export const getAdminAboutCardById = async (cardId) => {
  try {
    const response = await adminAxiosInstance.get(`/about/admin/${cardId}`);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to load About card");
  }
};

export const createAboutCard = async (formDataOrPayload) => {
  const isFormData =
    typeof FormData !== "undefined" && formDataOrPayload instanceof FormData;
  try {
    if (!isFormData) {
      const response = await adminAxiosInstance.post("/about", formDataOrPayload);
      return response.data;
    }
    const response = await fetch(`${BASE_URL}/about`, {
      method: "POST",
      headers: getAdminAuthHeaders(false),
      body: formDataOrPayload,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.message || `Failed to create About card (${response.status})`);
    }
    return payload;
  } catch (error) {
    if (error?.name === "TypeError" && String(error.message).includes("Failed to fetch")) {
      throw new Error(
        "Upload blocked or image exceeds server proxy size limit. Try an image under 1MB."
      );
    }
    throw new Error(error?.response?.data?.message || error.message || "Failed to create About card");
  }
};

export const updateAboutCard = async (cardId, formDataOrPayload) => {
  const isFormData =
    typeof FormData !== "undefined" && formDataOrPayload instanceof FormData;
  try {
    if (!isFormData) {
      const response = await adminAxiosInstance.put(`/about/${cardId}`, formDataOrPayload);
      return response.data;
    }
    const response = await fetch(`${BASE_URL}/about/${cardId}`, {
      method: "PUT",
      headers: getAdminAuthHeaders(false),
      body: formDataOrPayload,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.message || `Failed to update About card (${response.status})`);
    }
    return payload;
  } catch (error) {
    if (error?.name === "TypeError" && String(error.message).includes("Failed to fetch")) {
      throw new Error(
        "Upload blocked or image exceeds server proxy size limit. Try an image under 1MB."
      );
    }
    throw new Error(error?.response?.data?.message || error.message || "Failed to update About card");
  }
};

export const toggleAboutCardStatus = async (cardId, status) => {
  try {
    const body = status ? { status } : {};
    const response = await adminAxiosInstance.patch(`/about/${cardId}/status`, body);
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to update About card status"
    );
  }
};

export const reorderAboutCards = async (payload) => {
  try {
    const response = await adminAxiosInstance.patch("/about/reorder", payload);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to reorder About cards");
  }
};

export const deleteAboutCard = async (cardId) => {
  try {
    const response = await adminAxiosInstance.delete(`/about/${cardId}`);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to delete About card");
  }
};

// ----- Customer Inquiries / Reports APIs -----
export const getAllReports = async (params = {}) => {
  try {
    const response = await adminAxiosInstance.get(`/reports/all${buildQueryString(params)}`);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to load inquiries");
  }
};

export const getReportById = async (reportId) => {
  try {
    const response = await adminAxiosInstance.get(`/reports/byId/${reportId}`);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to load inquiry");
  }
};

export const deleteReport = async (reportId) => {
  try {
    const response = await adminAxiosInstance.delete(`/reports/delete/${reportId}`);
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message || "Failed to delete inquiry");
  }
};

// ----- Dynamic Shipping / Shiprocket APIs -----
export const getShippingConfig = async () => {
  try {
    const response = await adminAxiosInstance.get("/shipping/config");
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to load shipping configuration"
    );
  }
};

export const getShiprocketStatus = async () => {
  try {
    const response = await adminAxiosInstance.get("/shipping/status", { timeout: 25000 });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to check Shiprocket status"
    );
  }
};

export const testShippingRate = async (payload) => {
  try {
    const response = await adminAxiosInstance.post("/shipping/test-quote", payload, {
      timeout: 25000,
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to fetch live shipping rate"
    );
  }
};

export const syncOrderShiprocket = async (orderId, forceRetry = false) => {
  try {
    const response = await adminAxiosInstance.post(
      `/shipping/orders/${orderId}/sync`,
      { forceRetry },
      { timeout: 25000 }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to sync order to Shiprocket"
    );
  }
};

export const getShiprocketCouriers = async () => {
  try {
    const response = await adminAxiosInstance.get("/shipping/couriers", { timeout: 25000 });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to load Shiprocket couriers"
    );
  }
};

export const getOrderEligibleCouriers = async (orderId) => {
  try {
    const response = await adminAxiosInstance.get(`/shipping/orders/${orderId}/couriers`, {
      timeout: 25000,
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to load serviceable couriers for order"
    );
  }
};

export const assignOrderCourier = async (orderId, courierId) => {
  try {
    const response = await adminAxiosInstance.post(
      `/shipping/orders/${orderId}/assign-courier`,
      { courierId },
      { timeout: 25000 }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to assign courier"
    );
  }
};

// ----- Admin Notification Center APIs -----
export const getAdminNotifications = async (params = {}) => {
  try {
    const response = await adminAxiosInstance.get("/admin/notifications", { params });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to fetch notifications"
    );
  }
};

export const getAdminUnreadNotificationCount = async () => {
  try {
    const response = await adminAxiosInstance.get("/admin/notifications/unread-count");
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to fetch unread count"
    );
  }
};

export const markAdminNotificationAsRead = async (id) => {
  try {
    const response = await adminAxiosInstance.patch(`/admin/notifications/${id}/read`);
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to mark notification as read"
    );
  }
};

export const markAllAdminNotificationsAsRead = async (filter = "all") => {
  try {
    const response = await adminAxiosInstance.patch("/admin/notifications/read-all", { filter });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to mark all notifications as read"
    );
  }
};

export const deleteAdminNotification = async (id) => {
  try {
    const response = await adminAxiosInstance.delete(`/admin/notifications/${id}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to delete notification"
    );
  }
};

export const getAdminNotificationPreferences = async () => {
  try {
    const response = await adminAxiosInstance.get("/admin/notifications/preferences");
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to load notification settings"
    );
  }
};

export const updateAdminNotificationPreferences = async (payload) => {
  try {
    const response = await adminAxiosInstance.put("/admin/notifications/preferences", payload);
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || error.message || "Failed to update notification settings"
    );
  }
};
