import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { wishlistAPI } from '../services/api';

const WishlistContext = createContext(null);
const STORAGE_KEY = 'aura-wishlist';

export const useWishlist = () => {
  const value = useContext(WishlistContext);
  if (!value) throw new Error('useWishlist must be used within WishlistProvider');
  return value;
};

export const WishlistProvider = ({ children }) => {
  const { user, loading } = useAuth();
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
    catch { return []; }
  });

  useEffect(() => {
    if (loading) return;
    if (!user) return;
    const guestItems = items;
    wishlistAPI.list().then(async ({ data }) => {
      const merged = new Map((Array.isArray(data) ? data : []).map((item) => [item.product_id, { ...item, id: item.product_id }]));
      for (const item of guestItems) {
        if (item.id && !merged.has(item.id)) {
          await wishlistAPI.add(item.id);
          merged.set(item.id, item);
        }
      }
      setItems([...merged.values()]);
    }).catch((error) => console.error('Could not load wishlist', { status: error.response?.status, code: error.code }));
    // Merge a guest list once when the authenticated user becomes available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, loading]);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }, [items]);

  const hasItem = useCallback((productId) => items.some((item) => Number(item.id || item.product_id) === Number(productId)), [items]);
  const toggleItem = useCallback(async (product) => {
    const productId = Number(product.id);
    const wasSaved = items.some((item) => Number(item.id || item.product_id) === productId);
    const previous = items;
    const next = wasSaved
      ? items.filter((item) => Number(item.id || item.product_id) !== productId)
      : [...items, { ...product, id: productId }];
    setItems(next);
    if (!user) {
      toast.success(wasSaved ? 'Removed from saved pieces' : 'Saved for later');
      return;
    }
    try {
      if (wasSaved) await wishlistAPI.remove(productId);
      else await wishlistAPI.add(productId);
      toast.success(wasSaved ? 'Removed from saved pieces' : 'Saved for later');
    } catch (error) {
      setItems(previous);
      toast.error(error.response?.data?.detail || 'Could not update your saved pieces');
    }
  }, [items, user]);

  const value = useMemo(() => ({ items, hasItem, toggleItem }), [items, hasItem, toggleItem]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};
