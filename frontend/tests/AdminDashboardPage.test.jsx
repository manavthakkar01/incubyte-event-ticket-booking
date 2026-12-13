import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminDashboardPage } from '../src/pages/AdminDashboardPage';
import * as adminService from '../src/services/adminService';
import * as eventService from '../src/services/eventService';
import { adminUser, buildAuth, makeEvent, renderWithProviders } from './testUtils';

vi.mock('../src/services/adminService');
vi.mock('../src/services/eventService');

const stats = {
  totals: {
    events: 1,
    upcomingEvents: 1,
    seatsAvailable: 20,
    ticketsSold: 5,
    confirmedBookings: 2,
    revenue: 2500,
  },
  events: [{ ...makeEvent(), ticketsSold: 5, confirmedBookings: 2, revenue: 2500 }],
};

const renderPage = () => {
  adminService.getAdminStats.mockResolvedValue(stats);
  return renderWithProviders(<AdminDashboardPage />, {
    auth: buildAuth(adminUser),
    route: '/admin',
    path: '/admin',
  });
};

describe('AdminDashboardPage', () => {
  it('shows statistics and the event table', async () => {
    renderPage();

    const statistics = await screen.findByRole('region', { name: 'Statistics' });
    expect(within(statistics).getByText('Tickets sold')).toBeInTheDocument();
    expect(within(statistics).getByText('5')).toBeInTheDocument();
    expect(within(statistics).getByText('₹2,500.00')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: /rock night/i })).toBeInTheDocument();
  });

  it('creates an event from the form', async () => {
    const user = userEvent.setup();
    eventService.createEvent.mockResolvedValue(makeEvent({ id: 'new' }));
    renderPage();
    await user.click(await screen.findByRole('button', { name: '+ New event' }));

    const dialog = screen.getByRole('dialog', { name: 'Create event' });
    await user.type(within(dialog).getByLabelText('Event code'), 'jazz-27');
    await user.selectOptions(within(dialog).getByLabelText('Category'), 'CONCERT');
    await user.type(within(dialog).getByLabelText('Event name'), 'Jazz Night');
    await user.type(within(dialog).getByLabelText('Venue'), 'Blue Note');
    fireEvent.change(within(dialog).getByLabelText('Date and time'), {
      target: { value: '2099-05-01T19:30' },
    });
    await user.type(within(dialog).getByLabelText('Ticket price (₹)'), '750');
    await user.type(within(dialog).getByLabelText('Available seats'), '120');
    await user.click(within(dialog).getByRole('button', { name: 'Create event' }));

    await waitFor(() => expect(eventService.createEvent).toHaveBeenCalledTimes(1));
    expect(eventService.createEvent.mock.calls[0][0]).toMatchObject({
      code: 'JAZZ-27',
      name: 'Jazz Night',
      venue: 'Blue Note',
      category: 'CONCERT',
      ticketPrice: 750,
      availableSeats: 120,
    });
    expect(await screen.findByText('Event "Jazz Night" created')).toBeInTheDocument();
    expect(adminService.getAdminStats).toHaveBeenCalledTimes(2);
  });

  it('validates the event form before submitting', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: '+ New event' }));

    const dialog = screen.getByRole('dialog', { name: 'Create event' });
    await user.type(within(dialog).getByLabelText('Event code'), 'x!');
    await user.click(within(dialog).getByRole('button', { name: 'Create event' }));

    expect(within(dialog).getByText('Use 3-20 letters, numbers or hyphens')).toBeInTheDocument();
    expect(within(dialog).getByText('Date and time are required')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Enter a whole number of seats (0 or more)'),
    ).toBeInTheDocument();
    expect(eventService.createEvent).not.toHaveBeenCalled();
  });

  it('keeps the form open and shows the API error for a duplicate code', async () => {
    const user = userEvent.setup();
    eventService.updateEvent.mockRejectedValue({
      response: {
        status: 409,
        data: { error: { message: 'An event with code "TAKEN" already exists' } },
      },
    });
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Edit Rock Night' }));

    const dialog = screen.getByRole('dialog', { name: 'Edit Rock Night' });
    const code = within(dialog).getByLabelText('Event code');
    await user.clear(code);
    await user.type(code, 'TAKEN');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('already exists');
    expect(eventService.updateEvent).toHaveBeenCalledWith(
      'e1',
      expect.objectContaining({ code: 'TAKEN' }),
    );
    expect(screen.getByRole('dialog', { name: 'Edit Rock Night' })).toBeInTheDocument();
  });

  it('adds seats to an event', async () => {
    const user = userEvent.setup();
    eventService.addSeats.mockResolvedValue(makeEvent({ availableSeats: 70 }));
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }));

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Seats to add'), '50');
    await user.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    await waitFor(() => expect(eventService.addSeats).toHaveBeenCalledWith('e1', 50));
  });

  it('rejects adding zero seats', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }));

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Seats to add'), '0');
    await user.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(within(dialog).getByText('Enter a whole number of at least 1')).toBeInTheDocument();
    expect(eventService.addSeats).not.toHaveBeenCalled();
  });

  it('deletes an event after confirmation', async () => {
    const user = userEvent.setup();
    eventService.deleteEvent.mockResolvedValue();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Delete Rock Night' }));

    await user.click(screen.getByRole('button', { name: 'Delete event' }));

    await waitFor(() => expect(eventService.deleteEvent).toHaveBeenCalledWith('e1'));
    expect(await screen.findByText('Event deleted')).toBeInTheDocument();
  });
});
