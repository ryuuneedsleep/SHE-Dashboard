import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.ts';
import { PageLoadingFallback } from '../common/PageLoadingFallback.tsx';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowGuest?: boolean;
}

/**
 * Route protection guard enforcing clear separation between:
 * - Administrator Authenticated (full access)
 * - Guest Mode (Dashboard read-only; redirected to /dashboard if accessing Admin routes)
 * - Unauthenticated (redirected to /login)
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowGuest = false,
}) => {
  const location = useLocation();
  const { isAuthenticated, isGuest, isLoading } = useAuth();

  if (isLoading) {
    return <PageLoadingFallback />;
  }

  if (isAuthenticated) {
    return <>{children}</>;
  }

  if (isGuest) {
    if (allowGuest) {
      return <>{children}</>;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <Navigate to="/login" state={{ from: location }} replace />;
};

export default ProtectedRoute;
