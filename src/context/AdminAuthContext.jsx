import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { getSupabase, hasStoredSupabaseSession, isSupabaseConfigured } from '../lib/supabaseClient';

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const IDLE_WARNING_MS = 28 * 60 * 1000;
const DB_PING_INTERVAL_MS = 4 * 60 * 1000;

const AdminAuthContext = createContext(null);

export async function callAdminOtpFunction(action, payload = {}, explicitToken = null) {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey || !isSupabaseConfigured) {
    return { status: 500, data: { ok: false, error: 'Supabase is not configured.' } };
  }

  let token = explicitToken;
  if (!token) {
    const supabase = await getSupabase();
    if (!supabase) return { status: 500, data: { ok: false, error: 'Supabase is not configured.' } };
    const { data } = await supabase.auth.getSession();
    token = data?.session?.access_token;
  }
  if (!token) {
    return { status: 401, data: { ok: false, error: 'No active admin session.' } };
  }

  const res = await fetch(`${supabaseUrl}/functions/v1/admin-otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, ...payload }),
  });

  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  return { status: res.status, data };
}

export function AdminAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [twoFaVerified, setTwoFaVerified] = useState(false);
  const [maskedTarget, setMaskedTarget] = useState('');
  const [totpFactors, setTotpFactors] = useState([]);
  const [staffProfile, setStaffProfile] = useState(null);
  const [idleSecondsLeft, setIdleSecondsLeft] = useState(null);
  const [timedOut, setTimedOut] = useState(false);

  const lastActivityRef = useRef(Date.now());
  const lastPingRef = useRef(Date.now());

  const loadTotpFactors = useCallback(async () => {
    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase) return [];
    try {
      const { data } = await supabase.auth.mfa.listFactors();
      const verified = (data?.totp || []).filter((f) => f.status === 'verified');
      setTotpFactors(verified);
      return verified;
    } catch {
      setTotpFactors([]);
      return [];
    }
  }, []);

  const refreshStatus = useCallback(
    async (sessOverride = null) => {
      const supabase = await getSupabase();
      if (!isSupabaseConfigured || !supabase) {
        setSession(null);
        setUser(null);
        setStaffProfile(null);
        setTwoFaVerified(false);
        setChecking(false);
        return false;
      }

      const activeSess =
        sessOverride || (await supabase.auth.getSession()).data?.session || null;

      if (!activeSess) {
        setSession(null);
        setUser(null);
        setStaffProfile(null);
        setTwoFaVerified(false);
        setTotpFactors([]);
        setChecking(false);
        return false;
      }

      setSession(activeSess);
      setUser(activeSess.user || null);

      const { status, data } = await callAdminOtpFunction('status', {}, activeSess.access_token);
      await loadTotpFactors();

      if (status === 200 && data?.ok) {
        const isOk = Boolean(data.verified);
        setStaffProfile(data.staffProfile || null);
        setTwoFaVerified(isOk);
        setMaskedTarget(data.maskedTarget || '');
        setChecking(false);
        return isOk;
      }

      setStaffProfile(null);
      setTwoFaVerified(false);
      setChecking(false);
      return false;
    },
    [loadTotpFactors]
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setChecking(false);
      return undefined;
    }

    const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
    // Skip downloading @supabase/supabase-js on public routes when no admin session token exists
    if (!isAdminPath && !hasStoredSupabaseSession()) {
      setChecking(false);
      return undefined;
    }

    let mounted = true;
    let unsub = null;

    (async () => {
      await refreshStatus();
      const supabase = await getSupabase();
      if (!mounted || !supabase) return;
      const { data: sub } = supabase.auth.onAuthStateChange((event, nextSess) => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT' || !nextSess) {
          setSession(null);
          setUser(null);
          setStaffProfile(null);
          setTwoFaVerified(false);
          setTotpFactors([]);
          setChecking(false);
          return;
        }
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'MFA_CHALLENGE_VERIFIED') {
          refreshStatus(nextSess);
        }
      });
      unsub = sub?.subscription;
    })();

    return () => {
      mounted = false;
      unsub?.unsubscribe?.();
    };
  }, [refreshStatus]);

  const logoutCurrent = useCallback(async ({ expired = false } = {}) => {
    setTimedOut(expired);
    setTwoFaVerified(false);
    setIdleSecondsLeft(null);
    const supabase = await getSupabase();
    if (isSupabaseConfigured && supabase) {
      await callAdminOtpFunction('revoke', { scope: 'current' }).catch(() => {});
      await supabase.auth.signOut().catch(() => {});
    }
    setSession(null);
    setUser(null);
    setStaffProfile(null);
    setTotpFactors([]);
  }, []);

  const logoutAllDevices = useCallback(async () => {
    setTimedOut(false);
    setTwoFaVerified(false);
    setIdleSecondsLeft(null);
    const supabase = await getSupabase();
    if (isSupabaseConfigured && supabase) {
      await callAdminOtpFunction('revoke', { scope: 'global' }).catch(() => {});
      await supabase.auth.signOut({ scope: 'global' }).catch(() => {});
    }
    setSession(null);
    setUser(null);
    setStaffProfile(null);
    setTotpFactors([]);
  }, []);

  // 30-Minute Idle Auto-Timeout + DB Activity Ping
  useEffect(() => {
    if (!session || !twoFaVerified) return undefined;

    lastActivityRef.current = Date.now();
    lastPingRef.current = Date.now();
    setIdleSecondsLeft(null);

    let lastThrottle = 0;
    const markActive = () => {
      const now = Date.now();
      if (now - lastThrottle < 3000) return;
      lastThrottle = now;
      lastActivityRef.current = now;
      setIdleSecondsLeft(null);
    };

    const events = ['pointerdown', 'keydown', 'mousemove', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));

    const timer = setInterval(async () => {
      const now = Date.now();
      const idleMs = now - lastActivityRef.current;

      if (idleMs >= IDLE_TIMEOUT_MS) {
        clearInterval(timer);
        await logoutCurrent({ expired: true });
        return;
      }

      if (idleMs >= IDLE_WARNING_MS) {
        setIdleSecondsLeft(Math.max(1, Math.ceil((IDLE_TIMEOUT_MS - idleMs) / 1000)));
      } else {
        setIdleSecondsLeft(null);
      }

      if (now - lastPingRef.current >= DB_PING_INTERVAL_MS && idleMs < DB_PING_INTERVAL_MS + 60000) {
        lastPingRef.current = now;
        const { data } = await callAdminOtpFunction('ping');
        if (data && data.ok && data.active === false) {
          await logoutCurrent({ expired: true });
        }
      }
    }, 10000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActive));
      clearInterval(timer);
    };
  }, [session, twoFaVerified, logoutCurrent]);

  const stayActive = useCallback(() => {
    lastActivityRef.current = Date.now();
    setIdleSecondsLeft(null);
    callAdminOtpFunction('ping').catch(() => {});
  }, []);

  const signInPassword = useCallback(
    async (email, password) => {
      setTimedOut(false);
      const supabase = await getSupabase();
      if (!isSupabaseConfigured || !supabase) {
        return { ok: false, error: 'Supabase authentication is not configured.' };
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error || !data?.session) {
        return { ok: false, error: error?.message || 'Invalid admin email or password.' };
      }
      setSession(data.session);
      setUser(data.user);

      // Verify allowlist & current 2FA status immediately
      const st = await callAdminOtpFunction('status', {}, data.session.access_token);
      if (st.status === 403) {
        await supabase.auth.signOut().catch(() => {});
        setSession(null);
        setUser(null);
        setStaffProfile(null);
        return { ok: false, error: st.data?.error || 'This account is not authorized for the Studio Control Center.' };
      }

      await loadTotpFactors();
      setStaffProfile(st.data?.staffProfile || null);
      setMaskedTarget(st.data?.maskedTarget || '');
      const alreadyVerified = Boolean(st.data?.verified);
      setTwoFaVerified(alreadyVerified);
      return {
        ok: true,
        session: data.session,
        verified: alreadyVerified,
        maskedTarget: st.data?.maskedTarget || '',
        staffProfile: st.data?.staffProfile || null,
      };
    },
    [loadTotpFactors]
  );

  const sendEmailOtp = useCallback(
    async (force = false) => {
      const res = await callAdminOtpFunction('send', { force });
      if (res.data?.maskedTarget) setMaskedTarget(res.data.maskedTarget);
      return res;
    },
    []
  );

  const verifyEmailOtp = useCallback(
    async (code) => {
      const res = await callAdminOtpFunction('verify', { code });
      if (res.status === 200 && res.data?.verified) {
        setTwoFaVerified(true);
        lastActivityRef.current = Date.now();
        // Refresh session so Realtime & hooks pick up cleanly
        await refreshStatus();
      }
      return res;
    },
    [refreshStatus]
  );

  const verifyTotpCode = useCallback(
    async (factorId, code) => {
      const supabase = await getSupabase();
      if (!supabase) return { ok: false, error: 'Supabase not configured' };
      const { data, error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: String(code || '').trim(),
      });
      if (error) {
        return { ok: false, error: error.message || 'Invalid Authenticator code.' };
      }
      await callAdminOtpFunction('totp_verified');
      setTwoFaVerified(true);
      lastActivityRef.current = Date.now();
      await refreshStatus();
      return { ok: true, data };
    },
    [refreshStatus]
  );

  const role = staffProfile?.role || null;
  const isOwner = role === 'owner';
  const isArtist = role === 'draping_artist';
  const isArtisan = role === 'studio_artisan';
  const roleHomeRoute = isArtist
    ? '/admin/artist-schedule'
    : isArtisan
      ? '/admin/artisan-queue'
      : '/admin/overview';

  return (
    <AdminAuthContext.Provider
      value={{
        session,
        user,
        staffProfile,
        role,
        isOwner,
        isArtist,
        isArtisan,
        roleHomeRoute,
        checking,
        twoFaVerified,
        maskedTarget,
        totpFactors,
        idleSecondsLeft,
        timedOut,
        stayActive,
        signInPassword,
        sendEmailOtp,
        verifyEmailOtp,
        verifyTotpCode,
        refreshStatus,
        loadTotpFactors,
        logoutCurrent,
        logoutAllDevices,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
