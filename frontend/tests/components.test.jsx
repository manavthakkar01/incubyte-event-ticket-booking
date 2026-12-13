import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EventCard } from '../src/components/EventCard';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import { buildAuth, makeEvent, regularUser, renderWithProviders } from './testUtils';

describe('EventCard', () => {
  it('shows the key event details and a Book link', () => {
    renderWithProviders(<EventCard event={makeEvent({ ticketPrice: 1500 })} />);

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText(/arena mumbai/i)).toBeInTheDocument();
    expect(screen.getByText('₹1,500.00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book tickets for Rock Night' })).toBeInTheDocument();
  });

  it('labels free events', () => {
    renderWithProviders(<EventCard event={makeEvent({ ticketPrice: 0 })} />);

    expect(screen.getByText('Free')).toBeInTheDocument();
  });

  it('warns when only a few seats are left', () => {
    renderWithProviders(<EventCard event={makeEvent({ availableSeats: 3 })} />);

    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  });
});

describe('ProtectedRoute', () => {
  it('redirects visitors to the login page', () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>Secret</p>
      </ProtectedRoute>,
      { route: '/bookings', path: '/bookings' },
    );

    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/login');
  });

  it('shows a loading indicator while the session is being restored', () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>Secret</p>
      </ProtectedRoute>,
      { auth: buildAuth(null, { status: 'loading' }), route: '/bookings', path: '/bookings' },
    );

    expect(screen.getByText('Checking your session…')).toBeInTheDocument();
  });

  it('blocks a normal user from admin pages', () => {
    renderWithProviders(
      <ProtectedRoute roles={['ADMIN']}>
        <p>Admin area</p>
      </ProtectedRoute>,
      { auth: buildAuth(regularUser), route: '/admin', path: '/admin' },
    );

    expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
    expect(screen.getByText("You don't have access to this page")).toBeInTheDocument();
  });

  it('renders the page for an allowed user', () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>Secret</p>
      </ProtectedRoute>,
      { auth: buildAuth(regularUser), route: '/bookings', path: '/bookings' },
    );

    expect(screen.getByText('Secret')).toBeInTheDocument();
  });
});
