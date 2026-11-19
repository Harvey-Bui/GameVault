// Route guard: sends guests to /login (remembering where they were going) and
// blocks non-admins from admin pages.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingState, EmptyState } from './StatusStates';

export default function ProtectedRoute({ adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingState label="Checking your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (adminOnly && !isAdmin) {
    return (
      <div className="container-page py-16">
        <EmptyState icon={ShieldAlert} title="Administrators only" message="Your account does not have permission to view this page." action="Back to store" actionTo="/" />
      </div>
    );
  }
  return <Outlet />;
}
