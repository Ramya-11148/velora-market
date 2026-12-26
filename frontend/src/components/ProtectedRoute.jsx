import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAdminAuth } from "../context/AdminAuthContext";
import { PageLoader } from "./LoadingSkeleton";

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, loading } = useAuth();
  const { isAdminAuthenticated, loading: adminLoading } = useAdminAuth();
  const location = useLocation();

  if (requireAdmin) {
    if (adminLoading) {
      return <PageLoader label="Verifying administrator session..." />;
    }
    if (!isAdminAuthenticated) {
      return (
        <Navigate
          to="/admin/login"
          state={{ from: location.pathname }}
          replace
        />
      );
    }
    return children;
  }

  if (loading) {
    return <PageLoader />;
  }
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname }}
        replace
      />
    );
  }
  return children;
}
