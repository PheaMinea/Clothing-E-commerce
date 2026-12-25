import api from './api';

export const authService = {
  async register(userData) {
    try {
      const response = await api.post('/api/auth/register', userData);
      return response.data;
    } catch (error) {
      console.error('Register error:', error);
      throw error;
    }
  },

  async login(email, password) {
    try {
      // FastAPI's OAuth2PasswordRequestForm accepts URL-encoded form data.
      // Using URLSearchParams lets Axios set the correct content type reliably.
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);
      
      const response = await api.post('/api/auth/login', formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });
      
      // Store token immediately
      if (response.data.access_token) {
        localStorage.setItem('token', response.data.access_token);
      }
      
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  },

  async getCurrentUser() {
    try {
      const response = await api.get('/api/auth/me');
      return response.data;
    } catch (error) {
      console.error('Get current user error:', error);
      
      // If token is invalid, clear it
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
      }
      
      throw error;
    }
  },

  async validateToken() {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return { valid: false, user: null };
      }
      
      const user = await this.getCurrentUser();
      return { valid: true, user };
    } catch (error) {
      return { valid: false, user: null };
    }
  },

  logout() {
    localStorage.removeItem('token');
    sessionStorage.removeItem('redirectAfterLogin');
  },

  isAuthenticated() {
    return !!localStorage.getItem('token');
  }
};
