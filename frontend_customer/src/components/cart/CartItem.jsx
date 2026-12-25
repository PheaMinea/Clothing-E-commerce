import React from 'react';
import { Link } from 'react-router-dom';
import { TrashIcon, MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import { useCart } from '../../context/CartContext';
import { resolveMediaUrl } from '../../services/api';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1576566588028-4147f3842f27?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80';

const CartItem = ({ item }) => {
  const { updateQuantity, removeFromCart } = useCart();

  const handleIncrement = () => {
    updateQuantity(item.id, item.selectedColor, item.selectedSize, item.quantity + 1);
  };

  const handleDecrement = () => {
    if (item.quantity > 1) {
      updateQuantity(item.id, item.selectedColor, item.selectedSize, item.quantity - 1);
    }
  };

  const handleRemove = () => {
    removeFromCart(item.id, item.selectedColor, item.selectedSize);
  };

  const itemPrice = Number(item.final_price || item.price || 0);
  const itemTotal = itemPrice * item.quantity;
  const stockLimit = item.stock_limit || item.stock_quantity;
  const atStockLimit = stockLimit !== undefined && item.quantity >= stockLimit;

  return (
    <div className="flex gap-4 py-6 first:pt-0 last:pb-0 sm:gap-5">
      <Link
        to={`/products/${item.id}`}
        className="relative block aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-2xl bg-sand sm:w-28"
        aria-label={`View ${item.name}`}
      >
        <img
          src={resolveMediaUrl(item.image_url || item.image) || FALLBACK_IMAGE}
          alt={item.name}
          className="h-full w-full object-cover transition duration-500 hover:scale-105"
          onError={(event) => {
            if (event.currentTarget.src !== FALLBACK_IMAGE) {
              event.currentTarget.src = FALLBACK_IMAGE;
            }
          }}
        />
      </Link>

      <div className="flex min-w-0 flex-grow flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/products/${item.id}`}>
              <h3 className="font-sans text-sm font-medium leading-tight text-ink transition-colors hover:text-primary-700 sm:text-base">
                {item.name}
              </h3>
            </Link>

            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-gray-500">
              {item.selectedColor && (
                <span className="rounded-full bg-canvas px-2.5 py-1">Color · {item.selectedColor}</span>
              )}
              {item.selectedSize && (
                <span className="rounded-full bg-canvas px-2.5 py-1">Size · {item.selectedSize}</span>
              )}
            </div>

          </div>

          <button
            type="button"
            onClick={handleRemove}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-red-50 hover:text-red-700"
            title="Remove from bag"
            aria-label={`Remove ${item.name} from bag`}
          >
            <TrashIcon className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
          <div className="inline-flex items-center rounded-full border border-black/10 bg-canvas/65 p-1">
            <button
              type="button"
              onClick={handleDecrement}
              disabled={item.quantity <= 1}
              className="flex h-8 w-8 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-white hover:text-ink disabled:opacity-30"
              aria-label={`Decrease quantity of ${item.name}`}
            >
              <MinusIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="w-7 text-center text-xs font-bold text-ink" aria-live="polite">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={handleIncrement}
              disabled={atStockLimit}
              className="flex h-8 w-8 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-white hover:text-ink disabled:opacity-30"
              aria-label={`Increase quantity of ${item.name}`}
            >
              <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="text-right">
            <p className="text-base font-bold tracking-tight text-ink">${itemTotal.toFixed(2)}</p>
            <p className="mt-0.5 text-[11px] text-gray-500">${itemPrice.toFixed(2)} each</p>
          </div>
        </div>

        {atStockLimit && (
          <p className="mt-2 text-[11px] font-medium text-amber-700">
            Maximum available quantity reached
          </p>
        )}
      </div>
    </div>
  );
};

export default CartItem;
