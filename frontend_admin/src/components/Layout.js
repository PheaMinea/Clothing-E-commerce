import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { Toaster } from 'react-hot-toast';
import { settingsAPI } from '../services/api';
import { useEffect } from 'react';

const Layout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState('light');
  const toggleNavigation = () => {
    if (window.matchMedia('(max-width: 820px)').matches) setMobileOpen((open) => !open);
    else setCollapsed((value) => !value);
  };
  useEffect(() => {
    settingsAPI.get().then((response) => setTheme(response.data?.settings?.theme === 'dark' ? 'dark' : 'light')).catch(() => {});
    const handleThemeChange = (event) => setTheme(event.detail === 'dark' ? 'dark' : 'light');
    window.addEventListener('admin-theme-change', handleThemeChange);
    return () => window.removeEventListener('admin-theme-change', handleThemeChange);
  }, []);
  return (
    <div className={`admin-shell${collapsed ? ' sidebar-collapsed' : ''}${theme === 'dark' ? ' theme-dark' : ''}`}>
      <Toaster position="top-right" toastOptions={{ duration: 3200, style: { borderRadius: '12px', fontSize: '13px' } }} />
      <Sidebar mobileOpen={mobileOpen} collapsed={collapsed} onClose={() => setMobileOpen(false)} />
      <div className="admin-main">
        <Header onMenuClick={toggleNavigation} />
        <main className="admin-content"><div className="admin-content-inner fade-in">{children}</div></main>
      </div>
    </div>
  );
};

export default Layout;
