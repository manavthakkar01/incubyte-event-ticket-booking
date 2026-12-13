import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { PageLoader } from './Spinner';
import { EmptyState } from './StateViews';

/** Guards a route: requires login, and optionally one of `roles`. */
export function ProtectedRoute({ children, roles }) {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageLoader label="Checking your session…" />;

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon="🔒"
          title="You don't have access to this page"
          description="This area is only available to administrators."
          action={
            <Link to="/events" className="btn-primary">
              Browse events
            </Link>
          }
        />
      </div>
    );
  }

  return children;
}
