import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import { ArrowLeftIcon, TruckIcon } from '@heroicons/react/24/outline';
import { orderService } from '../services/orderService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

const OrderDetailPage = () => {
  const { id } = useParams();
  const { data: order, isLoading, error, refetch } = useQuery(['orderTracking', id], () => orderService.getOrderTracking(id), { retry: 1 });
  if (isLoading) return <div className="flex min-h-[60vh] items-center justify-center"><LoadingSpinner /></div>;
  if (error) return <div className="container-custom py-16"><ErrorMessage message={error.response?.data?.detail || 'We could not load this order.'} onRetry={refetch} /></div>;
  return <div className="min-h-[65vh] bg-canvas py-12"><div className="container-custom max-w-4xl">
    <Link to="/profile" className="btn-ghost"><ArrowLeftIcon className="h-4 w-4" />Back to your account</Link>
    <p className="eyebrow mt-7">Order details</p><h1 className="mt-2 break-all font-display text-4xl font-semibold text-ink">{order.transaction_id || `Order ${order.id}`}</h1>
    <p className="mt-2 text-sm text-gray-500">Placed {order.created_at ? new Date(order.created_at).toLocaleString() : '—'} · Order {order.status} · Payment {order.payment_status || 'pending'}</p>
    <section className="mt-8 rounded-[2rem] border border-black/[0.06] bg-surface p-5 shadow-soft sm:p-7"><h2 className="font-display text-2xl font-semibold text-ink">Items</h2><div className="mt-4 divide-y divide-black/[0.07]">{(order.items || []).map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><strong className="text-sm text-ink">{item.product_name}</strong><p className="mt-1 text-xs text-gray-500">{[item.color, item.size].filter(Boolean).join(' · ') || 'Standard'} · Qty {item.quantity}</p></div><strong className="text-sm text-ink">${(Number(item.price || 0) * Number(item.quantity || 0)).toFixed(2)}</strong></div>)}</div><div className="mt-4 flex justify-between border-t border-black/[0.07] pt-4"><span className="font-semibold text-gray-600">Order total</span><strong className="text-xl text-ink">${Number(order.total_amount || 0).toFixed(2)}</strong></div></section>
    <section className="mt-6 rounded-[2rem] border border-black/[0.06] bg-surface p-5 shadow-soft sm:p-7"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-50 text-primary-700"><TruckIcon className="h-5 w-5" /></span><div><h2 className="font-display text-2xl font-semibold text-ink">Delivery tracking</h2><p className="text-xs text-gray-500">Status information recorded by the store</p></div></div>{order.shipments?.length ? <div className="mt-5 space-y-3">{order.shipments.map((shipment, index) => <article key={`${shipment.tracking_number || shipment.status}-${index}`} className="rounded-2xl bg-canvas p-4"><p className="text-sm font-semibold capitalize text-ink">{shipment.status?.replace(/_/g, ' ')}</p><p className="mt-1 text-xs text-gray-600">{shipment.carrier || 'Carrier pending'}{shipment.tracking_number ? ` · ${shipment.tracking_number}` : ''}</p>{shipment.shipped_at && <p className="mt-1 text-[11px] text-gray-500">Shipped {new Date(shipment.shipped_at).toLocaleString()}</p>}{shipment.delivered_at && <p className="mt-1 text-[11px] text-gray-500">Delivered {new Date(shipment.delivered_at).toLocaleString()}</p>}</article>)}</div> : <p className="mt-5 text-sm text-gray-500">Shipment tracking will appear when the store creates a shipment.</p>}</section>
    <section className="mt-6 rounded-[2rem] border border-black/[0.06] bg-surface p-5 shadow-soft sm:p-7"><h2 className="font-display text-xl font-semibold text-ink">Shipping details</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{order.shipping_address || 'No shipping address was recorded for this order.'}</p></section>
  </div></div>;
};

export default OrderDetailPage;
