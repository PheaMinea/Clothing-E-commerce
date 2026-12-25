import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRightIcon,
  CheckBadgeIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';
import { useCart } from '../../context/CartContext';

const CartSummary = () => {
  const { cartItems, getCartTotal } = useCart();
  const navigate = useNavigate();

  const subtotal = getCartTotal();
  const total = subtotal;
  const itemCount = cartItems.reduce((count, item) => count + item.quantity, 0);

  return (
    <div className="sticky top-[100px] overflow-hidden rounded-[2.25rem] bg-ink p-6 text-[#FFFFFF] shadow-card sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFFFFF]/45">
            Almost yours
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold leading-none">Order summary</h2>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.07] text-primary-300">
          <CheckBadgeIcon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      <div className="mt-7 space-y-4 text-sm">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#FFFFFF]/60">
            Subtotal · {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </span>
          <span className="font-semibold">${subtotal.toFixed(2)}</span>
        </div>
        <div className="border-t border-white/10 pt-4">
          <div className="flex items-end justify-between gap-4">
            <span className="text-base font-semibold">Total</span>
            <span className="font-sans text-3xl font-bold tracking-tight text-[#FFFFFF]">
              ${total.toFixed(2)}
            </span>
          </div>
          <p className="mt-1.5 text-right text-[10px] text-[#FFFFFF]/40">Product subtotal</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate('/checkout')}
        disabled={cartItems.length === 0}
        className="btn-light mt-6 w-full py-4 text-sm"
      >
        Proceed to checkout
        <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => navigate('/products')}
        className="mt-4 w-full text-center text-xs font-semibold text-[#FFFFFF]/60 underline-offset-4 transition-colors hover:text-[#FFFFFF] hover:underline"
      >
        Continue shopping
      </button>

      <div className="mt-7 border-t border-white/10 pt-5">
        <p className="text-center text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFFFFF]/35">
          Secure payment
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {['KHQR', 'Visa', 'Mastercard', 'ABA'].map((method) => (
            <span
              key={method}
              className="rounded-lg border border-white/10 px-2.5 py-1 text-[10px] font-semibold text-[#FFFFFF]/65"
            >
              {method}
            </span>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-[#FFFFFF]/40">
          <LockClosedIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Encrypted, secure checkout</span>
        </div>
      </div>
    </div>
  );
};

export default CartSummary;
