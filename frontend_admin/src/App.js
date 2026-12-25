import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './context/AuthContext';

// Layout
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import LoadingSpinner from './components/LoadingSpinner';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Users from './pages/Users';
import AdminDataPage from './pages/AdminDataPage';
import ProductAssetsPage from './pages/ProductAssetsPage';
import SettingsPage from './pages/SettingsPage';

const resourceRoutes = [
  ['categories', 'Categories'], ['payments', 'Payments'], ['inventory', 'Inventory'],
  ['shipments', 'Shipments'], ['coupons', 'Coupons'], ['reviews', 'Reviews'],
  ['refunds', 'Refunds'], ['notifications', 'Notifications'], ['audit', 'Audit logs'],
  ['roles', 'Roles'],
];

function App() {
  const { loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
          },
        }}
      />
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route path="/" element={
          <PrivateRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </PrivateRoute>
        } />
        
        <Route path="/products" element={
          <PrivateRoute>
            <Layout>
              <Products />
            </Layout>
          </PrivateRoute>
        } />

        <Route path="/products/new" element={<PrivateRoute><Layout><Products /></Layout></PrivateRoute>} />
        
        <Route path="/products/:id" element={
          <PrivateRoute>
            <Layout>
              <Products />
            </Layout>
          </PrivateRoute>
        } />

        <Route path="/products/:id/assets" element={
          <PrivateRoute><Layout><ProductAssetsPage /></Layout></PrivateRoute>
        } />
        
        <Route path="/orders" element={
          <PrivateRoute>
            <Layout>
              <Orders />
            </Layout>
          </PrivateRoute>
        } />
        
        <Route path="/orders/:id" element={
          <PrivateRoute>
            <Layout>
              <OrderDetail />
            </Layout>
          </PrivateRoute>
        } />
        
        <Route path="/users" element={
          <PrivateRoute>
            <Layout>
              <Users />
            </Layout>
          </PrivateRoute>
        } />

        {resourceRoutes.map(([path]) => (
          <Route key={path} path={`/${path}`} element={
            <PrivateRoute><Layout><AdminDataPage resource={path} /></Layout></PrivateRoute>
          } />
        ))}

        <Route path="/reports" element={<PrivateRoute><Layout><Dashboard reportMode /></Layout></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><Layout><SettingsPage /></Layout></PrivateRoute>} />
        
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

export default App;
