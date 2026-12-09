import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

function FullPageLoader({ message = 'Opening Little Space...' }: { message?: string }) {
  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-6">
      <div className="w-11 h-11 rounded-2xl bg-blush-soft border border-blush-border text-blush flex items-center justify-center mb-3 animate-pulse">
        <Heart className="w-5 h-5 fill-blush/25" />
      </div>
      <p className="text-sm text-ink-muted">{message}</p>
    </div>
  );
}

/**
 * Requires an authenticated session AND an active workspace.
 * - Not signed in -> /login
 * - Signed in without workspace -> /onboarding
 */
export function ProtectedRoute() {
  const { user, workspace, loading, workspaceLoading } = useAuth();
  const location = useLocation();

  if (loading || (user && workspaceLoading && !workspace)) {
    return <FullPageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!workspace) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}

/**
 * Requires an authenticated session (used for /onboarding).
 * OnboardingPage handles redirecting to / once the user finishes setup.
 */
export function AuthOnlyRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <FullPageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

/**
 * For /login and /register: redirects already-authenticated users to / or /onboarding.
 */
export function PublicOnlyRoute() {
  const { user, workspace, loading, workspaceLoading } = useAuth();

  if (loading || (user && workspaceLoading)) {
    return <FullPageLoader />;
  }

  if (user) {
    return <Navigate to={workspace ? '/' : '/onboarding'} replace />;
  }

  return <Outlet />;
}
