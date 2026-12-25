import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { Toaster } from 'react-hot-toast';

const queryClient = new QueryClient();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <App />
              <Toaster
              position="top-right"
              toastOptions={{
                duration: 3200,
                style: {
                  background: '#1B1815',
                  color: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '12px 16px',
                  fontSize: '13px',
                  fontWeight: 500,
                  boxShadow: '0 22px 55px -24px rgba(27,24,21,0.55)',
                },
                success: {
                  iconTheme: { primary: '#AEC19C', secondary: '#1B1815' },
                },
                error: {
                  iconTheme: { primary: '#F17D5A', secondary: '#1B1815' },
                },
              }}
              />
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
