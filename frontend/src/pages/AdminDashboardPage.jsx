import { useState } from 'react';
import { AddSeatsForm } from '../components/AddSeatsForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventForm } from '../components/EventForm';
import { Modal } from '../components/Modal';
import { PageLoader } from '../components/Spinner';
import { EmptyState, ErrorState } from '../components/StateViews';
import { SeatBadge } from '../components/StatusBadge';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../hooks/useToast';
import { getAdminStats } from '../services/adminService';
import { addSeats, createEvent, deleteEvent, updateEvent } from '../services/eventService';
import { getCategory } from '../utils/categories';
import { formatCurrency, formatDate } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

function StatCard({ label, value, icon }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span aria-hidden="true">{icon}</span>
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function EventsTable({ events, onEdit, onAddSeats, onDelete }) {
  return (
    <div className="card overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Event
            </th>
            <th scope="col" className="px-4 py-3">
              Date
            </th>
            <th scope="col" className="px-4 py-3">
              Price
            </th>
            <th scope="col" className="px-4 py-3">
              Seats
            </th>
            <th scope="col" className="px-4 py-3">
              Sold
            </th>
            <th scope="col" className="px-4 py-3">
              Revenue
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {events.map((event) => (
            <tr key={event.id} className="hover:bg-slate-50/60">
              <td className="px-4 py-3">
                <div className="font-semibold text-slate-900">{event.name}</div>
                <div className="text-xs text-slate-500">
                  #{event.code} · {getCategory(event.category).label} · {event.venue}
                </div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                {formatDate(event.startsAt)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{formatCurrency(event.ticketPrice)}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <SeatBadge event={event} />
              </td>
              <td className="px-4 py-3">{event.ticketsSold}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatCurrency(event.revenue)}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <button
                    type="button"
                    className="btn-ghost px-2.5 py-1.5"
                    onClick={() => onEdit(event)}
                    disabled={event.hasStarted}
                    aria-label={`Edit ${event.name}`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-ghost px-2.5 py-1.5"
                    onClick={() => onAddSeats(event)}
                    aria-label={`Add seats to ${event.name}`}
                  >
                    + Seats
                  </button>
                  <button
                    type="button"
                    className="btn-ghost px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => onDelete(event)}
                    aria-label={`Delete ${event.name}`}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminDashboardPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(getAdminStats, []);
  // dialog: { type: 'create' | 'edit' | 'seats' | 'delete', event? }
  const [dialog, setDialog] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const close = () => setDialog(null);

  /** Runs an admin action, reports the result and refreshes the dashboard. */
  const runAction = async (action, successMessage) => {
    try {
      await action();
      toast.success(successMessage);
      close();
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCreate = (payload) =>
    runAction(() => createEvent(payload), `Event "${payload.name}" created`);
  const handleUpdate = (payload) =>
    runAction(() => updateEvent(dialog.event.id, payload), 'Event updated');
  const handleAddSeats = (seats) =>
    runAction(() => addSeats(dialog.event.id, seats), `${seats} seat(s) added`);
  const handleDelete = async () => {
    setDeleting(true);
    await runAction(() => deleteEvent(dialog.event.id), 'Event deleted');
    setDeleting(false);
    setDialog(null);
  };

  if (loading && !data) return <PageLoader label="Loading dashboard…" />;

  return (
    <div className="container-page py-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-600">Admin</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Event management</h1>
        </div>
        <button type="button" className="btn-primary" onClick={() => setDialog({ type: 'create' })}>
          + New event
        </button>
      </header>

      {error && !data && <ErrorState message={error} onRetry={reload} />}

      {data && (
        <>
          <section aria-label="Statistics" className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="Total events" value={data.totals.events} icon="🗂️" />
            <StatCard label="Upcoming" value={data.totals.upcomingEvents} icon="📅" />
            <StatCard label="Tickets sold" value={data.totals.ticketsSold} icon="🎟️" />
            <StatCard label="Seats available" value={data.totals.seatsAvailable} icon="💺" />
            <StatCard label="Revenue" value={formatCurrency(data.totals.revenue)} icon="💰" />
          </section>

          <section className="mt-8" aria-label="Events">
            {data.events.length === 0 ? (
              <EmptyState
                icon="🗓️"
                title="No events yet"
                description="Create your first event to start selling tickets."
                action={
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setDialog({ type: 'create' })}
                  >
                    Create event
                  </button>
                }
              />
            ) : (
              <EventsTable
                events={data.events}
                onEdit={(event) => setDialog({ type: 'edit', event })}
                onAddSeats={(event) => setDialog({ type: 'seats', event })}
                onDelete={(event) => setDialog({ type: 'delete', event })}
              />
            )}
          </section>
        </>
      )}

      {dialog?.type === 'create' && (
        <Modal title="Create event" onClose={close} size="max-w-2xl">
          <EventForm onSubmit={handleCreate} onCancel={close} />
        </Modal>
      )}
      {dialog?.type === 'edit' && (
        <Modal title={`Edit ${dialog.event.name}`} onClose={close} size="max-w-2xl">
          <EventForm event={dialog.event} onSubmit={handleUpdate} onCancel={close} />
        </Modal>
      )}
      {dialog?.type === 'seats' && (
        <Modal title={`Add seats to ${dialog.event.name}`} onClose={close}>
          <AddSeatsForm event={dialog.event} onSubmit={handleAddSeats} onCancel={close} />
        </Modal>
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.event.name}?`}
          message="This permanently removes the event. Events that already have bookings cannot be deleted."
          confirmLabel="Delete event"
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={close}
        />
      )}
    </div>
  );
}
