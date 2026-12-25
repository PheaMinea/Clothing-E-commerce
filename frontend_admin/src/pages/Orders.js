import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ordersAPI } from '../services/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import {
  ArrowPathIcon,
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  ClipboardDocumentIcon,
  ArrowTopRightOnSquareIcon,
  ShieldCheckIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifyingId, setVerifyingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [statusModal, setStatusModal] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);
  
  const refreshInterval = useRef(null);

  const statuses = ['all', 'pending', 'paid', 'shipped', 'delivered', 'cancelled'];
  const paymentStatuses = ['all', 'pending', 'success', 'failed'];

  const fetchOrders = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await ordersAPI.getAll();
      
      const newOrders = response.data || [];
      setOrders(newOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
      if (showLoading) toast.error('Failed to load orders');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Auto-refresh interval
  useEffect(() => {
    if (autoRefresh) {
      refreshInterval.current = setInterval(() => {
        fetchOrders(false);
      }, 6000);
    }
    return () => {
      if (refreshInterval.current) clearInterval(refreshInterval.current);
    };
  }, [autoRefresh, fetchOrders]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await ordersAPI.updateStatus(orderId, { status: newStatus });
      toast.success(`Order #${orderId} status updated to ${newStatus}`);
      fetchOrders(false);
      return true;
    } catch (error) {
      console.error('Error updating order:', error);
      toast.error('Failed to update order status');
      return false;
    }
  };

  const closeStatusModal = () => {
    if (statusSaving || (statusModal && statusModal.status !== (statusModal.order.status || 'pending') && !window.confirm('Discard your unsaved status change?'))) return;
    setStatusModal(null);
  };

  const handleVerifyPayment = async (transactionId) => {
    try {
      setVerifyingId(transactionId);
      const response = await ordersAPI.verifyPayment(transactionId);
      if (response.data?.verified || response.data?.status === 'success') {
        toast.success(`KHQR Payment verified for ${transactionId}!`);
      } else {
        toast('Payment not confirmed yet on KHQR gateway.', { icon: '⏳' });
      }
      fetchOrders(false);
    } catch (error) {
      console.error('Error verifying payment:', error);
      toast.error('Payment verification request failed');
    } finally {
      setVerifyingId(null);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Transaction ID copied to clipboard!');
  };

  const formatCurrency = (amount) => {
    const num = Number(amount) || 0;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid':
      case 'success':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'pending':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'shipped':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      case 'delivered':
        return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
      case 'cancelled':
      case 'failed':
        return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
      default:
        return 'bg-slate-800 text-slate-400 border border-slate-700';
    }
  };

  const filteredOrders = orders.filter(order => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = 
      (order.transaction_id || '').toLowerCase().includes(term) ||
      (order.customer_name || '').toLowerCase().includes(term) ||
      (order.customer_email || '').toLowerCase().includes(term) ||
      (order.customer_phone || '').toLowerCase().includes(term);

    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    const matchesPayment = paymentStatusFilter === 'all' || order.payment_status === paymentStatusFilter;

    return matchesSearch && matchesStatus && matchesPayment;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="spinner"></div>
        <p className="text-sm text-slate-400 animate-pulse">Syncing orders with MySQL database...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* Header with Live indicator and manual refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Orders & Transactions
            </h2>
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 live-pulse"></span>
              <span>Live Monitor</span>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time orders, KHQR payment verifications, and delivery fulfillments.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
              autoRefresh 
                ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/30' 
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
          >
            Auto-Sync: {autoRefresh ? 'ON (6s)' : 'OFF'}
          </button>
          
          <button
            onClick={() => fetchOrders(true)}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
          >
            <ArrowPathIcon className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-800/80 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <MagnifyingGlassIcon className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search by transaction ID, customer, email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
            />
          </div>

          {/* Payment Status Tabs */}
          <div className="flex items-center space-x-2 overflow-x-auto">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-1">
              Payment:
            </span>
            {paymentStatuses.map((pStatus) => (
              <button
                key={pStatus}
                onClick={() => setPaymentStatusFilter(pStatus)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-all ${
                  paymentStatusFilter === pStatus
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {pStatus}
              </button>
            ))}
          </div>

        </div>

        {/* Order Fulfillment Status Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto pt-2 border-t border-slate-800/60">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-1">
            Status:
          </span>
          {statuses.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-all ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="glass-panel rounded-2xl border border-slate-800/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="px-6 py-4">Order ID & Date</th>
                <th className="px-6 py-4">Customer Details</th>
                <th className="px-6 py-4">Total Amount</th>
                <th className="px-6 py-4">Payment</th>
                <th className="px-6 py-4">Fulfillment</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                    <ShoppingCartIcon className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                    <p className="text-sm font-semibold text-slate-400">No Orders Found</p>
                    <p className="text-xs text-slate-500 mt-0.5">Try clearing filters or search queries.</p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-900/40 transition-colors">
                    
                    {/* Order ID & Date */}
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-1.5 font-mono text-white font-semibold">
                          <span>{order.transaction_id || `ORD-${order.id}`}</span>
                          {order.transaction_id && (
                            <button
                              onClick={() => copyToClipboard(order.transaction_id)}
                              className="text-slate-500 hover:text-slate-300"
                              title="Copy Transaction ID"
                            >
                              <ClipboardDocumentIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 flex items-center space-x-1">
                          <ClockIcon className="w-3 h-3" />
                          <span>{formatDate(order.created_at)}</span>
                        </p>
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="px-6 py-4">
                      <div className="space-y-0.5">
                        <p className="font-bold text-white">{order.customer_name || 'Guest User'}</p>
                        <p className="text-[11px] text-slate-400">{order.customer_email || 'No email'}</p>
                        {order.customer_phone && (
                          <p className="text-[10px] text-slate-500 font-mono">{order.customer_phone}</p>
                        )}
                      </div>
                    </td>

                    {/* Total Amount */}
                    <td className="px-6 py-4">
                      <span className="font-mono text-sm font-extrabold text-white">
                        {formatCurrency(order.total_amount)}
                      </span>
                    </td>

                    {/* Payment Status & Verify KHQR */}
                    <td className="px-6 py-4">
                      <div className="flex flex-col items-start gap-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(order.payment_status)}`}>
                          {order.payment_status || 'pending'}
                        </span>
                        
                        {order.payment_status === 'pending' && order.transaction_id && (
                          <button
                            onClick={() => handleVerifyPayment(order.transaction_id)}
                            disabled={verifyingId === order.transaction_id}
                            className="text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1 disabled:opacity-50"
                          >
                            <ShieldCheckIcon className="w-3.5 h-3.5" />
                            <span>{verifyingId === order.transaction_id ? 'Checking...' : 'Verify KHQR'}</span>
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <button type="button" className="order-status-edit" onClick={() => setStatusModal({ order, status: order.status || 'pending' })} aria-label={`Edit status for order ${order.transaction_id || order.id}`}><span>{order.status || 'pending'}</span><small>Edit</small></button>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/orders/${order.id}`}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white font-semibold text-xs transition-colors"
                      >
                        <span>View</span>
                        <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                      </Link>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {statusModal && <Modal title={`Update order ${statusModal.order.transaction_id || `#${statusModal.order.id}`}`} onClose={() => setStatusModal(null)} dirty={statusModal.status !== (statusModal.order.status || 'pending')} busy={statusSaving}><form className="modal-form" onSubmit={async (event) => { event.preventDefault(); setStatusSaving(true); const success = await handleStatusChange(statusModal.order.id, statusModal.status); setStatusSaving(false); if (success) setStatusModal(null); }}><label className="modal-field">Order status<select value={statusModal.status} onChange={(event) => setStatusModal({ ...statusModal, status: event.target.value })}><option value="pending">Pending</option><option value="paid">Paid</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></label><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={closeStatusModal} disabled={statusSaving}>Cancel</button><button type="submit" className="button-primary" disabled={statusSaving}>{statusSaving ? 'Saving…' : 'Save status'}</button></div></form></Modal>}

    </div>
  );
};

export default Orders;
