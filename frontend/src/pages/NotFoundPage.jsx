import { Link } from 'react-router-dom';
import { EmptyState } from '../components/StateViews';

export function NotFoundPage() {
  return (
    <div className="container-page py-16">
      <EmptyState
        icon="🧭"
        title="Page not found"
        description="The page you are looking for doesn't exist or has moved."
        action={
          <Link to="/" className="btn-primary">
            Go home
          </Link>
        }
      />
    </div>
  );
}
