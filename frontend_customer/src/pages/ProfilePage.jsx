import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  EnvelopeIcon,
  ShoppingBagIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { orderService } from '../services/orderService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import AddressBook from '../components/account/AddressBook';
import { useWishlist } from '../context/WishlistContext';

const formatDate = (value, options = { year: 'numeric', month: 'short', day: 'numeric' }) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', options);
};

const getStatusClass = (status) => {
  switch (status?.toLowerCase()) {
    case 'delivered':
      return 'bg-sage-100 text-sage-800';
    case 'shipped':
      return 'bg-sky-100 text-sky-800';
    case 'paid':
      return 'bg-primary-100 text-primary-800';
    case 'cancelled':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-amber-100 text-amber-800';
  }
};

const ProfilePage = () => {
  const { user } = useAuth();
  const { items: wishlistItems } = useWishlist();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [addressCount, setAddressCount] = useState(0);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await orderService.getUserOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.detail || 'We could not load your orders right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const firstName = user?.full_name?.split(' ')[0] || 'there';
  const initial = user?.full_name?.charAt(0)?.toUpperCase() || 'A';
  const visibleOrders = statusFilter === 'all' ? orders : orders.filter((order) => String(order.status || 'pending').toLowerCase() === statusFilter);

  return (
    <div className="min-h-screen bg-canvas pb-10 pt-9 md:pt-12">
      <div className="container-custom">
        <div className="mb-8 border-b border-black/[0.07] pb-7">
          <p className="eyebrow">Your space</p>
          <h1 className="mt-2 text-balance font-display text-5xl font-semibold leading-none tracking-[-0.04em] text-ink sm:text-6xl">
            Hello, <span className="font-normal italic text-primary-600">{firstName}.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-gray-600">
            A quiet corner for your details, your orders and the pieces you've chosen to keep.
          </p>
          <Link to="/account/settings" className="btn-secondary mt-4 px-4 py-2 text-xs">Account settings</Link>
        </div>

        <div className="mb-7 grid gap-3 sm:grid-cols-3"><article className="rounded-2xl border border-black/[0.06] bg-surface p-4"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-500">Total orders</p><strong className="mt-2 block font-display text-3xl text-ink">{orders.length}</strong></article><Link to="/wishlist" className="rounded-2xl border border-black/[0.06] bg-surface p-4 transition hover:border-primary-300"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-500">Saved pieces</p><strong className="mt-2 block font-display text-3xl text-ink">{wishlistItems.length}</strong></Link><a href="#addresses" className="rounded-2xl border border-black/[0.06] bg-surface p-4 transition hover:border-primary-300"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-500">Saved addresses</p><strong className="mt-2 block font-display text-3xl text-ink">{addressCount}</strong></a></div>

        <div className="grid items-start gap-8 lg:grid-cols-[340px_minmax(0,1fr)] xl:gap-10">
          {/* Profile summary */}
          <aside className="rounded-[2rem] border border-black/[0.06] bg-surface p-6 shadow-soft">
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary-100 font-display text-3xl font-semibold text-primary-800">
                {initial}
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-display text-2xl font-semibold leading-tight text-ink">
                  {user?.full_name || 'E-Commerce member'}
                </h2>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                  E-Commerce member
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4 border-t border-black/[0.07] pt-5">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas text-gray-600">
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">Name</p>
                  <p className="mt-0.5 break-words text-sm font-medium text-ink">{user?.full_name || '—'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas text-gray-600">
                  <EnvelopeIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">Email</p>
                  <p className="mt-0.5 break-all text-sm font-medium text-ink">{user?.email || '—'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas text-gray-600">
                  <CalendarDaysIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">Member since</p>
                  <p className="mt-0.5 text-sm font-medium text-ink">
                    {formatDate(user?.created_at, { year: 'numeric', month: 'long' })}
                  </p>
                </div>
              </div>
            </div>

            <Link to="/products" className="btn-secondary mt-6 w-full py-2.5 text-xs">
              Continue shopping
              <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link to="/wishlist" className="btn-outline mt-2 w-full py-2.5 text-xs">View your wishlist</Link>
          </aside>

          {/* Orders */}
          <section
            aria-label="Your orders"
            className="rounded-[2rem] border border-black/[0.06] bg-surface p-6 shadow-soft sm:p-7"
          >
            <div className="flex flex-col justify-between gap-3 border-b border-black/[0.07] pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">Order history</p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-ink">Your orders</h2>
              </div>
              {!loading && !error && orders.length > 0 && (
                <div className="flex items-center gap-2"><span className="w-fit rounded-full bg-canvas px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-gray-600">{orders.length} {orders.length === 1 ? 'order' : 'orders'}</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter order status" className="rounded-full border border-black/10 bg-surface px-3 py-2 text-[10px] font-semibold"><option value="all">All statuses</option>{['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => <option value={status} key={status}>{status}</option>)}</select></div>
              )}
            </div>

            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : error ? (
              <div className="mt-5">
                <ErrorMessage message={error} onRetry={fetchOrders} />
              </div>
            ) : visibleOrders.length === 0 ? (
              <div className="px-4 py-14 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-canvas text-gray-500">
                  <ShoppingBagIcon className="h-7 w-7" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-semibold text-ink">{orders.length ? 'No orders match this status.' : 'Nothing here just yet.'}</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                  {orders.length ? 'Choose a different status to see more of your orders.' : "When you place your first order, you'll be able to find it here."}
                </p>
                <Link to="/products" className="btn-primary mt-6 px-5 py-2.5 text-xs">
                  Explore the collection
                  <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="mt-5 space-y-3.5">
                {visibleOrders.map((order) => {
                  const itemCount = order.items?.reduce((count, item) => count + item.quantity, 0) || 0;
                  const total = Number(order.total_amount || 0);
                  return (
                    <article
                      key={order.id}
                      className="rounded-[1.5rem] border border-gray-200 bg-section p-4 transition-colors hover:border-gray-300 sm:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-sans text-xs font-bold tracking-wide text-ink">
                            #{order.transaction_id || `ORD-${order.id}`}
                          </p>
                          <p className="mt-1 text-[11px] text-gray-500">{formatDate(order.created_at)}</p>
                        </div>
                        <span className={`badge ${getStatusClass(order.status)}`}>
                          {order.status || 'pending'}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-black/[0.06] pt-4">
                        <p className="text-[11px] text-gray-500">
                          {itemCount} {itemCount === 1 ? 'piece' : 'pieces'}
                          {order.payment_status ? ` · Payment ${order.payment_status}` : ''}
                        </p>
                        <p className="font-sans text-lg font-bold tracking-tight text-ink">
                          ${total.toFixed(2)}
                        </p>
                      </div>
                      <Link to={`/profile/orders/${order.id}`} className="btn-ghost mt-3 text-xs">View details & tracking <ArrowRightIcon className="h-3.5 w-3.5" /></Link>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
        <AddressBook onCount={setAddressCount} />
      </div>
    </div>
  );
};

export default ProfilePage;
