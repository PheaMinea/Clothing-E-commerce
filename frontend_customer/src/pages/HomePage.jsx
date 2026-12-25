import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  ShieldCheckIcon,
  ClipboardDocumentCheckIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { productService } from '../services/productService';
import ProductCard from '../components/common/ProductCard';
import ErrorMessage from '../components/common/ErrorMessage';

const easeOut = [0.16, 1, 0.3, 1];

const HomePage = () => {
  const [heroSlide, setHeroSlide] = useState(0);
  const touchStartX = useRef(null);
  const { data: categoryRecords = [], isLoading: loadingCategories, error: categoryError, refetch: refetchCategories } = useQuery(
    'productCategories',
    () => productService.getCategories(),
    { staleTime: 60000 }
  );
  const { data: products = [], isLoading, error, refetch } = useQuery(
    'newArrivals',
    () => productService.getProducts({ limit: 8, sort_by: 'created_at', sort_order: 'desc' }),
    { staleTime: 30000 }
  );

  const { data: bestSellers = [], isLoading: loadingBestSellers, error: bestSellerError, refetch: refetchBestSellers } = useQuery(
    'bestSellers',
    () => productService.getBestSellers(8),
    { staleTime: 30000 }
  );

  const featuredProducts = Array.isArray(products) ? products.slice(0, 8) : [];
  const productSkeletons = Array.from({ length: 8 }, (_, index) => index);

  const heroSlides = [
    { eyebrow: 'The new collection', headline: 'Modern Fashion Style', description: 'Discover considered pieces across clothing, shoes, bags, and accessories.', image: '/images/hero/Slide1.png', alt: 'Woman in a brown blazer with a curated display of fashion accessories', actions: [{ label: 'Shop Women', to: '/products?category=women', primary: true }, { label: 'Shop Accessories', to: '/products?category=accessories' }] },
    { eyebrow: 'Made for your own rhythm', headline: 'Modern Style for Men', description: 'A refined wardrobe of relaxed tailoring and everyday essentials.', image: '/images/hero/Slide2.png', alt: 'Man wearing a brown jacket in a warm minimalist fashion setting', actions: [{ label: 'Shop Men', to: '/products?category=men', primary: true }] },
    { eyebrow: 'A softer point of view', headline: 'Elegant Everyday Style', description: 'Timeless layers and thoughtful accessories for every occasion.', image: '/images/hero/Slide3.png', alt: 'Woman wearing a neutral blazer beside a leather handbag', actions: [{ label: 'Shop Women', to: '/products?category=women', primary: true }] },
    { eyebrow: 'The finishing details', headline: 'A Season in Good Company', description: 'Explore the collection, from considered clothing to finishing details.', image: '/images/hero/Slide4.png', alt: 'Two models with a curated collection of clothing, shoes, watches, and bags', actions: [{ label: 'Explore the collection', to: '/products', primary: true }] },
  ];

  const goToHeroSlide = (index) => setHeroSlide((index + heroSlides.length) % heroSlides.length);
  const changeHeroSlide = (direction) => goToHeroSlide(heroSlide + direction);

  const benefits = [
    {
      icon: SparklesIcon,
      title: 'Browse the live collection',
      description: 'See products and availability from the current catalog.',
    },
    {
      icon: HeartIcon,
      title: 'Save your favourites',
      description: 'Keep a wishlist ready for your next visit.',
    },
    {
      icon: ShieldCheckIcon,
      title: 'Secure KHQR checkout',
      description: 'Payments use the configured provider flow.',
    },
    {
      icon: ClipboardDocumentCheckIcon,
      title: 'Track your orders',
      description: 'Check order and delivery updates from your account.',
    },
  ];

  const categoryImages = {
    women: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=85',
    men: 'https://images.unsplash.com/photo-1617137968427-85924d800a22?auto=format&fit=crop&w=1000&q=85',
    dresses: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1000&q=85',
    accessories: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1000&q=85',
    watches: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1000&q=85',
    bags: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1000&q=85',
    shoes: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=1000&q=85',
    jewelry: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1000&q=85',
  };
  const categories = categoryRecords.map((category) => {
    const slug = category.slug || category.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {
      name: category.name,
      slug,
      description: `Explore ${category.name}`,
      image: categoryImages[slug] || 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1000&q=85',
    };
  });

  return (
    <div className="overflow-hidden bg-canvas">
      {/* Hero */}
      <section className="relative pb-12 pt-9 sm:pt-12 lg:pb-20 lg:pt-16">
        <div className="container-custom relative">
          <div
            className="relative isolate overflow-hidden rounded-2xl bg-section shadow-soft"
            onTouchStart={(event) => { touchStartX.current = event.changedTouches[0].clientX; }}
            onTouchEnd={(event) => {
              if (touchStartX.current === null) return;
              const distance = event.changedTouches[0].clientX - touchStartX.current;
              if (Math.abs(distance) > 45) changeHeroSlide(distance < 0 ? 1 : -1);
              touchStartX.current = null;
            }}
            aria-roledescription="carousel"
            role="region"
            aria-label="Fashion collections"
          >
            <div className="relative h-[500px] overflow-hidden md:h-[460px] lg:h-[520px]">
              <AnimatePresence mode="sync" initial={false}>
                <motion.img
                  key={heroSlides[heroSlide].image}
                  src={heroSlides[heroSlide].image}
                  alt={heroSlides[heroSlide].alt}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                  onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/images/hero/Slide1.png'; }}
                />
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/10 md:bg-gradient-to-r md:from-black/65 md:via-black/35 md:to-black/5" />

              <div className="absolute inset-0 z-10 flex items-center px-6 pb-12 pt-8 sm:px-10 lg:px-16 xl:px-20">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={heroSlide} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="w-full max-w-2xl">
                    <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.23em] text-white/85 sm:text-xs">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#8B735B]" />{heroSlides[heroSlide].eyebrow}
                    </p>
                    <h1 className="hero-headline mt-5 max-w-2xl text-balance font-display text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-white drop-shadow-sm sm:text-5xl lg:text-[52px]">
                      {heroSlides[heroSlide].headline}
                    </h1>
                    <p className="mt-5 max-w-lg text-sm leading-7 text-white/90 sm:text-base sm:leading-8">
                      {heroSlides[heroSlide].description}
                    </p>
                    <div className="mt-7 flex flex-wrap gap-3">
                      {heroSlides[heroSlide].actions.map((action) => (
                        <Link key={action.label} to={action.to} className={action.primary ? 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#171717] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2B2B2B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white' : 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/70 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'}>
                          {action.label}<ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="absolute bottom-4 right-4 z-20 flex gap-2 sm:bottom-6 sm:right-6">
                <button type="button" onClick={() => changeHeroSlide(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/60 bg-black/30 text-white shadow-soft backdrop-blur-md transition hover:bg-black/50" aria-label="Previous slide"><ChevronLeftIcon className="h-5 w-5" /></button>
                <button type="button" onClick={() => changeHeroSlide(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/60 bg-black/30 text-white shadow-soft backdrop-blur-md transition hover:bg-black/50" aria-label="Next slide"><ChevronRightIcon className="h-5 w-5" /></button>
              </div>
            </div>
            <div className="absolute bottom-4 left-6 z-20 flex items-center gap-2 sm:bottom-6 sm:left-10 lg:left-16 xl:left-20" role="group" aria-label="Choose slide">
              {heroSlides.map((slide, index) => (
                <button key={slide.eyebrow} type="button" onClick={() => goToHeroSlide(index)} aria-label={`Go to slide ${index + 1}: ${slide.headline}`} aria-current={heroSlide === index ? 'true' : undefined} className={`h-2 rounded-full transition-all duration-300 ${heroSlide === index ? 'w-8 bg-[#8B735B]' : 'w-2 bg-white/65 hover:bg-white'}`} />
              ))}
            </div>
          </div>
          <div className="mt-14 lg:mt-16">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">The E-Commerce experience</p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">A more considered way to shop.</h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-gray-600">From choosing a piece to following your order, the essentials stay close at hand.</p>
            </div>
            <div className="grid overflow-hidden rounded-[1.75rem] border border-black/[0.06] bg-black/[0.06] sm:grid-cols-2 sm:gap-px xl:grid-cols-4">
              {benefits.map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex items-start gap-3.5 bg-surface p-5 lg:p-6">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-sans text-sm font-bold tracking-tight text-ink">{title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-gray-500">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Shop by category */}
      <section className="py-14 lg:py-20">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, ease: easeOut }}
            className="flex items-end justify-between gap-6"
          >
            <div>
              <p className="eyebrow">Shop by mood</p>
              <h2 className="mt-3 max-w-2xl text-balance font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
                Find your next favourite.
              </h2>
            </div>
            <Link to="/products" className="btn-ghost hidden shrink-0 pb-1 sm:inline-flex">
              All collections
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>

          {loadingCategories && <div className="mt-9 h-52 animate-pulse rounded-[2rem] bg-sand" />}
          {categoryError && <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Categories could not be loaded. <button type="button" onClick={() => refetchCategories()} className="font-bold underline">Retry</button></div>}
          {!loadingCategories && !categoryError && categories.length === 0 && <p className="mt-8 text-sm text-gray-500">No product categories are available yet.</p>}
          {!loadingCategories && !categoryError && categories.length > 0 && <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category, index) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.6, delay: index * 0.07, ease: easeOut }}
              >
                <Link
                  to={`/products?category=${category.slug}`}
                  className="group relative block aspect-[3/4] overflow-hidden rounded-[2rem] bg-sand shadow-soft"
                >
                  <img
                    src={category.image}
                    alt={`${category.name}'s collection`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-transparent" />
                  <span className="absolute left-5 top-5 font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="absolute inset-x-5 bottom-5 text-[#FFFFFF]">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">
                      {category.description}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-3">
                      <h3 className="font-display text-3xl font-semibold leading-none text-white sm:text-4xl">
                        {category.name}
                      </h3>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 backdrop-blur transition-all duration-300 group-hover:bg-[#FFFFFF] group-hover:text-ink">
                        <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>}
        </div>
      </section>

      {/* Featured products */}
      <section className="border-y border-gray-200 bg-section py-16 lg:py-24">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, ease: easeOut }}
            className="mx-auto max-w-2xl text-center"
          >
              <p className="eyebrow">Just arrived</p>
            <h2 className="mt-3 text-balance font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
              New pieces, thoughtfully chosen.
            </h2>
            <p className="mt-4 text-base leading-7 text-gray-600">
              Explore the latest additions to the collection, selected for how they look, feel and last.
            </p>
          </motion.div>

          <div className="mt-11">
            {isLoading ? (
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                {productSkeletons.slice(0, 4).map((item) => <div key={item} className="animate-pulse"><div className="aspect-[3/4] rounded-[1.75rem] bg-sand" /><div className="mt-4 h-3 w-20 rounded bg-sand" /><div className="mt-3 h-5 w-3/4 rounded bg-sand" /><div className="mt-3 h-4 w-16 rounded bg-sand" /></div>)}
              </div>
            ) : error ? (
              <div className="mx-auto max-w-2xl">
                <ErrorMessage
                  message="We couldn't load the collection right now. Please try again."
                  onRetry={refetch}
                />
              </div>
            ) : featuredProducts.length === 0 ? (
              <div className="rounded-[2rem] border border-dashed border-black/10 px-6 py-16 text-center">
                <p className="font-display text-2xl text-ink">New pieces are on their way.</p>
                <p className="mt-2 text-sm text-gray-500">Check back soon for the next edit.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-7 lg:gap-y-12">
                {featuredProducts.map((product, index) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-50px' }}
                    transition={{ duration: 0.55, delay: (index % 4) * 0.06, ease: easeOut }}
                  >
                    <ProductCard product={product} />
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-12 text-center">
            <Link to="/products" className="btn-outline">
              View all pieces
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20">
        <div className="container-custom">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div><p className="eyebrow">Loved by our customers</p><h2 className="mt-3 font-display text-4xl font-semibold text-ink sm:text-5xl">Best sellers.</h2><p className="mt-3 max-w-lg text-sm leading-7 text-gray-600">Ranked from completed paid orders, so the pieces here reflect what customers really chose.</p></div>
            <Link to="/products?sort=popularity" className="btn-ghost">Shop the collection <ArrowRightIcon className="h-4 w-4" /></Link>
          </div>
          {loadingBestSellers ? <div className="mt-9 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{productSkeletons.slice(0, 4).map((item) => <div key={item} className="animate-pulse"><div className="aspect-[3/4] rounded-[1.75rem] bg-sand" /><div className="mt-4 h-3 w-20 rounded bg-sand" /><div className="mt-3 h-5 w-3/4 rounded bg-sand" /><div className="mt-3 h-4 w-16 rounded bg-sand" /></div>)}</div> : bestSellerError ? <div className="mt-8"><ErrorMessage message="We could not load best sellers right now." onRetry={refetchBestSellers} /></div> : bestSellers.length ? <div className="mt-9 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{bestSellers.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <div className="mt-8 rounded-[1.75rem] border border-dashed border-black/10 px-6 py-10 text-center text-sm text-gray-500">Best sellers will appear here after customers place paid orders.</div>}
        </div>
      </section>

      <section className="py-14 lg:py-20">
        <div className="container-custom">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">A closer look</p>
              <h2 className="mt-3 font-display text-4xl font-semibold text-ink sm:text-5xl">Trending collections.</h2>
            </div>
            <Link to="/products" className="btn-ghost">Explore the shop <ArrowRightIcon className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
          {categories.length ? (
            <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {categories.slice(0, 3).map((category, index) => (
                <Link key={category.slug} to={`/products?category=${category.slug}`} className={`group relative block overflow-hidden rounded-[2rem] bg-sand ${categories.length === 1 ? 'aspect-[16/8] md:col-span-2 xl:col-span-3' : 'aspect-[4/3]'}`}>
                  <img src={category.image} alt={`${category.name} fashion collection`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" onError={(event) => { event.currentTarget.src = 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1000&q=85'; }} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white sm:inset-x-7 sm:bottom-7">
                    <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">Collection {String(index + 1).padStart(2, '0')}</p><h3 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{category.name}</h3></div>
                    <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/50 bg-white/10 px-4 py-2.5 text-xs font-semibold backdrop-blur-sm transition group-hover:bg-white group-hover:text-ink">Shop collection <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" /></span>
                  </div>
                </Link>
              ))}
            </div>
          ) : <p className="mt-8 text-sm text-gray-500">Collections will appear when products are available.</p>}
        </div>
      </section>

      <section className="container-custom pb-14 lg:pb-20">
        <div className="relative isolate min-h-[320px] overflow-hidden rounded-[2rem] bg-section sm:min-h-[360px] sm:rounded-[2.25rem]">
          <img src="/images/hero/Slide4.png" alt="Models and a curated seasonal fashion collection" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-center" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-black/5" />
          <div className="relative flex min-h-[320px] items-center px-6 py-12 text-white sm:min-h-[360px] sm:px-12 lg:px-16">
            <div className="max-w-xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#8B735B]">The seasonal edit</p>
              <h2 className="mt-3 font-display text-4xl font-semibold italic leading-tight sm:text-5xl">Find the pieces that feel like yours.</h2>
              <p className="mt-4 max-w-md text-sm leading-7 text-white/85">Explore clothing and accessories selected for everyday expression.</p>
              <Link to="/products" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#171717] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#8B735B]">Explore E-Commerce <ArrowRightIcon className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
