import React, { JSX } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { UseAuth } from './AuthProvider';
import AuthMessage from '../common/AuthMessage';
import { LocalStorageHelper } from '../../utils/localStorageHelper';

interface ProtectedRouteProps {
  children: JSX.Element;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading } = UseAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthMessage message="Checking authentication status..." />;
  }

  if (!isAuthenticated) {
    // Preserve the deep link so login can return the user here afterwards
    LocalStorageHelper.storeOriginalUrl(`${location.pathname}${location.search}`);
    return <Navigate to="/login/callback" replace state={{ from: location }} />;
  }

  return children;
};

export default ProtectedRoute;
