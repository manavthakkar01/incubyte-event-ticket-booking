import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EventCard } from '../components/EventCard';
import { EmptyState, ErrorState, SkeletonCard } from '../components/StateViews';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../hooks/useAuth';
import { listUpcomingEvents } from '../services/eventService';
import { CATEGORIES } from '../utils/categories';

const FEATURED_COUNT = 6;

const STEPS = [
  {
    icon: '🔎',
    title: 'Find your event',
    text: 'Search by name, venue, category, date or budget.',
  },
  {
    icon: '🎟️',
    title: 'Pick your seats',
    text: 'Choose how many tickets you need and see the total instantly.',
  },
  {
    icon: '✅',
    title: 'You’re in',
    text: 'Manage every booking in one place and cancel before the show if plans change.',
  },
];

function Hero() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/events?q=${encodeURIComponent(q)}` : '/events');
  };

  return (
    <section className="relative overflow-hidden bg-brand-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(129,140,248,0.45),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(236,72,153,0.25),transparent_50%)]" />
      <div className="container-page relative py-20 sm:py-28">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-100 ring-1 ring-white/15">
          <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" /> Live seat
          availability
        </p>
        <h1 className="mt-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
          Book tickets to the moments{' '}
          <span className="bg-gradient-to-r from-brand-300 to-pink-300 bg-clip-text text-transparent">
            that matter.
          </span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-brand-100/80">
          Concerts, conferences, sports and theatre. Real-time seats, honest prices, no double
          bookings.
        </p>

        <form
          onSubmit={handleSearch}
          role="search"
          className="mt-10 flex max-w-xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-brand-950/40 sm:flex-row"
        >
          <label htmlFor="hero-search" className="sr-only">
            Search events
          </label>
          <input
            id="hero-search"
            className="flex-1 rounded-xl px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none"
            placeholder="Search concerts, conferences, matches…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn-primary px-6 py-3">
            Search events
          </button>
        </form>
      </div>
    </section>
  );
}

function Categories() {
  return (
    <section className="container-page mt-16" aria-labelledby="categories-heading">
      <h2 id="categories-heading" className="text-2xl font-bold text-slate-900">
        Browse by category
      </h2>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {CATEGORIES.map((c) => (
          <Link
            key={c.value}
            to={`/events?category=${c.value}`}
            className="card group flex flex-col items-center gap-2 p-4 text-center transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
          >
            <span
              className={`grid size-12 place-items-center rounded-2xl bg-gradient-to-br ${c.accent} text-2xl shadow-sm`}
              aria-hidden="true"
            >
              {c.emoji}
            </span>
            <span className="text-sm font-semibold text-slate-700 group-hover:text-brand-700">
              {c.label}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function FeaturedEvents() {
  const { data: events, loading, error, reload } = useAsync(listUpcomingEvents, []);

  return (
    <section className="container-page mt-16" aria-labelledby="featured-heading">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id="featured-heading" className="text-2xl font-bold text-slate-900">
            Upcoming events
          </h2>
          <p className="mt-1 text-sm text-slate-500">Grab your seats before they’re gone.</p>
        </div>
        <Link to="/events" className="btn-ghost shrink-0">
          View all →
        </Link>
      </div>
      <div className="mt-6">
        {loading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}
        {!loading && error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && events.length === 0 && (
          <EmptyState
            title="No upcoming events yet"
            description="New events are added regularly. Check back soon!"
          />
        )}
        {!loading && !error && events.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.slice(0, FEATURED_COUNT).map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function HowItWorks() {
  const { isAuthenticated } = useAuth();
  return (
    <section className="container-page mt-20">
      <div className="card overflow-hidden">
        <div className="grid gap-8 p-8 md:grid-cols-3 md:p-10">
          {STEPS.map((step, index) => (
            <div key={step.title}>
              <div className="flex items-center gap-3">
                <span
                  className="grid size-10 place-items-center rounded-xl bg-brand-50 text-xl"
                  aria-hidden="true"
                >
                  {step.icon}
                </span>
                <span className="text-xs font-bold tracking-wider text-brand-600">
                  STEP {index + 1}
                </span>
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{step.text}</p>
            </div>
          ))}
        </div>
        {!isAuthenticated && (
          <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-100 bg-slate-50 px-8 py-6 sm:flex-row sm:items-center md:px-10">
            <p className="font-medium text-slate-700">Create a free account to start booking.</p>
            <Link to="/register" className="btn-primary">
              Get started
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <>
      <Hero />
      <Categories />
      <FeaturedEvents />
      <HowItWorks />
    </>
  );
}
