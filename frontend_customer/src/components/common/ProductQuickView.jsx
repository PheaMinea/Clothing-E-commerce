import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, XMarkIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { useCart } from '../../context/CartContext';
import { resolveMediaUrl } from '../../services/api';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80';

const ProductQuickView = ({ product, onClose }) => {
  const { addToCart } = useCart();
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const stockKnown = product.stock_quantity !== undefined && product.stock_quantity !== null;
  const stock = stockKnown ? Number(product.stock_quantity) : null;
  const isSoldOut = stockKnown && stock <= 0;
  const price = Number(product.final_price ?? product.regular_price ?? 0);
  const regularPrice = Number(product.regular_price ?? price);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const handleAdd = () => {
    if (isSoldOut) return;
    if (product.colors?.length && !selectedColor) {
      toast.error('Choose a color to continue.');
      return;
    }
    if (product.sizes?.length && !selectedSize) {
      toast.error('Choose a size to continue.');
      return;
    }
    addToCart({
      ...product,
      price,
      final_price: price,
      regular_price: regularPrice,
      image: product.image_url,
      quantity,
      selectedColor,
      selectedSize,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-ink/45 p-3 backdrop-blur-[2px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="quick-view-title" className="relative grid max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-2xl md:grid-cols-2 md:overflow-hidden">
        <button type="button" onClick={onClose} aria-label="Close quick view" className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:text-ink">
          <XMarkIcon className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="aspect-[3/4] max-h-[52vh] overflow-hidden bg-section md:max-h-none">
          <img src={resolveMediaUrl(product.image_url) || FALLBACK_IMAGE} alt={product.name} className="h-full w-full object-cover" onError={(event) => { if (event.currentTarget.src !== FALLBACK_IMAGE) event.currentTarget.src = FALLBACK_IMAGE; }} />
        </div>
        <div className="flex flex-col p-5 sm:p-8 md:max-h-[92vh] md:overflow-y-auto">
          <p className="eyebrow">{product.category || 'Featured selection'}</p>
          <h2 id="quick-view-title" className="mt-2 pr-10 font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl">{product.name}</h2>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-sans text-lg font-semibold text-ink">${price.toFixed(2)}</span>
            {regularPrice > price && <span className="text-sm text-gray-400 line-through">${regularPrice.toFixed(2)}</span>}
          </div>
          <p className="mt-3 text-sm leading-6 text-gray-600">{product.description || 'View the full product page for details about fit, materials, and care.'}</p>
          <p className={`mt-4 text-xs font-medium ${isSoldOut ? 'text-error' : 'text-success'}`}>{isSoldOut ? 'Currently sold out' : stockKnown ? `${stock} available` : 'In stock'}</p>

          {product.colors?.length > 0 && <fieldset className="mt-5"><legend className="mb-2 text-xs font-semibold text-ink">Color{selectedColor ? ` · ${selectedColor}` : ''}</legend><div className="flex flex-wrap gap-2">{product.colors.map((color) => <button key={color} type="button" onClick={() => setSelectedColor(color)} aria-pressed={selectedColor === color} className={`rounded-md border px-3 py-2 text-xs capitalize transition ${selectedColor === color ? 'border-ink bg-ink text-white' : 'border-gray-200 text-gray-700 hover:border-gray-400'}`}>{color}</button>)}</div></fieldset>}
          {product.sizes?.length > 0 && <fieldset className="mt-5"><legend className="mb-2 text-xs font-semibold text-ink">Size{selectedSize ? ` · ${selectedSize}` : ''}</legend><div className="flex flex-wrap gap-2">{product.sizes.map((size) => <button key={size} type="button" onClick={() => setSelectedSize(size)} aria-pressed={selectedSize === size} className={`min-w-10 rounded-md border px-3 py-2 text-xs font-medium transition ${selectedSize === size ? 'border-ink bg-ink text-white' : 'border-gray-200 text-gray-700 hover:border-gray-400'}`}>{size}</button>)}</div></fieldset>}

          <label className="mt-5 flex items-center gap-3 text-xs font-medium text-gray-700">Quantity<select value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} disabled={isSoldOut} className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-ink">{Array.from({ length: stockKnown ? Math.max(1, Math.min(stock, 10)) : 10 }, (_, index) => index + 1).map((value) => <option key={value} value={value}>{value}</option>)}</select></label>

          <div className="mt-auto flex flex-col gap-3 pt-6">
            <button type="button" onClick={handleAdd} disabled={isSoldOut} className="btn-primary w-full rounded-md">{isSoldOut ? 'Sold out' : 'Add to bag'}</button>
            <Link to={`/products/${product.id}`} onClick={onClose} className="inline-flex min-h-11 items-center justify-center rounded-md border border-gray-200 bg-white px-4 text-sm font-medium text-ink hover:border-gray-400">View full details <ArrowRightIcon className="ml-2 h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ProductQuickView;
