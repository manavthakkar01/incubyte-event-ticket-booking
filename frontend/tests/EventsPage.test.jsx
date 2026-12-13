import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventsPage } from '../src/pages/EventsPage';
import * as eventService from '../src/services/eventService';
import { makeEvent, renderWithProviders } from './testUtils';

vi.mock('../src/services/eventService');

const renderPage = (route = '/events') =>
  renderWithProviders(<EventsPage />, { route, path: '/events' });

describe('EventsPage', () => {
  beforeEach(() => {
    eventService.searchEvents.mockResolvedValue([
      makeEvent({ id: 'e1', name: 'Rock Night' }),
      makeEvent({
        id: 'e2',
        name: 'JS Conf',
        category: 'CONFERENCE',
        isSoldOut: true,
        availableSeats: 0,
      }),
    ]);
  });

  it('shows a loading state and then lists the events', async () => {
    renderPage();

    expect(screen.getByTestId('events-loading')).toBeInTheDocument();
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('JS Conf')).toBeInTheDocument();
    expect(screen.getByText('2 events found')).toBeInTheDocument();
  });

  it('enables Book for available events and disables it for sold-out ones', async () => {
    renderPage();

    expect(
      await screen.findByRole('link', { name: 'Book tickets for Rock Night' }),
    ).toHaveAttribute('href', '/events/e1');
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('sends the chosen filters to the API and stores them in the URL', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Rock Night');

    await user.type(screen.getByLabelText('Event name'), 'rock');
    await user.type(screen.getByLabelText('Venue'), 'arena');
    await user.selectOptions(screen.getByLabelText('Category'), 'CONCERT');
    await user.type(screen.getByLabelText('Min price (₹)'), '100');
    await user.type(screen.getByLabelText('Max price (₹)'), '900');
    // Native date pickers are not typeable in jsdom, so set the value directly.
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2030-01-01' } });
    fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2030-01-31' } });
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() =>
      expect(eventService.searchEvents).toHaveBeenLastCalledWith({
        q: 'rock',
        venue: 'arena',
        category: 'CONCERT',
        from: '2030-01-01',
        to: '2030-01-31',
        minPrice: '100',
        maxPrice: '900',
      }),
    );
    expect(screen.getByTestId('location')).toHaveTextContent('category=CONCERT');
  });

  it('reads initial filters from the URL (e.g. a category link on the home page)', async () => {
    renderPage('/events?category=SPORTS');

    await waitFor(() =>
      expect(eventService.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'SPORTS' }),
      ),
    );
    expect(screen.getByLabelText('Category')).toHaveValue('SPORTS');
  });

  it('blocks an inverted price range without calling the API', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Rock Night');
    eventService.searchEvents.mockClear();

    await user.type(screen.getByLabelText('Min price (₹)'), '900');
    await user.type(screen.getByLabelText('Max price (₹)'), '100');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Minimum price cannot be greater than maximum price',
    );
    expect(eventService.searchEvents).not.toHaveBeenCalled();
  });

  it('shows an empty state when nothing matches', async () => {
    eventService.searchEvents.mockResolvedValue([]);
    renderPage('/events?q=zzz');

    expect(await screen.findByText('No events match your search')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear all filters' })).toBeInTheDocument();
  });

  it('shows an error state with a working retry button', async () => {
    const user = userEvent.setup();
    eventService.searchEvents.mockRejectedValueOnce({ request: {} });
    renderPage();

    expect(await screen.findByText(/cannot reach the server/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
  });
});
