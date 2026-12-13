export function EmptyState({ icon = '🎫', title, description, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div
        className="mb-4 grid size-14 place-items-center rounded-2xl bg-brand-50 text-2xl"
        aria-hidden="true"
      >
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="card flex flex-col items-center border-rose-200 px-6 py-12 text-center"
    >
      <div
        className="mb-4 grid size-12 place-items-center rounded-full bg-rose-50 text-xl text-rose-600"
        aria-hidden="true"
      >
        !
      </div>
      <h3 className="font-semibold text-slate-900">We couldn&apos;t load this</h3>
      <p className="mt-1 text-sm text-slate-500">{message}</p>
      {onRetry && (
        <button type="button" className="btn-secondary mt-5" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card animate-pulse overflow-hidden" aria-hidden="true">
      <div className="h-28 bg-slate-100" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-3/4 rounded bg-slate-100" />
        <div className="h-3 w-1/2 rounded bg-slate-100" />
        <div className="h-9 rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}
