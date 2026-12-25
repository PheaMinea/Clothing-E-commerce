import api from './api';

export const orderService = {
  async createOrder(orderData) {
    const response = await api.post('/api/orders', orderData);
    return response.data;
  },

  async getOrder(id) {
    const response = await api.get(`/api/orders/${id}`);
    return response.data;
  },

  async getOrderTracking(id) {
    const response = await api.get(`/api/orders/${id}/tracking`);
    return response.data;
  },

  async getOrderByTransaction(transactionId) {
    try {
      // This endpoint should be public (no auth required)
      const response = await api.get(`/api/orders/transaction/${transactionId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching order by transaction:', error);
      throw error;
    }
  },

  async getUserOrders() {
    const response = await api.get('/api/orders/my-orders');
    return response.data;
  },

  async createPaymentCheckout(paymentData) {
    const response = await api.post('/api/payment/create-checkout', paymentData);
    return response.data;
  },

  async verifyPayment(transactionId) {
    try {
      const response = await api.post('/api/orders/verify-payment', { 
        transaction_id: transactionId 
      });
      return response.data;
    } catch (error) {
      console.error('Error verifying payment:', error);
      throw error;
    }
  },
};
