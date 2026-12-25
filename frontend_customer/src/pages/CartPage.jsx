import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';
import { useCart } from '../context/CartContext';
import CartItem from '../components/cart/CartItem';
import CartSummary from '../components/cart/CartSummary';

const CartPage = () => {
  const { cartItems } = useCart();
  const itemCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  if (cartItems.length === 0) {
    return (
      <div className="min-h-[66vh] bg-canvas py-16 md:py-20">
        <div className="container-custom">
          <div className="mx-auto max-w-xl rounded-[2.5rem] border border-black/[0.06] bg-surface px-6 py-14 text-center shadow-soft sm:px-10">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-canvas text-primary-700">
              <ShoppingBagIcon className="h-9 w-9" aria-hidden="true" />
            </span>
            <p className="eyebrow mt-6">Your bag</p>
            <h1 className="mt-3 text-balance font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
              A little room for something lovely.
            </h1>
            <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-gray-600">
              Your bag is empty for now. Explore the collection and find a piece that feels like yours.
            </p>
            <Link to="/products" className="btn-primary mt-7">
              Explore the collection
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas pb-10 pt-9 md:pt-12">
      <div className="container-custom">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-black/[0.07] pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Your selection</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <h1 className="font-display text-5xl font-semibold leading-none tracking-[-0.04em] text-ink sm:text-6xl">
                Shopping bag
              </h1>
              <span className="font-sans text-sm font-semibold text-gray-500">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </div>
          </div>
          <Link to="/products" className="btn-ghost">
            Continue shopping
            <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_370px] xl:gap-10">
          <section
            aria-label="Items in your bag"
            className="rounded-[2rem] border border-black/[0.06] bg-surface p-5 shadow-soft sm:p-7"
          >
            <div className="divide-y divide-black/[0.07]">
              {cartItems.map((item) => (
                <CartItem
                  key={`${item.id}-${item.selectedColor}-${item.selectedSize}`}
                  item={item}
                />
              ))}
            </div>
          </section>

          <aside aria-label="Order summary">
            <CartSummary />
          </aside>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
