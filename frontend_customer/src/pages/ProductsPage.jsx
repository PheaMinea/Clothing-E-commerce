import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from 'react-query';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AdjustmentsHorizontalIcon,
  ArrowPathIcon,
  CheckIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { productService } from '../services/productService';
import ProductCard from '../components/common/ProductCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

const DEFAULT_PRICE = { min: 0, max: 1000 };
const PAGE_SIZE = 24;

const priceOf = (product) => Number(product.final_price ?? product.regular_price ?? 0);

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedCategory = (searchParams.get('category') || 'all').toLowerCase();
  const categoryFromUrl = requestedCategory || 'all';
  const { data: categories = [], isLoading: categoriesLoading, error: categoriesError, refetch: refetchCategories } = useQuery(
    'productCategories',
    () => productService.getCategories(),
    { staleTime: 60000 }
  );
  const categoryOptions = ['all', ...categories.map((category) => category.slug || category.name.toLowerCase())];

  const [selectedCategory, setSelectedCategory] = useState(categoryFromUrl);
  const [sortBy, setSortBy] = useState(searchParams.get('sort') === 'popularity' ? 'popularity' : 'newest');
  const [priceRange, setPriceRange] = useState(DEFAULT_PRICE);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [page, setPage] = useState(0);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(categoryFromUrl);
  }, [categoryFromUrl]);

  useEffect(() => {
    if (searchParams.get('sort') === 'popularity') setSortBy('popularity');
    setSearchTerm(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    document.body.style.overflow = isMobileFiltersOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileFiltersOpen]);

  const { data: products, isLoading, error, refetch } = useQuery(
    ['products', selectedCategory, sortBy, searchTerm, priceRange.min, priceRange.max, selectedSize, selectedColor],
    () => {
      const params = {
        ...(selectedCategory !== 'all' && { category: selectedCategory }),
        ...(sortBy && { sort_by: sortBy === 'price_low' || sortBy === 'price_high' ? 'final_price' : sortBy === 'popularity' ? 'popularity' : 'created_at', sort_order: sortBy === 'price_low' ? 'asc' : 'desc' }),
        ...(searchTerm.trim() && { search: searchTerm.trim() }),
        ...(priceRange.min > 0 && { min_price: priceRange.min }),
        ...(priceRange.max < 1000 && { max_price: priceRange.max }),
        ...(selectedSize && { size: selectedSize }),
        ...(selectedColor && { color: selectedColor }),
        limit: 200,
      };
      return productService.getProducts(params);
    },
    { retry: 1, staleTime: 5000 }
  );

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setPage(0);
    const next = new URLSearchParams(searchParams);
    if (category === 'all') {
      next.delete('category');
    } else {
      next.set('category', category);
    }
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSelectedCategory('all');
    setSortBy('newest');
    setPriceRange(DEFAULT_PRICE);
    setSelectedSize('');
    setSelectedColor('');
    setSearchTerm('');
    setPage(0);
    const next = new URLSearchParams(searchParams);
    next.delete('category');
    next.delete('search');
    setSearchParams(next, { replace: true });
  };

  const visibleProducts = useMemo(() => {
    if (!Array.isArray(products)) return [];

    const filtered = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'all' ||
        product.category?.toLowerCase().includes(selectedCategory.toLowerCase());
      const price = priceOf(product);
      const matchesSearch = !searchTerm.trim() || `${product.name || ''} ${product.description || ''} ${product.category || ''}`.toLowerCase().includes(searchTerm.trim().toLowerCase());
      const matchesSize = !selectedSize || (product.sizes || []).some((size) => String(size).toLowerCase() === selectedSize.toLowerCase());
      const matchesColor = !selectedColor || (product.colors || []).some((color) => String(color).toLowerCase() === selectedColor.toLowerCase());
      return matchesCategory && matchesSearch && matchesSize && matchesColor && price >= priceRange.min && price <= priceRange.max;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'price_low':
          return priceOf(a) - priceOf(b);
        case 'price_high':
          return priceOf(b) - priceOf(a);
        case 'newest':
          return new Date(b.created_at || 0) - new Date(a.created_at || 0);
        case 'popularity':
          return Number(b.units_sold || 0) - Number(a.units_sold || 0);
        default:
          return 0;
      }
    });
  }, [products, selectedCategory, sortBy, priceRange, searchTerm, selectedSize, selectedColor]);
  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / PAGE_SIZE));
  const pageProducts = visibleProducts.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  useEffect(() => {
    if (page >= pageCount) setPage(Math.max(0, pageCount - 1));
  }, [page, pageCount]);

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (priceRange.min > 0 || priceRange.max < 1000 ? 1 : 0) +
    (searchTerm.trim() ? 1 : 0) + (selectedSize ? 1 : 0) + (selectedColor ? 1 : 0);

  const availableSizes = [...new Set((products || []).flatMap((product) => product.sizes || []).map(String))].sort();
  const availableColors = [...new Set((products || []).flatMap((product) => product.colors || []).map(String))].sort();

  const filtersContent = (
    <div className="space-y-7">
      <div>
        <h3 className="font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
          Category
        </h3>
        {categoriesLoading && <p className="mt-3 text-xs text-gray-500">Loading categories…</p>}
        {categoriesError && <button type="button" onClick={() => refetchCategories()} className="mt-3 text-xs font-semibold text-primary-700">Categories unavailable. Retry</button>}
        <div className="mt-3 flex flex-wrap gap-1.5 lg:flex-col lg:gap-1">
          {categoryOptions.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryChange(category)}
                className={`inline-flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2 text-left text-sm font-medium capitalize transition-colors lg:w-full ${
                  active
                    ? 'bg-ink text-[#FFFFFF]'
                    : 'text-gray-600 hover:bg-canvas hover:text-ink'
                }`}
                aria-pressed={active}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? 'bg-primary-300' : 'bg-gray-300'
                    }`}
                  />
                  {category === 'all' ? 'All pieces' : (categories.find((item) => (item.slug || item.name.toLowerCase()) === category)?.name || category)}
                </span>
                {active && <CheckIcon className="h-4 w-4 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-black/[0.07]" />

      {availableSizes.length > 0 && <div><h3 className="font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">Size</h3><div className="mt-3 flex flex-wrap gap-2">{availableSizes.map((size) => <button key={size} type="button" onClick={() => { setSelectedSize(selectedSize === size ? '' : size); setPage(0); }} className={`min-w-10 rounded-xl border px-2.5 py-2 text-xs font-semibold ${selectedSize === size ? 'border-ink bg-ink text-white' : 'border-black/10 bg-surface text-gray-600'}`}>{size}</button>)}</div></div>}

      {availableColors.length > 0 && <div><h3 className="font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">Color</h3><div className="mt-3 flex flex-wrap gap-2">{availableColors.map((color) => <button key={color} type="button" title={color} aria-label={`Filter by ${color}`} aria-pressed={selectedColor === color} onClick={() => { setSelectedColor(selectedColor === color ? '' : color); setPage(0); }} className={`rounded-full border px-2.5 py-1.5 text-[10px] font-semibold capitalize ${selectedColor === color ? 'border-ink bg-ink text-white' : 'border-black/10 bg-surface text-gray-600'}`}>{color}</button>)}</div></div>}

      <div className="h-px bg-black/[0.07]" />

      <div>
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
            Price range
          </h3>
          <span className="rounded-full bg-canvas px-3 py-1 text-[11px] font-bold text-ink">
            ${priceRange.min} – ${priceRange.max}
          </span>
        </div>

        <div className="mt-5 space-y-5">
          <label className="block">
            <span className="mb-2 flex items-center justify-between text-xs font-semibold text-gray-600">
              <span>Minimum</span>
              <span>${priceRange.min}</span>
            </span>
            <input
              type="range"
              min="0"
              max={priceRange.max}
              step="10"
              value={priceRange.min}
              onChange={(event) =>
                setPriceRange((range) => ({
                  ...range,
                  min: Math.min(Number(event.target.value), range.max),
                }))
              }
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-gray-200"
            />
          </label>
          <label className="block">
            <span className="mb-2 flex items-center justify-between text-xs font-semibold text-gray-600">
              <span>Maximum</span>
              <span>${priceRange.max}</span>
            </span>
            <input
              type="range"
              min={priceRange.min}
              max="1000"
              step="10"
              value={priceRange.max}
              onChange={(event) =>
                setPriceRange((range) => ({
                  ...range,
                  max: Math.max(Number(event.target.value), range.min),
                }))
              }
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-gray-200"
            />
          </label>
        </div>
      </div>

      <div className="h-px bg-black/[0.07]" />

      <button
        type="button"
        onClick={clearFilters}
        className="btn-secondary w-full py-2.5 text-xs"
      >
        <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
        Reset filters
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas pb-10 pt-9 md:pt-12">
      <div className="container-custom">
        {/* Page header */}
        <div className="mb-9 flex flex-col justify-between gap-5 border-b border-black/[0.07] pb-8 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Curated for you</p>
            <h1 className="mt-3 text-balance font-display text-5xl font-semibold leading-[0.98] tracking-[-0.04em] text-ink sm:text-6xl">
              Discover your next <span className="font-normal italic text-primary-600">favourite.</span>
            </h1>
          </div>
          <p className="max-w-sm text-sm leading-7 text-gray-600 md:pb-1">
            Thoughtfully chosen wardrobe pieces — browse by category, set your price, and find something made to keep.
          </p>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row lg:gap-9">
          {/* Desktop filters */}
          <aside className="hidden w-64 shrink-0 lg:block xl:w-72">
            <div className="sticky top-[100px] rounded-[2rem] border border-black/[0.06] bg-surface p-6 shadow-soft">
              {filtersContent}
            </div>
          </aside>

          {/* Mobile filters drawer */}
          <AnimatePresence>
            {isMobileFiltersOpen && (
              <div className="fixed inset-0 z-[70] flex lg:hidden">
                <motion.button
                  type="button"
                  aria-label="Close filters"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsMobileFiltersOpen(false)}
                  className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
                />
                <motion.aside
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'spring', damping: 28, stiffness: 260 }}
                  className="relative ml-auto flex h-full w-[88%] max-w-sm flex-col bg-[#F0ECE5] shadow-2xl"
                  aria-label="Product filters"
                >
                  <div className="flex items-center justify-between border-b border-black/[0.07] px-6 py-5">
                    <h2 className="font-display text-2xl font-semibold text-ink">Filters</h2>
                    <button
                      type="button"
                      onClick={() => setIsMobileFiltersOpen(false)}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-600 shadow-sm transition-colors hover:text-ink"
                      aria-label="Close filters"
                    >
                      <XMarkIcon className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="flex-grow overflow-y-auto p-6">{filtersContent}</div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>

          {/* Collection */}
          <div className="min-w-0 flex-grow">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <form className="flex min-w-0 items-center rounded-full border border-black/[0.08] bg-surface px-3 py-1.5" onSubmit={(event) => { event.preventDefault(); setPage(0); const next = new URLSearchParams(searchParams); if (searchTerm.trim()) next.set('search', searchTerm.trim()); else next.delete('search'); setSearchParams(next, { replace: true }); }}>
                  <svg className="h-4 w-4 shrink-0 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="11" cy="11" r="7" strokeWidth="1.8"/><path d="m16 16 4 4" strokeWidth="1.8" strokeLinecap="round"/></svg>
                  <input aria-label="Search products" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search pieces" className="w-32 bg-transparent px-2 py-1.5 text-xs outline-none placeholder:text-gray-400 sm:w-44" />
                </form>
                <button
                  type="button"
                  onClick={() => setIsMobileFiltersOpen(true)}
                  className="btn-secondary px-4 py-2.5 text-xs lg:hidden"
                >
                  <AdjustmentsHorizontalIcon className="h-4 w-4" aria-hidden="true" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary-600 px-1 text-[10px] font-bold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
                <p className="hidden text-sm text-gray-500 lg:block">
                  Showing <span className="font-bold text-ink">{visibleProducts.length}</span>{' '}
                  {visibleProducts.length === 1 ? 'piece' : 'pieces'}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <label htmlFor="collection-sort" className="text-xs font-semibold text-gray-500">
                  Sort
                </label>
                <div className="relative">
                  <select
                    id="collection-sort"
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value)}
                    className="cursor-pointer appearance-none rounded-full border border-black/[0.09] bg-surface py-2.5 pl-4 pr-9 text-xs font-semibold text-ink outline-none transition-colors hover:border-black/20 focus:border-primary-400"
                  >
                    <option value="newest">Newest first</option>
                    <option value="price_low">Price: low to high</option>
                    <option value="price_high">Price: high to low</option>
                    <option value="popularity">Most popular</option>
                  </select>
                  <svg
                    className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="flex min-h-[360px] items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : error ? (
              <ErrorMessage
                message={error.message || 'We could not load the collection right now. Please try again.'}
                onRetry={refetch}
              />
            ) : visibleProducts.length === 0 ? (
              <div className="rounded-[2rem] border border-dashed border-black/10 bg-surface/55 px-6 py-20 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-canvas text-gray-500">
                  <AdjustmentsHorizontalIcon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-display text-3xl font-semibold text-ink">Nothing matches — yet.</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                  Try a different category or widen your price range to see more pieces.
                </p>
                <button type="button" onClick={clearFilters} className="btn-primary mt-6 px-5 py-2.5 text-xs">
                  Clear all filters
                </button>
              </div>
            ) : (
              <motion.div
                layout
                className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                <AnimatePresence mode="popLayout">
                  {pageProducts.map((product) => (
                    <motion.div
                      layout
                      key={product.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.26 }}
                    >
                      <ProductCard product={product} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
            {!isLoading && !error && visibleProducts.length > PAGE_SIZE && <nav className="mt-10 flex items-center justify-center gap-5" aria-label="Product pages"><button type="button" className="btn-secondary px-4 py-2 text-xs" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button><span className="text-xs font-semibold text-gray-500">Page {page + 1} of {pageCount}</span><button type="button" className="btn-secondary px-4 py-2 text-xs" disabled={page + 1 >= pageCount} onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}>Next</button></nav>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
