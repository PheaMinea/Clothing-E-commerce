import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, HeartIcon } from '@heroicons/react/24/outline';
import ProductCard from '../components/common/ProductCard';
import { useWishlist } from '../context/WishlistContext';

const WishlistPage = () => {
  const { items } = useWishlist();
  return <div className="min-h-[65vh] bg-canvas py-12 md:py-16"><div className="container-custom">
    <p className="eyebrow">Your personal edit</p>
    <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight text-ink sm:text-6xl">Saved pieces.</h1>
    <p className="mt-3 text-sm text-gray-600">A thoughtful shortlist of pieces you love.</p>
    {items.length ? <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{items.map((product) => <ProductCard key={product.id || product.product_id} product={{ ...product, id: product.id || product.product_id }} />)}</div> : <div className="mx-auto mt-12 max-w-xl rounded-[2rem] border border-black/[0.06] bg-surface px-6 py-14 text-center shadow-soft"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-canvas text-primary-700"><HeartIcon className="h-7 w-7" /></span><h2 className="mt-5 font-display text-3xl font-semibold text-ink">Nothing saved yet.</h2><p className="mt-2 text-sm text-gray-500">Tap the heart on any piece to keep it close.</p><Link to="/products" className="btn-primary mt-6">Explore the collection <ArrowRightIcon className="h-4 w-4" /></Link></div>}
  </div></div>;
};

export default WishlistPage;
