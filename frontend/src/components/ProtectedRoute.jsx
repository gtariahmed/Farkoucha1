import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader } from './Status';

export default function ProtectedRoute({ children, admin = false }) {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader />;
  if (admin && !isAdmin) return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  if (!admin && !user) return <Navigate to="/connexion" state={{ from: location.pathname }} replace />;
  return children;
}
