import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import {
  ShoppingBagIcon,
  HeartIcon,
  MagnifyingGlassIcon,
  Bars3Icon,
  XMarkIcon,
  ArrowRightOnRectangleIcon,
  UserCircleIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';
import { useWishlist } from '../../context/WishlistContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartItems } = useCart();
  const { items: savedItems } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const cartItemsCount = cartItems?.reduce((total, item) => total + item.quantity, 0) || 0;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    setIsMenuOpen(false);
    navigate('/');
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Shop all', path: '/products', category: 'all' },
    { name: 'Women', path: '/products?category=women', category: 'women' },
    { name: 'Men', path: '/products?category=men', category: 'men' },
    { name: 'Bags', path: '/products?category=bags', category: 'bags' },
    { name: 'Shoes', path: '/products?category=shoes', category: 'shoes' },
    { name: 'Watches', path: '/products?category=watches', category: 'watches' },
    { name: 'Accessories', path: '/products?category=accessories', category: 'accessories' },
  ];

  const activeCategory = new URLSearchParams(location.search).get('category')?.toLowerCase() || 'all';

  const isActive = (link) => {
    if (link.path === '/') return location.pathname === '/';
    if (!location.pathname.startsWith('/products')) return false;
    return (link.category || 'all') === activeCategory;
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl transition-all duration-300 ${
        scrolled
          ? 'border-gray-200 bg-white/95 shadow-[0_12px_40px_-24px_rgba(23,23,23,0.18)]'
          : 'border-gray-200 bg-white/95'
      }`}
    >
      <div className="flex h-[30px] items-center justify-center bg-ink px-4 text-[9px] font-semibold uppercase tracking-[0.19em] text-[#FFFFFF] sm:text-[10px]">The new collection is here <span className="mx-2 text-primary-300">·</span> Discover considered pieces for the season</div>
      <div className="container-custom flex h-[76px] items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="group flex shrink-0 items-center" aria-label="E-Commerce home">
          <img src="/ecommerce-logo.png" alt="E-Commerce" className="h-[62px] w-[62px] object-contain transition-transform duration-300 group-hover:scale-105" />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-0.5 rounded-full border border-black/[0.06] bg-surface/65 p-1 xl:flex" aria-label="Primary navigation">
          {navLinks.map((link) => {
            const active = isActive(link);
            return (
              <Link
                key={link.name}
                to={link.path}
                className={`nav-link relative isolate rounded-full px-2 py-2 text-sm font-medium transition-colors duration-200 xl:px-2.5 ${
                  active ? 'text-[#FFFFFF]' : 'text-gray-600 hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavPill"
                    className="absolute inset-0 -z-10 rounded-full bg-ink"
                    transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                  />
                )}
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <form className="hidden items-center rounded-full border border-black/[0.07] bg-surface px-3 lg:flex" onSubmit={(event) => { event.preventDefault(); navigate(`/products${searchTerm.trim() ? `?search=${encodeURIComponent(searchTerm.trim())}` : ''}`); }}>
            <MagnifyingGlassIcon className="h-4 w-4 text-gray-500" />
            <input aria-label="Search products" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search pieces" className="w-24 border-0 bg-transparent px-2 py-2 text-[11px] outline-none placeholder:text-gray-400 xl:w-32" />
          </form>
          <Link to="/wishlist" className="relative flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/[0.05]" aria-label={`Wishlist, ${savedItems.length} saved ${savedItems.length === 1 ? 'piece' : 'pieces'}`}>
            <HeartIcon className="h-5 w-5" />
            {savedItems.length > 0 && <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-600 px-1 text-[9px] font-bold text-white">{savedItems.length > 9 ? '9+' : savedItems.length}</span>}
          </Link>
          <Link
            to="/cart"
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/[0.05]"
            aria-label={`Shopping bag, ${cartItemsCount} ${cartItemsCount === 1 ? 'item' : 'items'}`}
          >
            <ShoppingBagIcon className="h-[22px] w-[22px]" />
            <AnimatePresence>
              {cartItemsCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary-600 px-1 text-[10px] font-bold text-white ring-2 ring-white"
                >
                  {cartItemsCount > 99 ? '99+' : cartItemsCount}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          {user ? (
            <div className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-full border border-black/[0.07] bg-surface/70 py-1.5 pl-2 pr-3 transition-colors hover:bg-white"
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-800">
                  {user.full_name?.charAt(0) || 'U'}
                </span>
                <span className="max-w-[95px] truncate text-xs font-semibold text-ink">
                  {user.full_name?.split(' ')[0] || 'Account'}
                </span>
                <ChevronDownIcon className={`h-3.5 w-3.5 text-gray-500 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-3 w-64 overflow-hidden rounded-3xl border border-black/[0.06] bg-surface p-2 shadow-card"
                    role="menu"
                  >
                    <div className="border-b border-black/[0.06] px-3.5 py-3">
                      <p className="truncate text-sm font-semibold text-ink">{user.full_name}</p>
                      <p className="mt-0.5 truncate text-xs text-gray-500">{user.email}</p>
                    </div>
                    <div className="p-1.5">
                      <Link
                        to="/profile"
                        className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-canvas hover:text-ink"
                        role="menuitem"
                      >
                        <UserCircleIcon className="h-5 w-5" />
                        My profile
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
                        role="menuitem"
                      >
                        <ArrowRightOnRectangleIcon className="h-5 w-5" />
                        Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="hidden items-center gap-1 lg:flex lg:gap-2">
              <Link
                to="/login"
                className="rounded-full px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-black/[0.05] md:px-4"
              >
                Sign in
              </Link>
              <Link to="/register" className="btn-primary hidden px-5 py-2.5 text-xs md:inline-flex">
                Join E-Commerce
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/[0.05] xl:hidden"
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-gray-200 bg-white shadow-card xl:hidden"
          >
            <div className="container-custom space-y-1 py-4">
              <form className="mb-3 flex items-center rounded-full border border-black/[0.08] bg-white px-4" onSubmit={(event) => { event.preventDefault(); setIsMenuOpen(false); navigate(`/products${searchTerm.trim() ? `?search=${encodeURIComponent(searchTerm.trim())}` : ''}`); }}>
                <MagnifyingGlassIcon className="h-4 w-4 shrink-0 text-gray-500" />
                <input aria-label="Search products" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search pieces" className="w-full border-0 bg-transparent px-3 py-3 text-sm outline-none" />
              </form>
              {navLinks.map((link) => {
                const active = isActive(link);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`nav-link block rounded-2xl px-4 py-3 font-sans text-sm font-medium transition-colors ${
                      active ? 'bg-ink text-[#FFFFFF]' : 'text-ink hover:bg-black/[0.04]'
                    }`}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {link.name}
                  </Link>
                );
              })}

              <div className="mt-3 border-t border-black/[0.07] px-1 pt-4">
                {user ? (
                  <>
                    <Link to="/wishlist" className="block rounded-2xl px-4 py-3 text-sm font-semibold text-ink hover:bg-black/[0.04]">Wishlist</Link>
                    <div className="mb-3 flex items-center gap-3 px-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-800">
                        {user.full_name?.charAt(0) || 'U'}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{user.full_name}</p>
                        <p className="truncate text-xs text-gray-500">{user.email}</p>
                      </div>
                    </div>
                    <Link to="/profile" className="block rounded-2xl px-4 py-3 text-sm font-semibold text-ink hover:bg-black/[0.04]">
                      My profile
                    </Link>
                    <Link to="/account/settings" className="block rounded-2xl px-4 py-3 text-sm font-semibold text-ink hover:bg-black/[0.04]">Account settings</Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full rounded-2xl px-4 py-3 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link to="/wishlist" className="btn-secondary px-4 py-2.5 text-sm" onClick={() => setIsMenuOpen(false)}>Wishlist</Link>
                    <Link to="/login" className="btn-secondary px-4 py-2.5 text-sm" onClick={() => setIsMenuOpen(false)}>
                      Sign in
                    </Link>
                    <Link to="/register" className="btn-primary px-4 py-2.5 text-sm" onClick={() => setIsMenuOpen(false)}>
                      Join E-Commerce
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
