const VARIANTS = {
  CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  SOLD_OUT: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  STARTED: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  LOW: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  AVAILABLE: 'bg-brand-50 text-brand-700 ring-brand-600/20',
};

export function StatusBadge({ variant, children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${VARIANTS[variant] ?? VARIANTS.AVAILABLE}`}
    >
      {children}
    </span>
  );
}

/** Seat availability label shared by cards, details and the admin table. */
export function SeatBadge({ event }) {
  if (event.hasStarted) return <StatusBadge variant="STARTED">Started</StatusBadge>;
  if (event.isSoldOut) return <StatusBadge variant="SOLD_OUT">Sold out</StatusBadge>;
  if (event.availableSeats <= 10) {
    return <StatusBadge variant="LOW">Only {event.availableSeats} left</StatusBadge>;
  }
  return <StatusBadge variant="AVAILABLE">{event.availableSeats} seats left</StatusBadge>;
}
