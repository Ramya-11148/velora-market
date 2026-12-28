
import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://velora-market.onrender.com/api";

const BACKEND_URL = API_BASE_URL.replace(/\/api\/?$/, "");

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const adminHttp = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

let adminTokenProvider = null;

export function setAdminAccessTokenProvider(fn) {
  adminTokenProvider = fn;
}

adminHttp.interceptors.request.use((config) => {
  if (!config.headers.Authorization && typeof adminTokenProvider === "function") {
    const token = adminTokenProvider();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  return config;
});

adminHttp.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAdminLogin = url.includes("/admin/login");

    if (error.response?.status === 401 && !isAdminLogin) {
      window.dispatchEvent(new Event("velora:admin-auth-expired"));
    }

    return Promise.reject(error);
  }
);

const TOKEN_KEY = "velora_jwt_token";

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  if (!token) {
    localStorage.removeItem(TOKEN_KEY);
  } else {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function extractErrorMessage(
  err,
  fallback = "Something went wrong. Please try again."
) {
  const data = err?.response?.data;

  if (!data) return err?.message || fallback;
  if (typeof data === "string") return data;
  if (data.error) return data.error;
  if (data.message) return data.message;

  return fallback;
}

export function formatCurrency(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

// Convert relative image paths into Render backend URLs
export function resolveImageUrl(url) {
  if (!url) return "";

  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("data:")
  ) {
    return url;
  }

  const cleanPath = url.startsWith("/") ? url : `/${url}`;

  return `${BACKEND_URL}${cleanPath}`;
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAuthAttempt =
      url.includes("/auth/login") || url.includes("/auth/register");

    if (error.response?.status === 401 && !isAuthAttempt) {
      setStoredToken(null);
      window.dispatchEvent(new Event("velora:auth-expired"));
    }

    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (payload) => api.post("/auth/register", payload),
  login: (payload) => api.post("/auth/login", payload),
  logout: () => api.post("/auth/logout"),
  getProfile: () => api.get("/auth/profile"),
  updateProfile: (payload) => api.patch("/auth/profile", payload),
  forgotPassword: (email) => api.post("/auth/forgot-password", { email }),
  resetPassword: (payload) => api.post("/auth/reset-password", payload),
  changePassword: (payload) => api.post("/auth/change-password", payload),
  listAddresses: () => api.get("/auth/addresses"),
  createAddress: (payload) => api.post("/auth/addresses", payload),
  deleteAddress: (id) => api.delete(`/auth/addresses/${id}`),
};

export const currencyAPI = {
  getRates: () => api.get("/currency/rates"),
  detectByIp: () => api.get("/currency/detect"),
  reverseGeocode: (lat, lon) =>
    api.get("/currency/reverse-geocode", { params: { lat, lon } }),
};

export const storeAPI = {
  getHome: () => api.get("/home"),
  search: (q) => api.get("/search", { params: { q } }),
  getProductCategories: () => api.get("/products/categories"),
  getProducts: (params) => api.get("/products", { params }),
  getProduct: (id) => api.get(`/products/${id}`),
  getFoodCategories: () => api.get("/food/categories"),
  getRestaurants: (params) => api.get("/restaurants", { params }),
  getRestaurantMenu: (id, params) =>
    api.get(`/restaurants/${id}/menu`, { params }),
  getFoodItems: (params) => api.get("/food", { params }),
};

export const cartAPI = {
  getCart: () => api.get("/cart"),
  addItem: (payload) => api.post("/cart/add", payload),
  updateItem: (itemId, quantity) =>
    api.put("/cart/update", { id: itemId, quantity }),
  removeItem: (itemId) => api.delete(`/cart/remove/${itemId}`),
  clear: (type = "all") =>
    api.delete("/cart/clear", { params: { type } }),
};

export const orderAPI = {
  list: () => api.get("/orders"),
  place: (payload) => api.post("/orders", payload),
  get: (id) => api.get(`/orders/${id}`),
  cancel: (id) => api.post(`/orders/${id}/cancel`),
};

export const adminAPI = {
  login: (payload) => adminHttp.post("/admin/login", payload),
  logout: () => adminHttp.post("/admin/logout"),
  verifyMe: (accessToken) =>
    adminHttp.get("/admin/me", {
      headers: accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : {},
    }),
  getStats: () => adminHttp.get("/admin/dashboard"),

  listProducts: (params) =>
    adminHttp.get("/products", {
      params: { ...params, include_hidden: "true" },
    }),
  createProduct: (data) => adminHttp.post("/products", data),
  updateProduct: (id, data) => adminHttp.put(`/products/${id}`, data),
  deleteProduct: (id) => adminHttp.delete(`/products/${id}`),

  listProductCategories: () =>
    adminHttp.get("/products/categories", {
      params: { all: "true" },
    }),
  createProductCategory: (data) =>
    adminHttp.post("/products/categories", data),
  deleteProductCategory: (id) =>
    adminHttp.delete(`/products/categories/${id}`),

  listRestaurants: (params) =>
    adminHttp.get("/restaurants", {
      params: { ...params, include_hidden: "true" },
    }),
  createRestaurant: (data) => adminHttp.post("/restaurants", data),
  updateRestaurant: (id, data) =>
    adminHttp.put(`/restaurants/${id}`, data),
  deleteRestaurant: (id) => adminHttp.delete(`/restaurants/${id}`),

  listFoodCategories: () => adminHttp.get("/food/categories"),
  createFoodCategory: (data) =>
    adminHttp.post("/food/categories", data),
  deleteFoodCategory: (id) =>
    adminHttp.delete(`/food/categories/${id}`),

  listFoodItems: (params) =>
    adminHttp.get("/food", {
      params: { ...params, include_hidden: "true" },
    }),
  createFoodItem: (data) => adminHttp.post("/food", data),
  updateFoodItem: (id, data) => adminHttp.put(`/food/${id}`, data),
  deleteFoodItem: (id) => adminHttp.delete(`/food/${id}`),

  listOrders: (params) => adminHttp.get("/admin/orders", { params }),
  updateOrderStatus: (id, status) =>
    adminHttp.put(`/admin/orders/${id}/status`, { status }),

  listUsers: (params) => adminHttp.get("/admin/users", { params }),
  getUser: (id) => adminHttp.get(`/admin/users/${id}`),
  updateUser: (id, data) =>
    adminHttp.put(`/admin/users/${id}`, data),
};
