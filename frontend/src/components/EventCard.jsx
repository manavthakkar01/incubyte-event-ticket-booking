import { Link } from 'react-router-dom';
import { getCategory } from '../utils/categories';
import { dateBadge, formatCurrency, formatDateTime } from '../utils/format';
import { SeatBadge } from './StatusBadge';

export function EventCard({ event }) {
  const category = getCategory(event.category);
  const { day, month } = dateBadge(event.startsAt);
  const unavailable = event.isSoldOut || event.hasStarted;

  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/70">
      <div className={`relative h-28 bg-gradient-to-br ${category.accent} p-4`}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.25),transparent_55%)]" />
        <div className="relative flex items-start justify-between">
          <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
            <span aria-hidden="true">{category.emoji}</span> {category.label}
          </span>
          <div className="rounded-xl bg-white px-2.5 py-1.5 text-center shadow-sm">
            <div className="text-[10px] font-bold tracking-wider text-rose-500">{month}</div>
            <div className="text-lg leading-none font-extrabold text-slate-900">{day}</div>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-semibold text-slate-900">
          <Link to={`/events/${event.id}`} className="hover:text-brand-700 focus:outline-none">
            {event.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-1 text-sm text-slate-500">📍 {event.venue}</p>
        <p className="mt-0.5 text-sm text-slate-500">🕒 {formatDateTime(event.startsAt)}</p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <SeatBadge event={event} />
          <span className="text-xs text-slate-400">#{event.code}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <div className="text-xs text-slate-500">From</div>
            <div className="text-lg font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </div>
          </div>
          {unavailable ? (
            <button type="button" className="btn-secondary" disabled>
              {event.isSoldOut ? 'Sold out' : 'Started'}
            </button>
          ) : (
            <Link
              to={`/events/${event.id}`}
              className="btn-primary"
              aria-label={`Book tickets for ${event.name}`}
            >
              Book
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
