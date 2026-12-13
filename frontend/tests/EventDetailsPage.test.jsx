import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventDetailsPage } from '../src/pages/EventDetailsPage';
import * as eventService from '../src/services/eventService';
import { buildAuth, makeBooking, makeEvent, regularUser, renderWithProviders } from './testUtils';

vi.mock('../src/services/eventService');

const renderDetails = ({ event = makeEvent(), user = regularUser } = {}) => {
  eventService.getEvent.mockResolvedValue(event);
  return renderWithProviders(<EventDetailsPage />, {
    auth: buildAuth(user),
    route: `/events/${event.id}`,
    path: '/events/:id',
  });
};

const bookButton = () => screen.getByRole('button', { name: /^book \d+ tickets?$/i });

describe('EventDetailsPage', () => {
  it('shows the event information', async () => {
    renderDetails();

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('Arena Mumbai')).toBeInTheDocument();
    expect(screen.getByText('20 seats left')).toBeInTheDocument();
  });

  it('updates the total as the ticket quantity changes', async () => {
    const user = userEvent.setup();
    renderDetails({ event: makeEvent({ ticketPrice: 499.5 }) });
    await screen.findByRole('heading', { name: 'Rock Night' });

    expect(screen.getByTestId('booking-total')).toHaveTextContent('499.50');
    await user.click(screen.getByRole('button', { name: 'Increase tickets' }));
    await user.click(screen.getByRole('button', { name: 'Increase tickets' }));

    expect(screen.getByLabelText('Number of tickets')).toHaveValue(3);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('1,498.50');
    expect(bookButton()).toHaveTextContent('Book 3 tickets');
  });

  it('does not let the quantity go below 1 or above the available seats', async () => {
    const user = userEvent.setup();
    renderDetails({ event: makeEvent({ availableSeats: 2 }) });
    await screen.findByRole('heading', { name: 'Rock Night' });

    expect(screen.getByRole('button', { name: 'Decrease tickets' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Increase tickets' }));
    expect(screen.getByRole('button', { name: 'Increase tickets' })).toBeDisabled();
  });

  it('books the selected number of tickets and confirms the booking', async () => {
    const user = userEvent.setup();
    eventService.bookTickets.mockResolvedValue(makeBooking({ tickets: 2, totalPrice: 1000 }));
    renderDetails();
    await screen.findByRole('heading', { name: 'Rock Night' });

    await user.click(screen.getByRole('button', { name: 'Increase tickets' }));
    await user.click(bookButton());

    expect(eventService.bookTickets).toHaveBeenCalledWith('e1', 2);
    expect(await screen.findByText(/booked 2 tickets for rock night/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View my bookings' })).toHaveAttribute(
      'href',
      '/bookings',
    );
    await waitFor(() => expect(eventService.getEvent).toHaveBeenCalledTimes(2));
  });

  it('shows the server message when booking fails', async () => {
    const user = userEvent.setup();
    eventService.bookTickets.mockRejectedValue({
      response: {
        status: 409,
        data: { error: { message: 'Only 1 seat(s) are available for this event' } },
      },
    });
    renderDetails();
    await screen.findByRole('heading', { name: 'Rock Night' });

    await user.click(bookButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Only 1 seat(s) are available for this event',
    );
  });

  it('disables booking for visitors who are not logged in', async () => {
    renderDetails({ user: null });
    await screen.findByRole('heading', { name: 'Rock Night' });

    expect(bookButton()).toBeDisabled();
    expect(screen.getByText(/log in to book tickets/i)).toBeInTheDocument();
  });

  it('disables booking when the event is sold out', async () => {
    renderDetails({ event: makeEvent({ availableSeats: 0, isSoldOut: true }) });
    await screen.findByRole('heading', { name: 'Rock Night' });

    expect(bookButton()).toBeDisabled();
    expect(screen.getByText('This event is sold out.')).toBeInTheDocument();
  });

  it('disables booking when the event has already started', async () => {
    renderDetails({ event: makeEvent({ hasStarted: true }) });
    await screen.findByRole('heading', { name: 'Rock Night' });

    expect(bookButton()).toBeDisabled();
    expect(screen.getByText('This event has already started.')).toBeInTheDocument();
  });

  it('shows an error state when the event cannot be loaded', async () => {
    eventService.getEvent.mockRejectedValue({
      response: { status: 404, data: { error: { message: 'Event not found' } } },
    });
    renderWithProviders(<EventDetailsPage />, { route: '/events/missing', path: '/events/:id' });

    expect(await screen.findByText('Event not found')).toBeInTheDocument();
  });
});
