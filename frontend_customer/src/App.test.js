import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { CartProvider, useCart } from './context/CartContext';

const CartProbe = () => {
  const { addToCart, cartItems, getCartCount } = useCart();
  const product = { id: 15, name: 'Test blouse', final_price: 35, stock_quantity: 8, selectedColor: 'Black', selectedSize: 'M' };
  return (
    <div>
      <button onClick={() => addToCart(product, { openDrawer: false })}>Add selected product</button>
      <output data-testid="cart-count">{getCartCount()}</output>
      <output data-testid="cart-lines">{cartItems.length}</output>
      <output data-testid="line-quantity">{cartItems[0]?.quantity || 0}</output>
      <output data-testid="variant">{cartItems[0]?.selectedColor}/{cartItems[0]?.selectedSize}</output>
    </div>
  );
};

beforeEach(() => localStorage.removeItem('cart'));

test('adds a selected product variant, merges duplicate adds, and persists the cart', () => {
  render(<CartProvider><CartProbe /></CartProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Add selected product' }));
  fireEvent.click(screen.getByRole('button', { name: 'Add selected product' }));
  expect(screen.getByTestId('cart-count').textContent).toBe('2');
  expect(screen.getByTestId('cart-lines').textContent).toBe('1');
  expect(screen.getByTestId('line-quantity').textContent).toBe('2');
  expect(screen.getByTestId('variant').textContent).toBe('Black/M');
  expect(JSON.parse(localStorage.getItem('cart'))[0].quantity).toBe(2);
});
