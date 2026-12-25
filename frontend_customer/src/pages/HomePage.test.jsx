import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HomePage from './HomePage';

jest.mock('../services/productService', () => ({
  productService: {
    getCategories: jest.fn().mockResolvedValue([]),
    getProducts: jest.fn().mockResolvedValue([]),
    getBestSellers: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('../components/common/ProductCard', () => () => <div />);
jest.mock('react-query', () => ({ useQuery: () => ({ data: [] }) }));

jest.mock('framer-motion', () => {
  const React = jest.requireActual('react');
  const motionProps = new Set(['initial', 'animate', 'exit', 'transition', 'whileInView', 'viewport', 'variants', 'custom']);
  const element = (tag) => React.forwardRef(({ children, ...props }, ref) => {
    const safeProps = Object.fromEntries(Object.entries(props).filter(([key]) => !motionProps.has(key)));
    return React.createElement(tag, { ...safeProps, ref }, children);
  });
  return {
    AnimatePresence: ({ children }) => children,
    motion: { div: element('div'), img: element('img') },
  };
});

const renderHome = () => {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <HomePage />
    </MemoryRouter>
  );
};

describe('Homepage fashion hero slideshow', () => {
  afterEach(() => jest.useRealTimers());

  test('next, previous, and slide indicators select the requested slide', () => {
    renderHome();

    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(screen.getByRole('button', { name: /Go to slide 2:/ })).toHaveAttribute('aria-current', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(screen.getByRole('button', { name: /Go to slide 1:/ })).toHaveAttribute('aria-current', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Go to slide 4:/ }));
    expect(screen.getByRole('button', { name: /Go to slide 4:/ })).toHaveAttribute('aria-current', 'true');
  });

  test('manual navigation remains selected without automatic movement', () => {
    jest.useFakeTimers();
    renderHome();

    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    act(() => jest.advanceTimersByTime(15000));
    expect(screen.getByRole('button', { name: /Go to slide 2:/ })).toHaveAttribute('aria-current', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Go to slide 4:/ }));
    act(() => jest.advanceTimersByTime(15000));
    expect(screen.getByRole('button', { name: /Go to slide 4:/ })).toHaveAttribute('aria-current', 'true');
  });
});
