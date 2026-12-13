import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MyBookingsPage } from '../src/pages/MyBookingsPage';
import * as bookingService from '../src/services/bookingService';
import { buildAuth, makeBooking, makeEvent, regularUser, renderWithProviders } from './testUtils';

vi.mock('../src/services/bookingService');

const renderPage = () =>
  renderWithProviders(<MyBookingsPage />, {
    auth: buildAuth(regularUser),
    route: '/bookings',
    path: '/bookings',
  });

const active = makeBooking({
  id: 'b1',
  tickets: 2,
  totalPrice: 1000,
  event: makeEvent({ name: 'Rock Night' }),
});
const cancelled = makeBooking({
  id: 'b2',
  status: 'CANCELLED',
  canCancel: false,
  cancelledAt: new Date().toISOString(),
  event: makeEvent({ id: 'e2', name: 'Jazz Evening' }),
});

describe('MyBookingsPage', () => {
  it('lists bookings with tickets, total and status', async () => {
    bookingService.getMyBookings.mockResolvedValue([active, cancelled]);
    renderPage();

    const rockRow = (await screen.findByRole('link', { name: 'Rock Night' })).closest('li');
    expect(within(rockRow).getByText('Confirmed')).toBeInTheDocument();
    expect(within(rockRow).getByText('2')).toBeInTheDocument();
    expect(within(rockRow).getByText('₹1,000.00')).toBeInTheDocument();

    const jazzRow = screen.getByRole('link', { name: 'Jazz Evening' }).closest('li');
    expect(within(jazzRow).getByText('Cancelled')).toBeInTheDocument();
    expect(screen.getByText('2 bookings · 1 active')).toBeInTheDocument();
  });

  it('only offers Cancel on bookings that can still be cancelled', async () => {
    bookingService.getMyBookings.mockResolvedValue([active, cancelled]);
    renderPage();
    await screen.findByRole('link', { name: 'Rock Night' });

    expect(
      screen.getByRole('button', { name: 'Cancel booking for Rock Night' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cancel booking for Jazz Evening' }),
    ).not.toBeInTheDocument();
  });

  it('asks for confirmation and does nothing if the user keeps the booking', async () => {
    const user = userEvent.setup();
    bookingService.getMyBookings.mockResolvedValue([active]);
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Cancel booking for Rock Night' }));
    expect(screen.getByRole('dialog', { name: 'Cancel this booking?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Keep booking' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(bookingService.cancelBooking).not.toHaveBeenCalled();
  });

  it('cancels after confirmation and updates the booking status', async () => {
    const user = userEvent.setup();
    bookingService.getMyBookings.mockResolvedValue([active]);
    bookingService.cancelBooking.mockResolvedValue({
      ...active,
      status: 'CANCELLED',
      canCancel: false,
      cancelledAt: new Date().toISOString(),
    });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Cancel booking for Rock Night' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel booking' }));

    expect(bookingService.cancelBooking).toHaveBeenCalledWith('b1');
    expect(await screen.findByText(/booking cancelled/i)).toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cancel booking for Rock Night' }),
    ).not.toBeInTheDocument();
  });

  it('shows the server error if cancellation is rejected', async () => {
    const user = userEvent.setup();
    bookingService.getMyBookings.mockResolvedValue([active]);
    bookingService.cancelBooking.mockRejectedValue({
      response: {
        status: 409,
        data: {
          error: { message: 'This event has already started, so it can no longer be cancelled' },
        },
      },
    });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Cancel booking for Rock Night' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel booking' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('already started');
  });

  it('shows an empty state when there are no bookings', async () => {
    bookingService.getMyBookings.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
  });

  it('shows an error state when bookings cannot be loaded', async () => {
    bookingService.getMyBookings.mockRejectedValue({
      response: {
        status: 500,
        data: { error: { message: 'Something went wrong. Please try again.' } },
      },
    });
    renderPage();

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
