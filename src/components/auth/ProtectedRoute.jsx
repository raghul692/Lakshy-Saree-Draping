import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAdminAuth } from '../../context/AdminAuthContext';
import FullScreenLoader from '../loaders/FullScreenLoader';

export async function clearAdminSession() {
  try {
    localStorage.removeItem('lsd_admin_auth');
    sessionStorage.removeItem('lsd_admin_auth');
  } catch {
    // ignore storage errors
  }
}

export default function ProtectedRoute({ children, allowedRoles = ['owner'] }) {
  const location = useLocation();
  const { session, twoFaVerified, checking, timedOut, role, roleHomeRoute } = useAdminAuth();

  if (checking) {
    return <FullScreenLoader />;
  }

  if (!isSupabaseConfigured) {
    return <Navigate to="/admin/session-expired" replace />;
  }

  if (timedOut) {
    return <Navigate to="/admin/session-expired" replace />;
  }

  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  if (!twoFaVerified) {
    return <Navigate to="/admin/login?step=verify" replace state={{ from: location }} />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && (!role || !allowedRoles.includes(role))) {
    return <Navigate to={roleHomeRoute || '/admin/account'} replace state={{ accessDenied: true }} />;
  }

  return children;
}
