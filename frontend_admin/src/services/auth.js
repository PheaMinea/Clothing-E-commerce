import { authAPI } from './api';

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('adminToken', token);
  } else {
    localStorage.removeItem('adminToken');
  }
};

export const setUserData = (user) => {
  localStorage.setItem('adminUser', JSON.stringify(user));
};

export const getUserData = () => {
  const user = localStorage.getItem('adminUser');
  return user ? JSON.parse(user) : null;
};

export const isAuthenticated = () => {
  const token = localStorage.getItem('adminToken');
  const user = getUserData();
  return !!(token && user && user.is_admin);
};

export const logout = () => {
  localStorage.removeItem('adminToken');
  localStorage.removeItem('adminUser');
  window.location.href = '/login';
};

export const login = async (email, password) => {
  try {
    const response = await authAPI.login(email, password);
    const { access_token } = response.data;
    
    setAuthToken(access_token);
    
    // Get user info
    const userResponse = await authAPI.getMe();
    const user = userResponse.data;
    
    if (!user.is_admin) {
      logout();
      throw new Error('Not an admin user');
    }
    
    setUserData(user);
    return { success: true, user };
  } catch (error) {
    console.error('Login error:', error);
    return { 
      success: false, 
      error: error.response?.data?.detail || 'Login failed' 
    };
  }
};