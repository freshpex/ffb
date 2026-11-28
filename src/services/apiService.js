import axios from "axios";
import { auth } from "../firebase";
import { API_BASE_URL } from "../utils/apiConfig";

// Create axios instance with base URL
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {},
});

let sessionRefreshPromise = null;

const refreshBackendSession = async () => {
  if (!auth.currentUser) throw new Error("No active user session");
  if (!sessionRefreshPromise) {
    sessionRefreshPromise = (async () => {
      const firebaseToken = await auth.currentUser.getIdToken(true);
      const response = await axios.post(`${API_BASE_URL}/auth/login`, {
        uid: auth.currentUser.uid,
        email: auth.currentUser.email,
        firebaseToken,
      });
      const { token, user } = response.data;
      localStorage.setItem("ffb_auth_token", token);
      sessionStorage.setItem("ffb_auth_token", token);
      if (user) {
        const serialized = JSON.stringify(user);
        localStorage.setItem("ffb_current_user", serialized);
        sessionStorage.setItem("ffb_current_user", serialized);
      }
      return token;
    })().finally(() => {
      sessionRefreshPromise = null;
    });
  }
  return sessionRefreshPromise;
};

const getValidAuthToken = (requestUrl = "") => {
  const isAdminEndpoint = requestUrl.includes("/admin/");

  const tokenFromStorage = (keys) => {
    for (const key of keys) {
      const token = sessionStorage.getItem(key);
      if (token && !token.startsWith("mock_token_")) {
        return token;
      }

      const localToken = localStorage.getItem(key);
      if (localToken && !localToken.startsWith("mock_token_")) {
        return localToken;
      }
    }

    return null;
  };

  if (isAdminEndpoint) {
    return (
      tokenFromStorage(["ffb_admin_token"]) ||
      tokenFromStorage(["ffb_auth_token"])
    );
  }

  const sessionUserToken = sessionStorage.getItem("ffb_auth_token");
  if (sessionUserToken && !sessionUserToken.startsWith("mock_token_")) {
    return sessionUserToken;
  }

  const localUserToken = localStorage.getItem("ffb_auth_token");
  if (localUserToken && !localUserToken.startsWith("mock_token_")) {
    return localUserToken;
  }

  const sessionAdminToken = sessionStorage.getItem("ffb_admin_token");
  if (sessionAdminToken && !sessionAdminToken.startsWith("mock_token_")) {
    return sessionAdminToken;
  }

  const localAdminToken = localStorage.getItem("ffb_admin_token");
  if (localAdminToken && !localAdminToken.startsWith("mock_token_")) {
    return localAdminToken;
  }

  return null;
};

// Add auth token to requests
api.interceptors.request.use(
  async (config) => {
    try {
      const isFormData =
        typeof FormData !== "undefined" && config.data instanceof FormData;
      if (isFormData && config.headers) {
        delete config.headers["Content-Type"];
        delete config.headers["content-type"];
      }

      const token = getValidAuthToken(config.url || "");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        return config;
      }

      const publicEndpoints = [
        "/auth/login",
        "/auth/register",
        "/auth/forgot-password",
        "/market/prices",
        "/dashboard",
      ];

      const isPublicEndpoint = publicEndpoints.some((endpoint) =>
        config.url.includes(endpoint),
      );

      if (isPublicEndpoint) {
        return config;
      }

      return Promise.reject({
        response: {
          status: 401,
          data: { message: "Not authenticated with a valid token" },
        },
        isAuthError: true,
      });
    } catch (error) {
      console.error("Request interceptor error:", error);
      return Promise.reject(error);
    }
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const errorType = error.response?.data?.error?.type;
    const isAdminRequest = originalRequest?.url?.includes("/admin/");
    if (
      error.response?.status === 401 &&
      !isAdminRequest &&
      !originalRequest?._sessionRetried &&
      auth.currentUser &&
      ["token_expired", "invalid_token", "authentication_error"].includes(errorType)
    ) {
      originalRequest._sessionRetried = true;
      const refreshedToken = await refreshBackendSession();
      originalRequest.headers.Authorization = `Bearer ${refreshedToken}`;
      return api(originalRequest);
    }

    if (!error.isAuthError) {
      const message =
        error.response?.data?.message || "An unexpected error occurred";
      console.error("API Error:", message);
    }

    // Handle account suspension/inactive errors
    console.log("API Interceptor - Error Type:", errorType);
    console.log("API Interceptor - Full Error Response:", error.response?.data);
    
    if (errorType === "account_suspended" || errorType === "account_inactive") {
      console.log("Account blocked detected - Type:", errorType);
      
      // Trigger a profile refetch so the modal appears
      // We'll dispatch this through the Redux store
      if (typeof window !== "undefined" && window.__REDUX_STORE__) {
        try {
          const userSlice = await import("../redux/slices/userSlice");
          console.log("Dispatching fetchUserProfile to refresh user status");
          await window.__REDUX_STORE__.dispatch(userSlice.fetchUserProfile());
        } catch (importError) {
          console.error("Failed to import userSlice or dispatch:", importError);
        }
      } else {
        console.warn("Redux store not available in window.__REDUX_STORE__");
      }
      
      // Add a specific flag to the error so we can handle it
      error.isAccountBlocked = true;
      error.blockReason = errorType === "account_suspended" ? "suspended" : "inactive";
    }

    return Promise.reject(error);
  },
);

// User endpoints
export const userService = {
  getProfile: () => api.get("/users/profile"),
  updateProfile: (data) => api.put("/users/profile", data),
  // Let the browser/axios set the multipart boundary automatically.
  uploadKYC: (formData) => api.post("/users/kyc", formData),
  getBalanceHistory: (params) => api.get("/users/balance/history", { params }),
  verifyWithdrawalPin: (pin) =>
    api.post("/users/security/withdrawal-pin/verify", { pin }),
};

// Transaction endpoints
export const transactionService = {
  getDeposits: (params) => api.get("/transactions/deposits", { params }),
  getWithdrawals: (params) => api.get("/transactions/withdrawals", { params }),
  createDeposit: (data) => api.post("/transactions/deposit", data),
  createWithdrawal: (data) => api.post("/transactions/withdraw", data),
  getTransaction: (id) => api.get(`/transactions/${id}`),
  cancelTransaction: (id) => api.post(`/transactions/${id}/cancel`),
};

// Investment endpoints
export const investmentService = {
  getInvestments: () => api.get("/investments"),
  createInvestment: (data) => api.post("/investments", data),
  getInvestment: (id) => api.get(`/investments/${id}`),
  withdrawInvestment: (id) => api.post(`/investments/${id}/withdraw`),
  getPlans: () => api.get("/investments/plans"),
};

// Trading endpoints
export const tradingService = {
  getMarketPrices: () => api.get("/trading/market/prices"),
  getMarketPrice: (symbol) => api.get(`/trading/market/price?symbol=${symbol}`),
  getOrderbook: (symbol) => api.get(`/trading/market/orderbook/${symbol}`),
  getCandlesticks: (symbol, interval, limit) =>
    api.get(`/trading/market/candlesticks`, {
      params: { symbol, interval, limit },
    }),
  getTradingPairs: () => api.get("/trading/market/pairs"),
  getRecentTrades: (symbol) =>
    api.get(`/trading/market/trades`, { params: { symbol } }),

  // Order endpoints
  getOrders: (params) => api.get("/trading/orders", { params }),
  placeOrder: (data) => api.post("/trading/orders", data),
  getOrder: (id) => api.get(`/trading/orders/${id}`),
  cancelOrder: (id) => api.delete(`/trading/orders/${id}`),
  getPositions: () => api.get("/trading/positions"),
};

// Task endpoints
export const taskService = {
  getTasks: (params) => api.get("/tasks", { params }),
  getUserTasks: () => api.get("/tasks/user"),
  getTaskById: (id) => api.get(`/tasks/${id}`),
  startTask: (taskId) => api.post(`/tasks/${taskId}/start`),
  updateTaskProgress: (taskId, data) =>
    api.put(`/tasks/${taskId}/progress`, data),
  claimTaskReward: (taskId) => api.post(`/tasks/${taskId}/claim`),
  getTaskStatistics: () => api.get("/tasks/statistics"),
};

// Admin endpoints
export const adminService = {
  getInvestmentPlans: () => api.get("/admin/investment-plans"),
  createInvestmentPlan: (data) => api.post("/admin/investment-plans", data),
  saveInvestmentPlanDraft: (id, data) =>
    api.put(`/admin/investment-plans/${id}`, data),
  publishInvestmentPlan: (id) =>
    api.post(`/admin/investment-plans/${id}/publish`),
  closeInvestmentPlan: (id) => api.delete(`/admin/investment-plans/${id}`),
  getUsers: (params) => api.get("/admin/users", { params }),
  getUserDetails: (id) => api.get(`/admin/users/${id}`),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  getPendingWithdrawals: () => api.get("/admin/withdrawals/pending"),
  approveWithdrawal: (id) => api.post(`/admin/withdrawals/${id}/approve`),
  rejectWithdrawal: (id, reason) =>
    api.post(`/admin/withdrawals/${id}/reject`, { reason }),
  getSystemStats: () => api.get("/admin/stats"),
  getKYCRequests: () => api.get("/admin/kyc/pending"),
  approveKYC: (userId, docType) =>
    api.post(`/admin/kyc/${userId}/approve`, { docType }),
  rejectKYC: (userId, docType, reason) =>
    api.post(`/admin/kyc/${userId}/reject`, { docType, reason }),
  syncYoutubePlaylist: (data) =>
    api.post(`/admin/education/sync-youtube`, data),
  listImports: (params) => api.get(`/admin/education/imports`, { params }),
  getImportById: (id) => api.get(`/admin/education/imports/${id}`),

  // Admin impersonation
  impersonateUser: (targetUserId, { masterKey, reason } = {}) =>
    api.post(`/admin/impersonate`, { targetUserId, masterKey, reason }),
  revokeImpersonation: (logId) => api.post(`/admin/impersonate/revoke`, { logId }),
  adjustUserBalance: (userId, data) =>
    api.post(`/admin/users/${userId}/balance`, data),
  createUserLedgers: (userId, data) =>
    api.post(`/admin/users/${userId}/ledgers`, data),
  createUserTrade: (userId, data) =>
    api.post(`/admin/users/${userId}/trades`, data),
  getUserTrades: (userId) => api.get(`/admin/users/${userId}/trades`),
  updateUserTrade: (userId, tradeId, data) =>
    api.put(`/admin/users/${userId}/trades/${tradeId}`, data),
  createUserInvestment: (userId, data) =>
    api.post(`/admin/users/${userId}/investments`, data),
  getUserInvestments: (userId) =>
    api.get(`/admin/users/${userId}/investments`),
  updateUserInvestment: (userId, investmentId, data) =>
    api.put(`/admin/users/${userId}/investments/${investmentId}`, data),
  sendUserNotification: (userId, data) =>
    api.post(`/admin/users/${userId}/notifications`, data),
};
export const educationService = {
  getResources: (params) => api.get(`/education`, { params }),
  getFeatured: () => api.get(`/education/featured`),
  getCategories: () => api.get(`/education/categories`),
  getById: (id) => api.get(`/education/${id}`),
};

// Shop endpoints
export const shopService = {
  // Products
  searchProducts: (params) => api.get("/products/search", { params }),
  getCachedProducts: (params) => api.get("/products/cached", { params }),
  getProductById: (id) => api.get(`/products/${id}`),
  getCategories: () => api.get("/products/categories"),
  getTrending: (limit = 10) => api.get(`/products/trending?limit=${limit}`),

  // Cart
  getCart: () => api.get("/cart"),
  addToCart: (data) => api.post("/cart/add", data),
  updateCartItem: (data) => api.put("/cart/update", data),
  removeFromCart: (productId) => api.delete(`/cart/remove/${productId}`),
  clearCart: () => api.delete("/cart/clear"),

  // Orders
  createOrder: (data) => api.post("/shop/orders", data),
  getOrders: (params) => api.get("/shop/orders", { params }),
  getOrderById: (orderId) => api.get(`/shop/orders/${orderId}`),
  cancelOrder: (orderId, reason) =>
    api.post(`/shop/orders/${orderId}/cancel`, { reason }),
  getOrderStats: () => api.get("/shop/orders/stats"),

  // Admin
  getAllOrders: (params) => api.get("/shop/orders/admin/all", { params }),
  updateOrderStatus: (orderId, data) =>
    api.put(`/shop/orders/admin/${orderId}`, data),
};

// Add proxy functions for external APIs
export const proxyService = {
  async getCoinGeckoData(endpoint, params = {}) {
    try {
      const queryString = new URLSearchParams(params).toString();
      const url = `/api/market/proxy/coingecko/${endpoint}${queryString ? `?${queryString}` : ""}`;
      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error("Error fetching CoinGecko data:", error);
      throw error;
    }
  },
};

const apiService = {
  ...api,
  ...userService,
  ...transactionService,
  ...investmentService,
  ...tradingService,
  ...taskService,
};

export default apiService;
