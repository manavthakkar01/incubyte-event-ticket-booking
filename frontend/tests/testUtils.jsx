import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthContext } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';

export const regularUser = {
  id: 'u1',
  name: 'Asha Patel',
  email: 'asha@example.com',
  role: 'USER',
};
export const adminUser = { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' };

export const buildAuth = (user = null, overrides = {}) => ({
  user,
  status: 'ready',
  isAuthenticated: Boolean(user),
  isAdmin: user?.role === 'ADMIN',
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  ...overrides,
});

/** Renders the current pathname so tests can assert on navigation. */
function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

/**
 * Renders `ui` inside the app's providers with a fake auth state.
 * `path` is the route pattern (e.g. /events/:id), `route` the URL to open.
 */
export function renderWithProviders(ui, { auth = buildAuth(), route = '/', path = '*' } = {}) {
  return {
    auth,
    ...render(
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <AuthContext.Provider value={auth}>
            <Routes>
              <Route path={path} element={ui} />
              {path !== '*' && <Route path="*" element={null} />}
            </Routes>
            <LocationProbe />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>,
    ),
  };
}

export const makeEvent = (overrides = {}) => ({
  id: 'e1',
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Arena Mumbai',
  category: 'CONCERT',
  startsAt: new Date(Date.now() + 5 * 86400000).toISOString(),
  ticketPrice: 500,
  availableSeats: 20,
  hasStarted: false,
  isSoldOut: false,
  ...overrides,
});

export const makeBooking = (overrides = {}) => ({
  id: 'b1',
  tickets: 2,
  unitPrice: 500,
  totalPrice: 1000,
  status: 'CONFIRMED',
  bookedAt: new Date().toISOString(),
  cancelledAt: null,
  canCancel: true,
  event: makeEvent(),
  ...overrides,
});
