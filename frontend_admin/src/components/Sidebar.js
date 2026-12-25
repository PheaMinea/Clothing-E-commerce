import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ArrowRightOnRectangleIcon, BellIcon, ChartBarSquareIcon, ClipboardDocumentListIcon,
  CubeIcon, CreditCardIcon, HomeIcon, RectangleStackIcon, ShoppingBagIcon,
  ShieldCheckIcon, StarIcon, TagIcon, TruckIcon, UsersIcon, ArrowUturnLeftIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { LuSettings } from 'react-icons/lu';

const connectedItems = [
  { path: '/', label: 'Dashboard', icon: HomeIcon, end: true },
  { path: '/products', label: 'Products', icon: CubeIcon },
  { path: '/orders', label: 'Orders', icon: ShoppingBagIcon },
  { path: '/users', label: 'Customers', icon: UsersIcon },
];

const additionalItems = [
  { path: '/categories', label: 'Categories', icon: RectangleStackIcon },
  { path: '/payments', label: 'Payments', icon: CreditCardIcon },
  { path: '/shipments', label: 'Shipments', icon: TruckIcon },
  { path: '/inventory', label: 'Inventory', icon: ChartBarSquareIcon },
  { path: '/coupons', label: 'Coupons', icon: TagIcon },
  { path: '/reviews', label: 'Reviews', icon: StarIcon },
  { path: '/refunds', label: 'Refunds', icon: ArrowUturnLeftIcon },
  { path: '/notifications', label: 'Notifications', icon: BellIcon },
  { path: '/audit', label: 'Audit logs', icon: ClipboardDocumentListIcon },
  { path: '/roles', label: 'Roles', icon: ShieldCheckIcon },
  { path: '/reports', label: 'Reports', icon: ChartBarSquareIcon },
];

const Sidebar = ({ mobileOpen, collapsed, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <>
      {mobileOpen && <button type="button" className="sidebar-backdrop" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`admin-sidebar ${mobileOpen ? 'sidebar-open' : ''}${collapsed ? ' sidebar-mini' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="brand-mark"><img src="/ecommerce-logo.png" alt="" /></div>
          <div className="brand-copy"><strong>E-Commerce</strong><span>Admin Panel</span></div>
          <button className="sidebar-close" type="button" onClick={onClose} aria-label="Close navigation"><XMarkIcon /></button>
        </div>

        <div className="sidebar-navigation">
          <div className="sidebar-section-label">Workspace</div>
          <nav className="sidebar-nav">
            {connectedItems.map(({ path, label, icon: Icon, end }) => (
              <NavLink key={path} to={path} end={end} title={label} onClick={onClose} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
                <Icon /><span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="sidebar-section-label sidebar-section-spaced">More tools</div>
          <nav className="sidebar-nav">
            {additionalItems.map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={path} title={label} onClick={onClose} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
                <Icon /><span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <NavLink to="/settings" title="Settings" onClick={onClose} className={({ isActive }) => `sidebar-link sidebar-settings-link${isActive ? ' active' : ''}`}>
          <LuSettings /><span>Settings</span>
        </NavLink>
        <div className="sidebar-account">
          <div className="account-avatar">{user?.full_name?.charAt(0)?.toUpperCase() || 'A'}</div>
          <div className="account-copy"><strong>{user?.full_name || 'Administrator'}</strong><span>{user?.email || 'Admin account'}</span></div>
          <button type="button" className="account-logout" onClick={handleLogout} aria-label="Sign out" title="Sign out"><ArrowRightOnRectangleIcon /></button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
