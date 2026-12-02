import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import FullScreenLoader from '../loaders/FullScreenLoader';

export async function clearAdminSession() {
  try {
    localStorage.removeItem('lsd_admin_auth');
    sessionStorage.removeItem('lsd_admin_auth');
  } catch {
    // ignore storage errors
  }
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut().catch(() => {});
  }
}

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      const hasFallback = Boolean(
        localStorage.getItem('lsd_admin_auth') || sessionStorage.getItem('lsd_admin_auth')
      );
      setAuthenticated(hasFallback);
      setChecking(false);
      return undefined;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setAuthenticated(Boolean(data?.session));
      setChecking(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setAuthenticated(Boolean(session));
      setChecking(false);
    });

    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, []);

  if (checking) {
    return <FullScreenLoader />;
  }

  if (!authenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return children;
}
