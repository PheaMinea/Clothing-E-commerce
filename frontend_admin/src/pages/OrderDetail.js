import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ordersAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  UserIcon,
  CreditCardIcon,
  ClipboardDocumentIcon
} from '@heroicons/react/24/outline';

const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      setLoading(true);
      const response = await ordersAPI.getById(id);
      setOrder(response.data);
    } catch (error) {
      console.error('Error fetching order:', error);
      toast.error('Failed to load order details');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleStatusChange = async (newStatus) => {
    try {
      await ordersAPI.updateStatus(order.id, { status: newStatus });
      toast.success(`Order status updated to ${newStatus}`);
      fetchOrder();
    } catch (error) {
      console.error('Error updating order:', error);
      toast.error('Failed to update order status');
    }
  };

  const handleVerifyPayment = async () => {
    try {
      setVerifying(true);
      const response = await ordersAPI.verifyPayment(order.transaction_id);
      if (response.data?.verified || response.data?.status === 'success') {
        toast.success('Payment verified successfully!');
        fetchOrder();
      } else {
        toast('Payment not completed on gateway.', { icon: '⏳' });
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      toast.error('Failed to verify payment');
    } finally {
      setVerifying(false);
    }
  };

  const formatCurrency = (amount) => {
    const num = Number(amount) || 0;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  const orderSteps = ['pending', 'paid', 'shipped', 'delivered'];
  const currentStepIdx = orderSteps.indexOf(order?.status?.toLowerCase() || 'pending');

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="spinner"></div>
        <p className="text-sm text-slate-400 animate-pulse">Loading order invoice...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="glass-panel rounded-2xl p-12 text-center">
        <p className="text-sm text-slate-400">Order not found.</p>
        <Link to="/orders" className="text-xs text-indigo-400 font-bold mt-2 inline-block">
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-4">
          <Link
            to="/orders"
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors"
            title="Back to Orders"
          >
            <ArrowLeftIcon className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center space-x-3">
              <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                Order #{order.id}
              </h2>
              <span className="font-mono text-xs px-3 py-1 rounded-full bg-slate-900 text-indigo-400 border border-slate-800 flex items-center space-x-1.5">
                <span>{order.transaction_id || `ORD-${order.id}`}</span>
                <button onClick={() => copyToClipboard(order.transaction_id)} title="Copy ID">
                  <ClipboardDocumentIcon className="w-3.5 h-3.5 text-slate-400 hover:text-white" />
                </button>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Placed on {formatDate(order.created_at)}
            </p>
          </div>
        </div>

        {/* Quick Status Select */}
        <div className="flex items-center space-x-3">
          <span className="text-xs text-slate-400 font-semibold uppercase">Update Status:</span>
          <select
            value={order.status || 'pending'}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white font-semibold focus:outline-none focus:border-indigo-500"
          >
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Progress Timeline Stepper */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800/80">
        <div className="grid grid-cols-4 gap-2">
          {orderSteps.map((step, idx) => {
            const isCompleted = currentStepIdx >= idx;
            const isCurrent = currentStepIdx === idx;
            return (
              <div key={step} className="flex flex-col items-center text-center relative">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs mb-2 transition-all ${
                  isCompleted 
                    ? 'bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30 ring-2 ring-indigo-500/20'
                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                }`}>
                  {isCompleted ? <CheckCircleIcon className="w-5 h-5" /> : idx + 1}
                </div>
                <span className={`text-xs font-semibold capitalize ${isCurrent ? 'text-indigo-400' : isCompleted ? 'text-white' : 'text-slate-500'}`}>
                  {step}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2-Column Info Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Purchased Order Items (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel rounded-2xl p-6 border border-slate-800/80">
            <h3 className="text-base font-bold text-white mb-4">Purchased Items</h3>
            
            <div className="divide-y divide-slate-800/60">
              {(order.items || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No item details recorded.</p>
              ) : (
                order.items.map((item, idx) => (
                  <div key={idx} className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-slate-400 font-bold border border-slate-800 flex-shrink-0">
                        #{item.product_id || idx + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{item.product_name || 'Product'}</p>
                        <div className="flex items-center space-x-2 text-xs text-slate-400 mt-1">
                          {item.color && (
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px]">
                              {item.color}
                            </span>
                          )}
                          {item.size && (
                            <span className="px-2 py-0.5 rounded bg-indigo-950/40 text-indigo-300 border border-indigo-500/20 text-[11px] font-mono">
                              {item.size}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold text-white font-mono">
                        {formatCurrency(item.price * item.quantity)}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatCurrency(item.price)} × {item.quantity}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Total Cost Summary */}
            <div className="mt-6 pt-4 border-t border-slate-800/80 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal:</span>
                <span className="font-mono text-white">{formatCurrency(order.total_amount)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Shipping & Handling:</span>
                <span className="text-emerald-400">Free</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-800">
                <span>Total Amount:</span>
                <span className="font-mono text-lg text-emerald-400">{formatCurrency(order.total_amount)}</span>
              </div>
            </div>

          </div>
        </div>

        {/* Customer Info & KHQR Details (1 Col) */}
        <div className="space-y-6">
          
          {/* Customer & Shipping Card */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-800/80">
              <UserIcon className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm font-bold text-white">Customer Information</h3>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-500 block">Name:</span>
                <span className="text-white font-semibold">{order.customer_name || 'Guest User'}</span>
              </div>

              <div>
                <span className="text-slate-500 block">Email:</span>
                <span className="text-slate-300">{order.customer_email || 'Not provided'}</span>
              </div>

              <div>
                <span className="text-slate-500 block">Phone:</span>
                <span className="text-slate-300 font-mono">{order.customer_phone || 'Not provided'}</span>
              </div>

              <div>
                <span className="text-slate-500 block">Shipping Address:</span>
                <span className="text-slate-300 leading-relaxed block mt-0.5 bg-slate-900/60 p-3 rounded-xl border border-slate-800/60">
                  {order.shipping_address || 'No shipping address specified'}
                </span>
              </div>
            </div>
          </div>

          {/* KHQR Payment Gateway Card */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <div className="flex items-center space-x-2">
                <CreditCardIcon className="w-5 h-5 text-purple-400" />
                <h3 className="text-sm font-bold text-white">KHQR Payment Status</h3>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                order.payment_status === 'success' || order.payment_status === 'paid'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}>
                {order.payment_status || 'pending'}
              </span>
            </div>

            <button
              onClick={handleVerifyPayment}
              disabled={verifying}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <ShieldCheckIcon className="w-4 h-4" />
              <span>{verifying ? 'Querying Gateway...' : 'Verify KHQR Payment'}</span>
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};

export default OrderDetail;
