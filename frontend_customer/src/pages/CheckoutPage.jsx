import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  ArrowRightIcon,
  ChevronRightIcon,
  ExclamationCircleIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { orderService } from '../services/orderService';
import { resolveMediaUrl } from '../services/api';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { cartItems, getCartTotal, clearCart } = useCart();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [redirectAttempted, setRedirectAttempted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm({
    defaultValues: {
      customer_name: '',
      customer_email: '',
      customer_phone: '',
      shipping_address: '',
    },
  });

  // Check authentication and redirect if needed
  useEffect(() => {
    if (!authLoading) {
      setIsCheckingAuth(false);

      if (!user && !redirectAttempted && window.location.pathname !== '/login') {
        setRedirectAttempted(true);
        sessionStorage.setItem('redirectAfterLogin', '/checkout');
        toast.error('Please sign in to continue with checkout');
        navigate('/login');
      }
    }
  }, [user, authLoading, navigate, redirectAttempted]);

  // Pre-fill user data if logged in
  useEffect(() => {
    if (user) {
      setValue('customer_name', user.full_name || '');
      setValue('customer_email', user.email || '');
    }
  }, [user, setValue]);

  // Send empty bags back to the cart
  useEffect(() => {
    if (!authLoading && user && cartItems.length === 0) {
      navigate('/cart');
    }
  }, [cartItems, navigate, authLoading, user]);

  const subtotal = getCartTotal();
  const total = subtotal;
  const itemCount = cartItems.reduce((count, item) => count + item.quantity, 0);
  const onSubmit = async (data) => {
    setIsProcessing(true);

    try {
      const orderData = {
        customer_name: data.customer_name,
        customer_email: data.customer_email,
        customer_phone: data.customer_phone,
        shipping_address: data.shipping_address,
        items: cartItems.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
          color: item.selectedColor,
          size: item.selectedSize,
        })),
      };

      const order = await orderService.createOrder(orderData);

      const paymentData = {
        transaction_id: order.transaction_id,
        amount: order.total_amount,
        success_url: `${window.location.origin}/order-success/${order.transaction_id}`,
        remark: `Order #${order.transaction_id}`,
      };

      const payment = await orderService.createPaymentCheckout(paymentData);

      clearCart();

      window.location.href = payment.payment_url;
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error('Your session has expired. Please sign in again.');
        navigate('/login');
      } else {
        toast.error(error.message || 'We could not place your order. Please try again.');
      }
      setIsProcessing(false);
    }
  };

  if (authLoading || isCheckingAuth) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-canvas">
        <div className="text-center">
          <span className="mx-auto block h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-primary-600" />
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
            Preparing checkout
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[66vh] bg-canvas py-16">
        <div className="container-custom">
          <div className="mx-auto max-w-lg rounded-[2.5rem] border border-black/[0.06] bg-surface px-7 py-12 text-center shadow-soft">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-700">
              <LockClosedIcon className="h-7 w-7" aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-display text-4xl font-semibold text-ink">Sign in to continue</h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-gray-600">
              Your bag will be saved. Sign in to tell us where to send your pieces and complete checkout.
            </p>
            <div className="mt-7 space-y-3">
              <button
                type="button"
                onClick={() => {
                  sessionStorage.setItem('redirectAfterLogin', '/checkout');
                  navigate('/login');
                }}
                className="btn-primary w-full"
              >
                Sign in
                <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => navigate('/cart')} className="btn-secondary w-full">
                Return to bag
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const fieldError = (message) =>
    message ? (
      <p className="field-error" role="alert">
        <ExclamationCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {message}
      </p>
    ) : null;

  return (
    <div className="min-h-screen bg-canvas pb-10 pt-9 md:pt-12">
      <div className="container-custom">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 border-b border-black/[0.07] pb-7 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Secure checkout</p>
            <h1 className="mt-2 font-display text-5xl font-semibold leading-none tracking-[-0.04em] text-ink sm:text-6xl">
              The final step.
            </h1>
            <p className="mt-3 text-sm leading-7 text-gray-600">
              A few details and your pieces will be on their way.
            </p>
          </div>

          <ol className="hidden items-center gap-2 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] md:flex">
            <li className="text-gray-500">Bag</li>
            <ChevronRightIcon className="h-3.5 w-3.5 text-gray-300" aria-hidden="true" />
            <li className="rounded-full bg-ink px-3 py-1.5 text-[#FFFFFF]">Details</li>
            <ChevronRightIcon className="h-3.5 w-3.5 text-gray-300" aria-hidden="true" />
            <li className="text-gray-400">Payment</li>
          </ol>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_370px] xl:gap-10">
          {/* Shipping details */}
          <section className="rounded-[2rem] border border-black/[0.06] bg-surface p-6 shadow-soft sm:p-8">
            <div className="flex items-start gap-4 border-b border-black/[0.07] pb-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-sans text-[11px] font-bold text-[#FFFFFF]">
                01
              </span>
              <div>
                <h2 className="font-display text-3xl font-semibold leading-none text-ink">Shipping details</h2>
                <p className="mt-2 text-xs leading-relaxed text-gray-500">
                  We'll use these details only to deliver your order.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-x-5 gap-y-5 sm:grid-cols-2">
              <div>
                <label htmlFor="customer_name" className="label-text">Full name</label>
                <input
                  id="customer_name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your full name"
                  className="input-field"
                  aria-invalid={!!errors.customer_name}
                  {...register('customer_name', { required: 'Please enter your full name' })}
                />
                {fieldError(errors.customer_name?.message)}
              </div>

              <div>
                <label htmlFor="customer_email" className="label-text">Email address</label>
                <input
                  id="customer_email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="input-field"
                  aria-invalid={!!errors.customer_email}
                  {...register('customer_email', {
                    required: 'Please enter your email address',
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: 'That email address doesn’t look quite right',
                    },
                  })}
                />
                {fieldError(errors.customer_email?.message)}
              </div>

              <div>
                <label htmlFor="customer_phone" className="label-text">Phone number</label>
                <input
                  id="customer_phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g. 012 345 678"
                  className="input-field"
                  aria-invalid={!!errors.customer_phone}
                  {...register('customer_phone', {
                    required: 'Please enter a phone number',
                    pattern: {
                      value: /^[0-9]{9,10}$/,
                      message: 'Enter 9–10 digits, without spaces',
                    },
                  })}
                />
                {fieldError(errors.customer_phone?.message)}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shipping_address" className="label-text">Shipping address</label>
                <textarea
                  id="shipping_address"
                  rows="4"
                  autoComplete="street-address"
                  placeholder="House or apartment number, street, city, province…"
                  className="input-field resize-none"
                  aria-invalid={!!errors.shipping_address}
                  {...register('shipping_address', { required: 'Please enter your shipping address' })}
                />
                {fieldError(errors.shipping_address?.message)}
              </div>
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-2xl bg-canvas/65 px-4 py-3 text-[11px] leading-relaxed text-gray-500">
              <LockClosedIcon className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" aria-hidden="true" />
              Your information is encrypted and never shared with anyone outside our delivery team.
            </div>
          </section>

          {/* Order summary */}
          <aside className="space-y-4 lg:sticky lg:top-[100px]">
            <div className="rounded-[2.25rem] bg-ink p-6 text-[#FFFFFF] shadow-card sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFFFFF]/45">
                    {itemCount} {itemCount === 1 ? 'piece' : 'pieces'}
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-semibold leading-none">Your order</h2>
                </div>
                <span className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-semibold text-[#FFFFFF]/65">
                  Ready
                </span>
              </div>

              <div className="no-scrollbar mt-5 max-h-[280px] space-y-4 overflow-y-auto pr-1">
                {cartItems.map((item) => {
                  const price = Number(item.final_price || item.price || 0);
                  return (
                    <div key={`${item.id}-${item.selectedColor}-${item.selectedSize}`} className="flex items-center gap-3">
                      <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-white/10">
                        <img
                          src={resolveMediaUrl(item.image_url || item.image)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#FFFFFF]">{item.name}</p>
                        <p className="mt-1 truncate text-[10px] text-[#FFFFFF]/45">
                          {[item.selectedColor, item.selectedSize].filter(Boolean).join(' · ')}
                          {item.selectedColor || item.selectedSize ? ' · ' : ''}Qty {item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold">${(price * item.quantity).toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 space-y-3 border-t border-white/10 pt-5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#FFFFFF]/60">Subtotal</span>
                  <span className="font-semibold">${subtotal.toFixed(2)}</span>
                </div>
                <div className="border-t border-white/10 pt-4">
                  <div className="flex items-end justify-between gap-4">
                    <span className="text-base font-semibold">Total</span>
                    <span className="font-sans text-3xl font-bold tracking-tight text-[#FFFFFF]">
                      ${total.toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-right text-[10px] text-[#FFFFFF]/45">Product total; delivery fee calculation is not available yet.</p>
                </div>
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                className="btn-light mt-5 w-full py-4 text-sm"
              >
                {isProcessing ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink" />
                    Placing your order…
                  </>
                ) : (
                  <>
                    Place order & pay
                    <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-[#FFFFFF]/45">
                <LockClosedIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Encrypted checkout · KHQR secured
              </p>
            </div>

            <p className="px-2 text-center text-[11px] leading-relaxed text-gray-500">
              By placing your order you agree to E-Commerce's terms of service and privacy policy.
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
};

export default CheckoutPage;
