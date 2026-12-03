import { Navigate, Outlet, useLocation } from 'react-router';
import { PageLoading } from '@/components/common/PageLoading';
import { getSafeRedirect } from '@/features/auth/redirect';
import { useAuth } from '@/features/auth/useAuth';

/** Layout route: renders children only for signed-in users, otherwise sends guests to /login. */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <PageLoading />;
  }

  if (status === 'guest') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

/** Layout route: login/register are only for guests; signed-in users go back to where they came from. */
export function GuestOnlyRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'authenticated') {
    return <Navigate to={getSafeRedirect(location.state)} replace />;
  }

  return <Outlet />;
}
