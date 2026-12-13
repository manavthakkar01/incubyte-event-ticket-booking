import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EventCard } from '../components/EventCard';
import { EMPTY_FILTERS, EventFilters } from '../components/EventFilters';
import { EmptyState, ErrorState, SkeletonCard } from '../components/StateViews';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../hooks/useAuth';
import { searchEvents } from '../services/eventService';

const FILTER_KEYS = Object.keys(EMPTY_FILTERS);

/** Filters live in the URL so searches can be bookmarked, shared and survive reloads. */
const readFilters = (searchParams) =>
  Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));

export function EventsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const filters = useMemo(() => readFilters(new URLSearchParams(queryString)), [queryString]);

  const { data: events, loading, error, reload } = useAsync(() => searchEvents(filters), [filters]);

  const applyFilters = (values) => {
    const next = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ''));
    setSearchParams(next);
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="container-page py-10">
      <header className="mb-6">
        <p className="text-sm font-semibold text-brand-600">
          {user ? `Hi ${user.name.split(' ')[0]} 👋` : 'Discover'}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Upcoming events</h1>
        <p className="mt-1 text-slate-500">Search and filter to find something you’ll love.</p>
      </header>

      <EventFilters key={queryString} initialValues={filters} onApply={applyFilters} />

      <section className="mt-8" aria-live="polite" aria-busy={loading}>
        {!loading && !error && (
          <p className="mb-4 text-sm text-slate-500">
            {events.length} event{events.length === 1 ? '' : 's'} found
            {activeFilterCount > 0 &&
              ` · ${activeFilterCount} filter${activeFilterCount === 1 ? '' : 's'} applied`}
          </p>
        )}

        {loading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="events-loading">
            {Array.from({ length: 6 }, (_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {!loading && error && <ErrorState message={error} onRetry={reload} />}

        {!loading && !error && events.length === 0 && (
          <EmptyState
            icon="🔍"
            title="No events match your search"
            description="Try a different name, widen the date range or clear some filters."
            action={
              activeFilterCount > 0 && (
                <button type="button" className="btn-secondary" onClick={() => setSearchParams({})}>
                  Clear all filters
                </button>
              )
            }
          />
        )}

        {!loading && !error && events.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
