import { Link } from 'react-router-dom';
import { Logo } from './Navbar';
import { CATEGORIES } from '../utils/categories';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-slate-500">
            Discover concerts, conferences, sports and more, and book your seats in seconds.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {CATEGORIES.slice(0, 4).map((c) => (
              <li key={c.value}>
                <Link
                  to={`/events?category=${c.value}`}
                  className="text-slate-500 hover:text-brand-700"
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Account</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/bookings" className="text-slate-500 hover:text-brand-700">
                My bookings
              </Link>
            </li>
            <li>
              <Link to="/login" className="text-slate-500 hover:text-brand-700">
                Log in
              </Link>
            </li>
            <li>
              <Link to="/register" className="text-slate-500 hover:text-brand-700">
                Create account
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-5 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} EventFlow · Built as a TDD kata for Incubyte
      </div>
    </footer>
  );
}
