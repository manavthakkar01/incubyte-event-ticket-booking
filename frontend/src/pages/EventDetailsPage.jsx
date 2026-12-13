import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { PageLoader, Spinner } from '../components/Spinner';
import { ErrorState } from '../components/StateViews';
import { SeatBadge } from '../components/StatusBadge';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { bookTickets, getEvent } from '../services/eventService';
import { getCategory } from '../utils/categories';
import { formatCurrency, formatDateTime, multiplyMoney } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

/** Why booking is not possible right now, or null when it is. */
const bookingBlocker = (event, isAuthenticated) => {
  if (event.hasStarted) return 'This event has already started.';
  if (event.isSoldOut) return 'This event is sold out.';
  if (!isAuthenticated) return 'Log in to book tickets.';
  return null;
};

function QuantitySelector({ value, max, onChange, disabled }) {
  const clamp = (n) => Math.min(Math.max(n, 1), Math.max(max, 1));
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="btn-secondary size-11 p-0 text-lg"
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= 1}
        aria-label="Decrease tickets"
      >
        −
      </button>
      <label htmlFor="ticket-count" className="sr-only">
        Number of tickets
      </label>
      <input
        id="ticket-count"
        type="number"
        min="1"
        max={max}
        step="1"
        inputMode="numeric"
        className="input w-20 text-center text-lg font-semibold"
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const parsed = Number.parseInt(e.target.value, 10);
          onChange(Number.isNaN(parsed) ? 1 : clamp(parsed));
        }}
      />
      <button
        type="button"
        className="btn-secondary size-11 p-0 text-lg"
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase tickets"
      >
        +
      </button>
    </div>
  );
}

function BookingPanel({ event, onBooked }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [lastBooking, setLastBooking] = useState(null);

  const blocker = bookingBlocker(event, isAuthenticated);
  const total = multiplyMoney(event.ticketPrice, tickets);

  const handleBook = async () => {
    setSubmitting(true);
    try {
      const booking = await bookTickets(event.id, tickets);
      setLastBooking(booking);
      toast.success(
        `Booked ${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'} for ${event.name}`,
      );
      setTickets(1);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Booking failed. Please try again.'));
    } finally {
      setSubmitting(false);
      onBooked();
    }
  };

  return (
    <aside className="card p-6 lg:sticky lg:top-24" aria-labelledby="booking-heading">
      <h2 id="booking-heading" className="text-lg font-semibold text-slate-900">
        Book tickets
      </h2>
      <div className="mt-4 flex items-baseline justify-between">
        <span className="text-sm text-slate-500">Price per ticket</span>
        <span className="text-xl font-bold text-slate-900">
          {formatCurrency(event.ticketPrice)}
        </span>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-700">Tickets</span>
        <QuantitySelector
          value={tickets}
          max={event.availableSeats}
          onChange={setTickets}
          disabled={Boolean(blocker) || submitting}
        />
      </div>

      <div className="mt-5 flex items-baseline justify-between border-t border-slate-100 pt-5">
        <span className="font-medium text-slate-700">Total</span>
        <span className="text-2xl font-extrabold text-slate-900" data-testid="booking-total">
          {formatCurrency(total)}
        </span>
      </div>

      <button
        type="button"
        className="btn-primary mt-6 w-full py-3"
        onClick={handleBook}
        disabled={Boolean(blocker) || submitting}
      >
        {submitting && <Spinner className="size-4" />}
        {submitting ? 'Booking…' : `Book ${tickets} ticket${tickets === 1 ? '' : 's'}`}
      </button>

      {blocker && (
        <p className="mt-3 text-center text-sm text-slate-500">
          {blocker}{' '}
          {!isAuthenticated && !event.hasStarted && !event.isSoldOut && (
            <Link
              to="/login"
              state={{ from: location.pathname }}
              className="font-semibold text-brand-700 hover:underline"
            >
              Log in
            </Link>
          )}
        </p>
      )}

      {lastBooking && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          Booking confirmed: {lastBooking.tickets} ticket(s),{' '}
          {formatCurrency(lastBooking.totalPrice)}.{' '}
          <Link to="/bookings" className="font-semibold underline">
            View my bookings
          </Link>
        </div>
      )}
    </aside>
  );
}

export function EventDetailsPage() {
  const { id } = useParams();
  const { data: event, loading, error, reload } = useAsync(() => getEvent(id), [id]);

  if (loading && !event) return <PageLoader label="Loading event…" />;
  if (error && !event) {
    return (
      <div className="container-page py-16">
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  const category = getCategory(event.category);

  return (
    <div className="pb-10">
      <div className={`bg-gradient-to-br ${category.accent}`}>
        <div className="container-page py-12 text-white">
          <Link to="/events" className="text-sm font-medium text-white/80 hover:text-white">
            ← All events
          </Link>
          <p className="mt-6 inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
            <span aria-hidden="true">{category.emoji}</span>&nbsp;{category.label}
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            {event.name}
          </h1>
          <p className="mt-2 text-white/85">Event code #{event.code}</p>
        </div>
      </div>

      <div className="container-page mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <section className="card p-6" aria-label="Event information">
          <dl className="grid gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-slate-500">📍 Venue</dt>
              <dd className="mt-1 font-semibold text-slate-900">{event.venue}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">🗓️ Date and time</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {formatDateTime(event.startsAt)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">🎟️ Ticket price</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {formatCurrency(event.ticketPrice)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">💺 Availability</dt>
              <dd className="mt-1">
                <SeatBadge event={event} />
              </dd>
            </div>
          </dl>
          <div className="mt-8 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            Tickets can be cancelled from <strong>My bookings</strong> any time before the event
            starts. Cancelled seats are released back to other fans immediately.
          </div>
        </section>

        <BookingPanel event={event} onBooked={reload} />
      </div>
    </div>
  );
}
