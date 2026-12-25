import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BellIcon, ChevronDownIcon, MagnifyingGlassIcon, Bars3Icon, QuestionMarkCircleIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { notificationsAPI } from '../services/api';

const routeNames = {
  '/': 'Dashboard', '/products': 'Products', '/orders': 'Orders', '/users': 'Customers', '/reports': 'Reports', '/settings': 'Settings',
};

const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    notificationsAPI.list({ unread_only: true, limit: 5 })
      .then((response) => setNotifications(response.data || []))
      .catch(() => setNotifications([]));
  }, []);
  const currentName = useMemo(() => {
    if (location.pathname.startsWith('/products/')) return 'Edit product';
    if (location.pathname.startsWith('/orders/')) return 'Order details';
    return routeNames[location.pathname] || 'Admin';
  }, [location.pathname]);

  const submitSearch = (event) => {
    event.preventDefault();
    const value = search.trim();
    if (value) navigate(`/products?search=${encodeURIComponent(value)}`);
  };

  return (
    <header className="admin-topbar">
      <div className="topbar-left">
        <button type="button" className="mobile-menu-button" onClick={onMenuClick} aria-label="Open navigation"><Bars3Icon /></button>
        <div className="breadcrumb"><span>Store</span><b>/</b><strong>{currentName}</strong></div>
      </div>

      <form className="topbar-search" role="search" onSubmit={submitSearch}>
        <MagnifyingGlassIcon />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products…" aria-label="Search products" />
        <kbd>Enter</kbd>
      </form>

      <div className="topbar-right">
        <div className="notification-wrap">
          <button type="button" className="topbar-icon-button" title="Help" aria-label="Dashboard help" onClick={() => { setHelpOpen((open) => !open); setNotificationOpen(false); setProfileOpen(false); }}><QuestionMarkCircleIcon /></button>
          {helpOpen && <div className="notification-dropdown help-dropdown"><div className="notification-heading"><strong>Dashboard help</strong></div><div className="help-copy">Dashboard figures come from the connected store API. Use Refresh to load the latest data. If a request fails, check that the backend is running and your admin session is valid.</div></div>}
        </div>
        <div className="notification-wrap">
          <button type="button" className="topbar-icon-button notification-button" title="Notifications" aria-label="Notifications" onClick={() => { setNotificationOpen((open) => !open); setProfileOpen(false); }}>
            <BellIcon />{notifications.length > 0 && <span className="notification-dot" />}
          </button>
          {notificationOpen && <div className="notification-dropdown"><div className="notification-heading"><strong>Notifications</strong><small>{notifications.length} unread</small></div>{notifications.length ? notifications.map((item) => <div className="notification-item" key={item.id}><strong>{item.title}</strong><span>{item.body || item.notification_type}</span><small>{new Date(item.created_at).toLocaleString()}</small></div>) : <div className="notification-empty">No unread notifications.</div>}</div>}
        </div>
        <div className="topbar-divider" />
        <div className="profile-menu-wrap">
          <button type="button" className="profile-trigger" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen}>
            <span className="profile-avatar">{user?.full_name?.charAt(0)?.toUpperCase() || 'A'}</span>
            <span className="profile-name"><strong>{user?.full_name || 'Administrator'}</strong><small>Administrator</small></span>
            <ChevronDownIcon className="profile-chevron" />
          </button>
          {profileOpen && <div className="profile-dropdown"><strong>{user?.full_name || 'Administrator'}</strong><span>{user?.email}</span><button type="button" onClick={() => { setProfileOpen(false); logout(); navigate('/login'); }}>Sign out</button></div>}
        </div>
      </div>
    </header>
  );
};

export default Header;
