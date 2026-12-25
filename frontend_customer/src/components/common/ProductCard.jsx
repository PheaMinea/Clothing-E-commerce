import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { EyeIcon, HeartIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';
import { useCart } from '../../context/CartContext';
import { resolveMediaUrl } from '../../services/api';
import { useWishlist } from '../../context/WishlistContext';
import ProductQuickView from './ProductQuickView';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1576566588028-4147f3842f27?ixlib=rb-4.0.3&auto=format&fit=crop&w=900&q=80';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { hasItem, toggleItem } = useWishlist();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const finalPrice = Number(product.final_price ?? product.regular_price ?? 0);
  const regularPrice = Number(product.regular_price ?? 0);
  const hasDiscount = product.discount_percent > 0;
  const rating = Number(product.average_rating ?? product.rating ?? 0);
  const reviewCount = Number(product.review_count ?? product.reviews_count ?? 0);
  const isSoldOut = product.stock_quantity !== undefined && product.stock_quantity <= 0;
  const requiresOptions = Boolean(product.colors?.length || product.sizes?.length);

  const handleAddToCart = (event) => {
    event.preventDefault();
    event.stopPropagation();
    addToCart(product);
  };

  return (
    <>
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-soft transition-shadow duration-200 hover:shadow-card">
      <div className="relative aspect-[3/4] overflow-hidden rounded-t-xl bg-section">
        <Link
          to={`/products/${product.id}`}
          className="block h-full w-full"
          aria-label={`View ${product.name}`}
        >
          <img
            src={resolveMediaUrl(product.image_url) || FALLBACK_IMAGE}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.025]"
            onError={(event) => {
              if (event.currentTarget.src !== FALLBACK_IMAGE) {
                event.currentTarget.src = FALLBACK_IMAGE;
              }
            }}
          />
        </Link>

        <div className="absolute left-4 top-4 flex flex-col items-start gap-1.5">
          {hasDiscount && (
            <span className="rounded-full bg-red-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.13em] text-discount shadow-sm">
              −{product.discount_percent}%
            </span>
          )}
        </div>

        <button type="button" onClick={() => toggleItem(product)} className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-md border border-white/75 bg-white/95 text-ink shadow-sm transition-colors hover:border-ink hover:text-primary-700" aria-label={hasItem(product.id) ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`} aria-pressed={hasItem(product.id)}>
          <HeartIcon className={`h-[18px] w-[18px] ${hasItem(product.id) ? 'fill-primary-600 text-primary-600' : ''}`} />
        </button>
        <button type="button" onClick={() => setQuickViewOpen(true)} className="absolute inset-x-3 bottom-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-white/95 px-3 text-xs font-semibold text-ink shadow-sm transition-colors hover:bg-white focus-visible:outline sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <EyeIcon className="h-4 w-4" aria-hidden="true" />Quick view
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500">
          {product.category || 'Featured selection'}
        </p>
        <Link to={`/products/${product.id}`} className="mt-1.5">
          <h3 className="font-sans text-sm font-medium leading-[1.45] text-ink transition-colors duration-200 group-hover:text-primary-700">
            {product.name}
          </h3>
        </Link>

        {rating > 0 && <div className="mt-2 flex items-center gap-1.5" aria-label={`Rated ${rating.toFixed(1)} out of 5${reviewCount ? ` from ${reviewCount} reviews` : ''}`}><span className="text-xs tracking-[0.1em] text-primary-600" aria-hidden="true">{'★'.repeat(Math.max(1, Math.min(5, Math.round(rating))))}</span><span className="text-[10px] font-semibold text-gray-500">{rating.toFixed(1)}{reviewCount > 0 ? ` · ${reviewCount}` : ''}</span></div>}

        {!!product.colors?.length && <div className="mt-2 flex items-center gap-1.5">{product.colors.slice(0, 5).map((color) => <span key={color} title={color} className="h-3 w-3 rounded-full border border-black/15" style={{ backgroundColor: color.toLowerCase() }} />)}<span className="ml-1 text-[10px] text-gray-500">{product.colors.length} colors</span></div>}

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-sans text-sm font-semibold tracking-tight text-ink">
            ${finalPrice.toFixed(2)}
          </span>
          {hasDiscount && regularPrice > finalPrice && (
            <span className="text-xs font-medium text-gray-500 line-through">
              ${regularPrice.toFixed(2)}
            </span>
          )}
          </div>
          {requiresOptions ? <Link to={`/products/${product.id}`} aria-label={`Choose options for ${product.name}`} className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-gray-200 text-ink hover:border-ink"><ShoppingBagIcon className="h-4 w-4" aria-hidden="true" /></Link> : <button type="button" onClick={handleAddToCart} disabled={isSoldOut} aria-label={isSoldOut ? `${product.name} is sold out` : `Add ${product.name} to bag`} className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-ink text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-400"><ShoppingBagIcon className="h-4 w-4" aria-hidden="true" /></button>}
        </div>
      </div>
    </article>
    {quickViewOpen && <ProductQuickView product={product} onClose={() => setQuickViewOpen(false)} />}
    </>
  );
};

export default ProductCard;
