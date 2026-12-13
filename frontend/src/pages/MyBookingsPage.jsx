import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageLoader } from '../components/Spinner';
import { EmptyState, ErrorState } from '../components/StateViews';
import { StatusBadge } from '../components/StatusBadge';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../hooks/useToast';
import { cancelBooking, getMyBookings } from '../services/bookingService';
import { getCategory } from '../utils/categories';
import { formatCurrency, formatDateTime } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

function BookingRow({ booking, onCancel }) {
  const { event } = booking;
  const category = getCategory(event.category);
  const cancelled = booking.status === 'CANCELLED';

  return (
    <li
      className={`card flex flex-col gap-4 p-5 sm:flex-row sm:items-center ${cancelled ? 'opacity-75' : ''}`}
    >
      <div
        className={`hidden size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-2xl sm:grid ${category.accent}`}
        aria-hidden="true"
      >
        {category.emoji}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-semibold text-slate-900">
            <Link to={`/events/${event.id}`} className="hover:text-brand-700">
              {event.name}
            </Link>
          </h2>
          <StatusBadge variant={booking.status}>
            {cancelled ? 'Cancelled' : 'Confirmed'}
          </StatusBadge>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          📍 {event.venue} · 🗓️ {formatDateTime(event.startsAt)}
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-400">Tickets</dt>
            <dd className="font-medium text-slate-800">{booking.tickets}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Total paid</dt>
            <dd className="font-medium text-slate-800">{formatCurrency(booking.totalPrice)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Booked on</dt>
            <dd className="font-medium text-slate-800">{formatDateTime(booking.bookedAt)}</dd>
          </div>
          {cancelled && booking.cancelledAt && (
            <div>
              <dt className="text-xs text-slate-400">Cancelled on</dt>
              <dd className="font-medium text-slate-800">{formatDateTime(booking.cancelledAt)}</dd>
            </div>
          )}
        </dl>
      </div>

      {booking.canCancel && (
        <button
          type="button"
          className="btn-secondary shrink-0 text-rose-600 hover:bg-rose-50"
          onClick={() => onCancel(booking)}
          aria-label={`Cancel booking for ${event.name}`}
        >
          Cancel booking
        </button>
      )}
      {!booking.canCancel && !cancelled && (
        <span className="shrink-0 text-xs text-slate-400">Event started, cancellation closed</span>
      )}
    </li>
  );
}

export function MyBookingsPage() {
  const toast = useToast();
  const { data: bookings, loading, error, reload, setData } = useAsync(getMyBookings, []);
  const [pending, setPending] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const confirmCancel = async () => {
    setCancelling(true);
    try {
      const updated = await cancelBooking(pending.id);
      setData((current) => current.map((b) => (b.id === updated.id ? updated : b)));
      toast.success(`Booking cancelled. ${updated.tickets} seat(s) released.`);
      setPending(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel this booking.'));
      setPending(null);
      reload();
    } finally {
      setCancelling(false);
    }
  };

  if (loading && !bookings) return <PageLoader label="Loading your bookings…" />;

  const confirmedCount = bookings?.filter((b) => b.status === 'CONFIRMED').length ?? 0;

  return (
    <div className="container-page py-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My bookings</h1>
          {bookings && (
            <p className="mt-1 text-slate-500">
              {bookings.length} booking{bookings.length === 1 ? '' : 's'} · {confirmedCount} active
            </p>
          )}
        </div>
        <Link to="/events" className="btn-primary">
          Find more events
        </Link>
      </header>

      {error && !bookings && <ErrorState message={error} onRetry={reload} />}

      {bookings && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          description="When you book tickets they will appear here."
          action={
            <Link to="/events" className="btn-primary">
              Browse events
            </Link>
          }
        />
      )}

      {bookings && bookings.length > 0 && (
        <ul className="space-y-4">
          {bookings.map((booking) => (
            <BookingRow key={booking.id} booking={booking} onCancel={setPending} />
          ))}
        </ul>
      )}

      {pending && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`${pending.tickets} ticket(s) for ${pending.event.name} will be cancelled and the seats released. This cannot be undone.`}
          confirmLabel="Yes, cancel booking"
          cancelLabel="Keep booking"
          busy={cancelling}
          onConfirm={confirmCancel}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}
