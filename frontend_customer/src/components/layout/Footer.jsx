import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { newsletterAPI } from '../../services/api';
import {
  ArrowPathIcon,
  ShieldCheckIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const promise = [
    { icon: TruckIcon, label: 'Delivery choices and fees shown at checkout' },
    { icon: ArrowPathIcon, label: 'Order history available in your account' },
    { icon: ShieldCheckIcon, label: 'Secure checkout through the configured payment flow' },
  ];

  const handleSubscribe = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await newsletterAPI.subscribe(email.trim());
      setSubscribed(true);
      setEmail('');
      toast.success('Your email has been saved. Newsletter delivery is not configured yet.');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not save your email. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="mt-24 bg-ink text-[#FFFFFF]">
      <div className="container-custom py-14 lg:py-16">
        <div className="grid gap-10 border-b border-white/10 pb-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center" aria-label="E-Commerce home">
              <img src="/ecommerce-logo.png" alt="E-Commerce" className="h-[88px] w-[88px] object-contain" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#FFFFFF]/60">
              Considered pieces for an intentional wardrobe. Fewer, better things — chosen to be worn, loved and kept.
            </p>
            <form onSubmit={handleSubscribe} className="mt-6 max-w-md">
              <label htmlFor="newsletter-email" className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFFFFF]/60">Notes from E-Commerce</label>
              <div className="flex gap-2">
                <input id="newsletter-email" type="email" required maxLength={254} value={email} onChange={(event) => { setEmail(event.target.value); setSubscribed(false); }} placeholder="Your email address" className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-primary-300" />
                <button type="submit" disabled={submitting} className="rounded-full bg-primary-500 px-5 py-3 text-xs font-semibold text-white transition hover:bg-primary-400 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Saving…' : subscribed ? 'Saved' : 'Sign up'}</button>
              </div>
              <p className="mt-2 text-[11px] text-[#FFFFFF]/45">{subscribed ? 'Email saved. Mailing service is not connected yet.' : 'Occasional collection updates. Email delivery is not configured yet.'}</p>
            </form>
          </div>

          <div className="md:col-span-2 md:col-start-7">
            <h4 className="font-sans text-[10px] font-bold uppercase tracking-[0.24em] text-[#FFFFFF]/45">
              Explore
            </h4>
            <ul className="mt-5 space-y-3 text-sm">
              <li>
                <Link to="/products" className="text-[#FFFFFF]/75 transition-colors hover:text-[#FFFFFF]">
                  Shop all
                </Link>
              </li>
              <li>
                <Link to="/products?category=women" className="text-[#FFFFFF]/75 transition-colors hover:text-[#FFFFFF]">
                  Women
                </Link>
              </li>
              <li>
                <Link to="/products?category=men" className="text-[#FFFFFF]/75 transition-colors hover:text-[#FFFFFF]">
                  Men
                </Link>
              </li>
              <li>
                <Link to="/products?category=accessories" className="text-[#FFFFFF]/75 transition-colors hover:text-[#FFFFFF]">
                  Accessories
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="font-sans text-[10px] font-bold uppercase tracking-[0.24em] text-[#FFFFFF]/45">
              Your space
            </h4>
            <ul className="mt-5 space-y-3 text-sm">
              <li>
                <Link to="/cart" className="text-[#FFFFFF]/75 transition-colors hover:text-[#FFFFFF]">
                  Shopping bag
                </Link>
              </li>
              <li>
                <Link to="/profile" className="text-[#FFFFFF]/75 transition-colors hover:text-[#FFFFFF]">
                  My account
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-[#FFFFFF]/75 transition-colors hover:text-[#FFFFFF]">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-[#FFFFFF]/75 transition-colors hover:text-[#FFFFFF]">
                  Create account
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-sans text-[10px] font-bold uppercase tracking-[0.24em] text-[#FFFFFF]/45">
              The E-Commerce promise
            </h4>
            <ul className="mt-5 space-y-4">
              {promise.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-start gap-3 text-xs leading-relaxed text-[#FFFFFF]/70">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary-400" aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-7 text-xs text-[#FFFFFF]/45 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} E-Commerce. All rights reserved.</p>
          <p className="uppercase tracking-[0.18em]">Designed for considered living</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
