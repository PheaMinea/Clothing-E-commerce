import axios from 'axios';
import toast from 'react-hot-toast';

const configuredApiUrl = (process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const API_URL = configuredApiUrl.endsWith('/api') ? configuredApiUrl : `${configuredApiUrl}/api`;
export const resolveMediaUrl = (path) => {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  try { return new URL(path, `${new URL(configuredApiUrl).origin}/`).toString(); }
  catch { return path; }
};

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // Add timeout to prevent hanging requests
  timeout: 10000,
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Log API requests in development
    if (process.env.NODE_ENV === 'development') {
      const isSensitiveRequest = /\/settings\/password/i.test(config.url || '');
      console.log(`API Request: ${config.method.toUpperCase()} ${config.url}`, isSensitiveRequest ? '[REDACTED]' : (config.data || config.params));
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    // Log API responses in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`API Response: ${response.status} ${response.config.url}`, response.data);
    }
    return response;
  },
  (error) => {
    // Handle timeout errors
    if (error.code === 'ECONNABORTED') {
      toast.error('Request timeout. Please try again.');
      return Promise.reject(error);
    }
    
    if (error.response?.status === 401) {
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminUser');
      window.location.href = '/login';
      toast.error('Session expired. Please login again.');
    } else if (error.response?.status === 403) {
      toast.error('You do not have permission to perform this action');
    } else if (error.response?.status === 404) {
      toast.error('Resource not found');
    } else if (error.response?.status >= 500) {
      toast.error('Server error. Please try again later.');
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);
    return axios.post(`${API_URL}/auth/login`, formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
  },
  getMe: () => api.get('/auth/me'),
};

// Products API
export const productsAPI = {
  getAll: (includeTest = false, params = {}) => api.get('/products', { params: { include_test: includeTest, ...params } }),
  getById: (id, includeTest = false) => api.get(`/products/${id}?include_test=${includeTest}`),
  getTest: () => api.get('/products/test'),
  getTestById: (id) => api.get(`/products/test/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  uploadImage: (file) => {
    const body = new FormData();
    body.append('image', file);
    return api.post('/products/upload-image', body);
  },
};

export const productImagesAPI = {
  list: (productId) => api.get(`/admin/products/${productId}/images`),
  create: (productId, data) => api.post(`/admin/products/${productId}/images`, data),
  remove: (productId, imageId) => api.delete(`/admin/products/${productId}/images/${imageId}`),
};

export const variantsAPI = {
  list: (productId, params = {}) => api.get(`/admin/products/${productId}/variants`, { params }),
  create: (productId, data) => api.post(`/admin/products/${productId}/variants`, data),
  update: (id, data) => api.put(`/admin/variants/${id}`, data),
  remove: (id) => api.delete(`/admin/variants/${id}`),
};

// Orders API with enhanced payment verification
export const ordersAPI = {
  getAll: (skip = 0, limit = 100) => api.get(`/orders?skip=${skip}&limit=${limit}`),
  getById: (id) => api.get(`/orders/${id}`),
  getByTransaction: (transactionId) => api.get(`/orders/transaction/${transactionId}`),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, status),
  
  // Enhanced verify payment with better error handling
  verifyPayment: async (transactionId) => {
    try {
      const response = await api.post('/orders/verify-payment', { 
        transaction_id: transactionId 
      });
      
      // If payment is verified, return success
      if (response.data.verified) {
        return {
          ...response,
          data: {
            ...response.data,
            success: true,
            message: response.data.message || 'Payment verified successfully'
          }
        };
      }
      
      return response;
    } catch (error) {
      console.error('Payment verification error:', error);
      throw error;
    }
  },
  
  // Add a method to check payment status only
  checkPaymentStatus: (transactionId) => api.get(`/payment/check-status/${transactionId}`),
};

// Users API
export const usersAPI = {
  getAll: () => api.get('/users'),
  create: (data) => api.post('/users', data),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
};

// Dashboard API
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  getRecentOrders: (limit = 10) => api.get(`/dashboard/recent-orders?limit=${limit}`),
  getTopProducts: (limit = 10) => api.get(`/dashboard/top-products?limit=${limit}`),
  getSalesOverview: (days = 30) => api.get(`/dashboard/sales-overview?days=${days}`),
  getMonthlyOverview: (months = 12) => api.get(`/dashboard/monthly-overview?months=${months}`),
  getOrdersOverview: (period = '30d') => api.get('/dashboard/orders-overview', { params: { period } }),
};

export const categoriesAPI = {
  list: (params = {}) => api.get('/admin/categories', { params }),
  get: (id) => api.get(`/admin/categories/${id}`),
  create: (data) => api.post('/admin/categories', data),
  update: (id, data) => api.put(`/admin/categories/${id}`, data),
  remove: (id) => api.delete(`/admin/categories/${id}`),
};

export const paymentsAPI = {
  list: (params = {}) => api.get('/admin/payments', { params }),
  get: (id) => api.get(`/admin/payments/${id}`),
  verifyOrder: (transactionId) => ordersAPI.verifyPayment(transactionId),
};

export const inventoryAPI = {
  list: (params = {}) => api.get('/admin/inventory', { params }),
  transactions: (params = {}) => api.get('/admin/inventory/transactions', { params }),
  adjust: (data) => api.post('/admin/inventory/adjustments', data),
};

export const shipmentsAPI = {
  list: (params = {}) => api.get('/admin/shipments', { params }),
  get: (id) => api.get(`/admin/shipments/${id}`),
  create: (data) => api.post('/admin/shipments', data),
  update: (id, data) => api.patch(`/admin/shipments/${id}`, data),
};

export const couponsAPI = {
  list: (params = {}) => api.get('/admin/coupons', { params }),
  get: (id) => api.get(`/admin/coupons/${id}`),
  create: (data) => api.post('/admin/coupons', data),
  update: (id, data) => api.put(`/admin/coupons/${id}`, data),
  remove: (id) => api.delete(`/admin/coupons/${id}`),
};

export const reviewsAPI = {
  list: (params = {}) => api.get('/admin/reviews', { params }),
  moderate: (id, status) => api.patch(`/admin/reviews/${id}`, { status }),
};

export const refundsAPI = {
  list: (params = {}) => api.get('/admin/refunds', { params }),
  get: (id) => api.get(`/admin/refunds/${id}`),
};

export const notificationsAPI = {
  list: (params = {}) => api.get('/admin/notifications', { params }),
  markRead: (id) => api.patch(`/admin/notifications/${id}/read`),
};

export const auditLogsAPI = {
  list: (params = {}) => api.get('/admin/audit-logs', { params }),
};

export const rolesAPI = {
  list: (params = {}) => api.get('/admin/roles', { params }),
};

export const settingsAPI = {
  get: () => api.get('/admin/settings'),
  update: (data) => api.put('/admin/settings', data),
  changePassword: (data) => api.post('/admin/settings/password', data),
};

// Payment API
export const paymentAPI = {
  createCheckout: (data) => api.post('/payment/create-checkout', data),
  verify: (data) => api.post('/payment/verify', data),
  checkStatus: (transactionId) => api.get(`/payment/check-status/${transactionId}`),
};

// Helper function to handle API errors
export const handleApiError = (error, defaultMessage = 'An error occurred') => {
  if (error.response) {
    // The request was made and the server responded with a status code
    // that falls out of the range of 2xx
    const message = error.response.data?.detail || error.response.data?.message || defaultMessage;
    toast.error(message);
    return message;
  } else if (error.request) {
    // The request was made but no response was received
    toast.error('No response from server. Please check your connection.');
    return 'Network error';
  } else {
    // Something happened in setting up the request that triggered an Error
    toast.error(defaultMessage);
    return defaultMessage;
  }
};

export default api;
