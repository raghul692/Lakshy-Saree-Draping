import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

export function isAdminAuthenticated() {
  try {
    return Boolean(
      localStorage.getItem('lsd_admin_auth') || sessionStorage.getItem('lsd_admin_auth')
    );
  } catch {
    return false;
  }
}

export function clearAdminSession() {
  try {
    localStorage.removeItem('lsd_admin_auth');
    sessionStorage.removeItem('lsd_admin_auth');
  } catch {
    // ignore storage errors
  }
}

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  if (!isAdminAuthenticated()) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }
  return children;
}
