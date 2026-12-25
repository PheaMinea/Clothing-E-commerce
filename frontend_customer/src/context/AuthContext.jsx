import React, { createContext, useState, useContext, useEffect } from 'react';
import { authService } from '../services/authService';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        console.log('Checking auth, token exists:', !!token);
        
        if (token) {
          try {
            const userData = await authService.getCurrentUser();
            console.log('User authenticated:', userData);
            setUser(userData);
          } catch (error) {
            console.error('Token validation failed:', error);
            // Token is invalid or expired
            localStorage.removeItem('token');
            sessionStorage.removeItem('token');
            setUser(null);
          }
        } else {
          console.log('No token found');
          setUser(null);
        }
      } catch (error) {
        console.error('Auth check error:', error);
        setUser(null);
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    };

    checkUser();
  }, []);

  const login = async (email, password, remember = true) => {
    try {
      const response = await authService.login(email, password);
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      (remember ? localStorage : sessionStorage).setItem('token', response.access_token);
      
      // Get user data after successful login
      const userData = await authService.getCurrentUser();
      setUser(userData);
      
      toast.success('Login successful!');
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      toast.error(error.response?.data?.detail || 'Login failed');
      return { success: false, error: error.response?.data?.detail };
    }
  };

  const register = async (userData) => {
    try {
      await authService.register(userData);
      toast.success('Registration successful! Please login.');
      return { success: true };
    } catch (error) {
      console.error('Register error:', error);
      toast.error(error.response?.data?.detail || 'Registration failed');
      return { success: false, error: error.response?.data?.detail };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    setUser(null);
    toast.success('Logged out successfully');
  };

  const refreshProfile = async () => {
    const userData = await authService.getCurrentUser();
    setUser(userData);
    return userData;
  };

  const value = {
    user,
    loading,
    initialized,
    login,
    register,
    logout,
    refreshProfile,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
