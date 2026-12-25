import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

jest.mock('./context/AuthContext', () => ({
  useAuth: () => ({ loading: false, authenticated: false, user: null, checkAuth: jest.fn() }),
}));
jest.mock('./services/auth', () => ({ login: jest.fn() }));
jest.mock('./services/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), delete: jest.fn() },
  authAPI: { login: jest.fn(), getMe: jest.fn() },
  productsAPI: { getAll: jest.fn(), getById: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
  ordersAPI: { getAll: jest.fn(), getById: jest.fn(), updateStatus: jest.fn(), verifyPayment: jest.fn() },
  usersAPI: { getAll: jest.fn(), create: jest.fn(), getById: jest.fn(), update: jest.fn(), delete: jest.fn() },
  dashboardAPI: { getStats: jest.fn(), getRecentOrders: jest.fn(), getTopProducts: jest.fn(), getSalesOverview: jest.fn() },
}));

import App from './App';

global.IS_REACT_ACT_ENVIRONMENT = true;

test('redirects unauthenticated admin visitors to the login form', () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() => root.render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>));
  expect(container.textContent).toContain('Email Address');
  act(() => root.unmount());
});
