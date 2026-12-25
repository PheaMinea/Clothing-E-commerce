import api from './api';

export const productService = {
  /**
   * Get all products with optional filters
   */
  async getProducts(params = {}) {
    try {
      const response = await api.get('/api/products', { 
        params: { include_test: false, limit: 200, ...params },
      });
      return response.data;
    } catch (error) {
      console.error('Error in getProducts:', error);
      
      // Handle different error types
      if (error.code === 'ECONNREFUSED') {
        throw new Error('Cannot connect to server. Please make sure the backend is running on port 8000.');
      }
      
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        console.error('Server responded with error:', {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
          url: error.config.url
        });
        
        // Handle 307 redirect specifically
        if (error.response.status === 307) {
          throw new Error('Server redirect issue. Please check backend configuration.');
        }
        if (error.response.status >= 500) {
          throw new Error('We could not load the collection right now. Please try again.');
        }
        throw new Error(error.response.data?.detail || `Server error: ${error.response.status}`);
      } else if (error.request) {
        // The request was made but no response was received
        console.error('No response received from server');
        throw new Error('Cannot connect to server. Please check if the backend is running.');
      } else {
        // Something happened in setting up the request that triggered an Error
        console.error('Error setting up request:', error.message);
        throw new Error('Failed to make request. Please try again.');
      }
    }
  },

  async getCategories() {
    const response = await api.get('/api/products/categories');
    return response.data;
  },

  async getBestSellers(limit = 8) {
    const response = await api.get('/api/products/best-sellers', { params: { limit } });
    return response.data;
  },

  async getReviews(productId) {
    const response = await api.get(`/api/products/reviews/${productId}`);
    return response.data;
  },

  async getProductGallery(productId) {
    const response = await api.get(`/api/products/gallery/${productId}`);
    return response.data;
  },

  /**
   * Get a single product by ID
   */
  async getProduct(id, params = {}) {
    const response = await api.get(`/api/products/${Number(id)}`, { params });
    return response.data;
  },

  /**
   * Get formatted price
   */
  getFormattedPrice(product) {
    if (!product) return '$0.00';
    
    if (product.discount_percent > 0) {
      return `$${product.final_price?.toFixed(2)} (was $${product.regular_price?.toFixed(2)})`;
    }
    
    return `$${product.regular_price?.toFixed(2)}`;
  }
};
