import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ArrowPathIcon,
  ArrowLeftIcon,
  CheckIcon,
  MinusIcon,
  PlusIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';
import { productService } from '../services/productService';
import { resolveMediaUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import ProductCard from '../components/common/ProductCard';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1576566588028-4147f3842f27?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=85';

const COLOR_MAP = {
  black: '#1b1815',
  white: '#fffdf8',
  cream: '#f1e6d4',
  ivory: '#f7f0e4',
  beige: '#d6c4aa',
  sand: '#decbb0',
  navy: '#1f2a44',
  'midnight blue': '#172033',
  blue: '#4a7399',
  'light blue': '#9ebcd3',
  green: '#506d54',
  olive: '#77774b',
  sage: '#9aae8c',
  red: '#b43b33',
  maroon: '#6d232c',
  pink: '#e2a4ad',
  'dusty pink': '#c99199',
  yellow: '#e3bd57',
  orange: '#d77b3f',
  purple: '#765a92',
  brown: '#7c5940',
  charcoal: '#3a3937',
  gray: '#8e8a83',
  grey: '#8e8a83',
};

const LIGHT_COLORS = new Set([
  'white',
  'cream',
  'ivory',
  'beige',
  'sand',
  'yellow',
  'pink',
  'light blue',
  'dusty pink',
  'sage',
]);

const getSwatchColor = (color = '') =>
  COLOR_MAP[color.trim().toLowerCase()] || color.trim().toLowerCase() || '#d6c4aa';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState('');

  const { data: product, isLoading, error, refetch } = useQuery(
    ['product', id],
    () => productService.getProduct(id),
    { retry: 1, staleTime: 5000 }
  );
  const { data: reviews = [] } = useQuery(['productReviews', id], () => productService.getReviews(id), { staleTime: 60000 });
  const { data: extraImages = [] } = useQuery(['productGallery', id], () => productService.getProductGallery(id), { staleTime: 60000 });
  const { data: relatedResults = [] } = useQuery(['relatedProducts', id, product?.category], () => productService.getProducts({ category: product.category, limit: 12 }), { enabled: Boolean(product?.category), staleTime: 30000 });
  const relatedProducts = (Array.isArray(relatedResults) ? relatedResults : []).filter((item) => Number(item.id) !== Number(id)).slice(0, 4);

  useEffect(() => {
    if (!product) return;
    setSelectedColor('');
    setSelectedSize('');
    setQuantity(1);
    setSelectedImage('');
  }, [product]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-canvas">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-canvas py-20">
        <div className="container-custom max-w-2xl">
          <ErrorMessage
            message={error.message || 'We could not load this piece. Please try again.'}
            onRetry={refetch}
          />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-custom py-24 text-center">
        <ErrorMessage message="This piece could not be found." />
      </div>
    );
  }

  const finalPrice = Number(product.final_price ?? product.regular_price ?? 0);
  const regularPrice = Number(product.regular_price ?? 0);
  const discount = Number(product.discount_percent || 0);
  const stock = Number(product.stock_quantity ?? 0);
  const isSoldOut = stock <= 0;

  const handleAddToCart = (openDrawer = true) => {
    if (!isSoldOut) {
      if (!selectedColor && product.colors?.length > 0) {
        toast.error('Please choose a color');
        return false;
      }
      if (!selectedSize && product.sizes?.length > 0) {
        toast.error('Please choose a size');
        return false;
      }
      if (quantity > stock) {
        toast.error(`Only ${stock} available`);
        return false;
      }
    }

    addToCart({
      id: product.id,
      name: product.name,
      price: finalPrice,
      final_price: finalPrice,
      regular_price: regularPrice,
      discount_percent: discount,
      image: product.image_url,
      image_url: product.image_url,
      stock_quantity: stock,
      quantity,
      selectedColor,
      selectedSize,
    }, { openDrawer });

    return true;
  };

  const handleBuyNow = () => {
    if (handleAddToCart(false)) navigate('/checkout');
  };

  return (
    <div className="min-h-screen bg-canvas pb-16 pt-6 md:pt-8">
      <div className="container-custom">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-[11px] font-semibold text-gray-500" aria-label="Breadcrumb">
          <Link to="/" className="transition-colors hover:text-ink">
            Home
          </Link>
          <span className="text-gray-300">/</span>
          <Link to="/products" className="transition-colors hover:text-ink">
            Collection
          </Link>
          <span className="text-gray-300">/</span>
          <span className="max-w-[160px] truncate text-ink sm:max-w-none">{product.name}</span>
        </nav>

        <Link to="/products" className="btn-ghost mt-4">
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          Back to collection
        </Link>

        <div className="mt-7 grid gap-9 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12 xl:gap-16">
          {/* Product image */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:sticky lg:top-[100px] lg:self-start"
          >
            <div className="group relative aspect-[3/4] overflow-hidden rounded-[2.25rem] bg-sand shadow-card">
              <img
                src={resolveMediaUrl(selectedImage || product.image_url) || FALLBACK_IMAGE}
                alt={product.name}
                className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.035]"
                onError={(event) => {
                  if (event.currentTarget.src !== FALLBACK_IMAGE) {
                    event.currentTarget.src = FALLBACK_IMAGE;
                  }
                }}
              />
              <div className="absolute left-5 top-5 flex flex-col items-start gap-2">
                {discount > 0 && (
                  <span className="rounded-full bg-ink px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFFFFF] shadow-sm">
                    −{discount}% today
                  </span>
                )}
              </div>
            </div>
            {extraImages.length > 0 && <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{[{ id: 'cover', image_url: product.image_url }, ...extraImages].filter((image) => image.image_url).map((image, index) => <button type="button" key={image.id} onClick={() => setSelectedImage(image.image_url)} aria-label={`View product image ${index + 1}`} aria-pressed={(selectedImage || product.image_url) === image.image_url} className={`h-16 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition ${((selectedImage || product.image_url) === image.image_url) ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100'}`}><img src={resolveMediaUrl(image.image_url)} alt={image.alt_text || `${product.name} view ${index + 1}`} className="h-full w-full object-cover" /></button>)}</div>}
            <p className="mt-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-400">
              Considered pieces, made to be kept
            </p>
          </motion.div>

          {/* Product details */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col pt-1"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow">{product.category || 'Featured selection'}</span>
              <span className="h-1 w-1 rounded-full bg-gray-300" />
              <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${isSoldOut ? 'text-red-700' : 'text-sage-700'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${isSoldOut ? 'bg-red-500' : 'bg-sage-500'}`} />
                {isSoldOut ? 'Currently sold out' : `${stock} in the atelier`}
              </span>
            </div>

            <h1 className="mt-3 text-balance font-display text-5xl font-semibold leading-[0.97] tracking-[-0.04em] text-ink sm:text-6xl">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-end gap-3">
              <span className="font-sans text-lg font-semibold tracking-tight text-ink">
                ${finalPrice.toFixed(2)}
              </span>
              {discount > 0 && regularPrice > finalPrice && (
                <span className="pb-1 text-sm font-medium text-gray-400 line-through">
                  ${regularPrice.toFixed(2)}
                </span>
              )}
              {discount > 0 && (
                <span className="mb-1 rounded-full bg-primary-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-primary-800">
                  Save {discount}%
                </span>
              )}
            </div>

            {product.description && <p className="mt-5 text-[15px] leading-7 text-gray-600">{product.description}</p>}

            <div className="mt-8 space-y-7 border-t border-black/[0.08] pt-7">
              {product.colors?.length > 0 && (
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-gray-600">
                      Color
                    </h2>
                    <span className="text-xs font-semibold capitalize text-ink">{selectedColor}</span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {product.colors.map((color) => {
                      const selected = selectedColor === color;
                      const isLight = LIGHT_COLORS.has(color.trim().toLowerCase());
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          aria-label={`Select color ${color}`}
                          aria-pressed={selected}
                          title={color}
                          className={`flex h-10 w-10 items-center justify-center rounded-full border transition duration-200 ${
                            selected
                              ? 'scale-105 border-ink shadow-md ring-2 ring-ink/10 ring-offset-2 ring-offset-canvas'
                              : 'border-black/10 hover:scale-105 hover:border-black/25'
                          }`}
                          style={{ backgroundColor: getSwatchColor(color) }}
                        >
                          {selected && (
                            <CheckIcon
                              className={`h-4 w-4 ${isLight ? 'text-ink' : 'text-white'}`}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {product.sizes?.length > 0 && (
                <div>
                  <h2 className="mb-3 font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-gray-600">
                    Choose a size
                  </h2>
                  <div className="flex flex-wrap gap-2.5">
                    {product.sizes.map((size) => {
                      const selected = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          aria-pressed={selected}
                          className={`min-w-[54px] rounded-2xl px-4 py-3 text-sm font-semibold transition duration-200 ${
                            selected
                              ? 'bg-ink text-[#FFFFFF] shadow-soft'
                              : 'border border-black/10 bg-surface text-gray-700 hover:border-black/35 hover:text-ink'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <h2 className="mb-3 font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-gray-600">
                  Quantity
                </h2>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="inline-flex items-center rounded-full border border-black/10 bg-surface p-1 shadow-sm">
                    <button
                      type="button"
                      onClick={() => setQuantity((count) => Math.max(1, count - 1))}
                      disabled={quantity <= 1}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30"
                      aria-label="Decrease quantity"
                    >
                      <MinusIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="w-9 text-center text-sm font-bold text-ink" aria-live="polite">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((count) => Math.min(stock, count + 1))}
                      disabled={quantity >= stock}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30"
                      aria-label="Increase quantity"
                    >
                      <PlusIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <span className="text-xs font-medium text-gray-500">
                    {isSoldOut ? 'Out of stock' : 'Ready to ship'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-black/[0.08] pt-7">
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={handleAddToCart} disabled={isSoldOut} className="btn-primary w-full px-5 py-4 text-sm disabled:bg-none disabled:bg-gray-300 disabled:text-gray-500 disabled:shadow-none"><ShoppingBagIcon className="h-5 w-5" aria-hidden="true" />{isSoldOut ? 'Sold out' : `Add to bag · $${(finalPrice * quantity).toFixed(2)}`}</button>
                <button type="button" onClick={handleBuyNow} disabled={isSoldOut} className="btn-outline w-full px-5 py-4 text-sm disabled:opacity-40">Buy now</button>
              </div>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-medium text-gray-500">
                <ShieldCheckIcon className="h-4 w-4 text-sage-600" aria-hidden="true" />
                Secure checkout · Your details are encrypted
              </p>
            </div>

            <div className="mt-7 grid gap-4 border-t border-black/[0.08] pt-7 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-sm">
                  <TruckIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-sans text-xs font-bold text-ink">Delivery options</h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-gray-500">Shipping details are collected during checkout.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-sm">
                  <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-sans text-xs font-bold text-ink">Need a hand?</h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-gray-500">Contact customer support for order help.</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <section className="mt-16 border-t border-black/[0.08] pt-10" aria-labelledby="reviews-heading">
          <p className="eyebrow">Customer notes</p>
          <h2 id="reviews-heading" className="mt-2 font-display text-3xl font-semibold text-ink">Reviews</h2>
          {reviews.length ? <div className="mt-6 grid gap-4 md:grid-cols-2">{reviews.map((review) => <article key={review.id} className="rounded-[1.5rem] border border-black/[0.06] bg-surface p-5"><div className="flex items-center justify-between gap-3"><strong className="text-sm text-ink">{review.customer_name || 'Customer'}</strong><span className="text-xs font-semibold text-primary-700">{'★'.repeat(Math.max(0, Math.min(5, Number(review.rating) || 0)))}</span></div>{review.title && <h3 className="mt-3 text-sm font-bold text-ink">{review.title}</h3>}<p className="mt-2 text-sm leading-6 text-gray-600">{review.body}</p>{review.created_at && <time className="mt-3 block text-[10px] text-gray-400">{new Date(review.created_at).toLocaleDateString()}</time>}</article>)}</div> : <p className="mt-4 text-sm text-gray-500">No published reviews for this piece yet.</p>}
        </section>
        {relatedProducts.length > 0 && <section className="mt-16 border-t border-black/[0.08] pt-10" aria-labelledby="related-heading"><p className="eyebrow">Continue exploring</p><h2 id="related-heading" className="mt-2 font-display text-3xl font-semibold text-ink">More from this edit.</h2><div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{relatedProducts.map((item) => <ProductCard key={item.id} product={item}/>)}</div></section>}
      </div>
    </div>
  );
};

export default ProductDetailPage;
