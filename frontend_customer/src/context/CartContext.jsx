import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);

  // Load cart from localStorage on initial render
  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch (error) {
        console.error('Error loading cart:', error);
      }
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product, options = {}) => {
    if (options.openDrawer !== false) setCartOpen(true);
    setCartItems(prevItems => {
      // Find existing item with same ID, color, and size
      const existingItemIndex = prevItems.findIndex(item => 
        item.id === product.id && 
        item.selectedColor === product.selectedColor && 
        item.selectedSize === product.selectedSize
      );

      if (existingItemIndex >= 0) {
        // Update quantity of existing item
        const updatedItems = [...prevItems];
        const newQuantity = updatedItems[existingItemIndex].quantity + (product.quantity || 1);
        
        // Check stock limit (if available)
        if (product.stock_quantity && newQuantity > product.stock_quantity) {
          toast.error(`Only ${product.stock_quantity} items available`);
          return prevItems;
        }
        
        updatedItems[existingItemIndex].quantity = newQuantity;
        toast.success('Product added to cart successfully');
        return updatedItems;
      } else {
        // Add new item
        toast.success('Product added to cart successfully');
        return [...prevItems, { ...product, quantity: product.quantity || 1 }];
      }
    });
  };

  const removeFromCart = (productId, color, size) => {
    setCartItems(prevItems => 
      prevItems.filter(item => 
        !(item.id === productId && 
          item.selectedColor === color && 
          item.selectedSize === size)
      )
    );
    toast.success('Item removed from cart');
  };

  const updateQuantity = (productId, color, size, newQuantity) => {
    if (newQuantity < 1) return;
    
    setCartItems(prevItems => {
      const item = prevItems.find(item => 
        item.id === productId && 
        item.selectedColor === color && 
        item.selectedSize === size
      );
      
      // Check stock limit (if available)
      if (item?.stock_quantity && newQuantity > item.stock_quantity) {
        toast.error(`Only ${item.stock_quantity} items available`);
        return prevItems;
      }
      
      return prevItems.map(item =>
        item.id === productId && 
        item.selectedColor === color && 
        item.selectedSize === size
          ? { ...item, quantity: newQuantity }
          : item
      );
    });
  };

  const clearCart = useCallback(() => {
    setCartItems([]);
    localStorage.removeItem('cart');
    toast.success('Cart cleared');
  }, []);

  const getCartTotal = () => {
    return cartItems.reduce((total, item) => {
      const price = item.final_price || item.price || 0;
      return total + (price * item.quantity);
    }, 0);
  };

  const getCartCount = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  };

  const getItemCount = (productId, color, size) => {
    const item = cartItems.find(item => 
      item.id === productId && 
      item.selectedColor === color && 
      item.selectedSize === size
    );
    return item?.quantity || 0;
  };

  const value = {
    cartItems,
    cartOpen,
    closeCart: () => setCartOpen(false),
    openCart: () => setCartOpen(true),
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartTotal,
    getCartCount,
    getItemCount
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};
