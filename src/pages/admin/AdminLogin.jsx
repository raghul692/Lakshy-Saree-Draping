import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import BackButton from '../../components/common/BackButton';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState('admin@lakshysareedraping.com');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [alert, setAlert] = useState(null);
  const [signingIn, setSigningIn] = useState(false);

  const from = location.state?.from?.pathname || '/admin/overview';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setAlert({
        icon: 'error',
        text: 'Please enter both your admin email and password.',
      });
      return;
    }
    if (signingIn) return;
    setAlert(null);
    setSigningIn(true);

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAlert({
          icon: 'error',
          text: error.message || 'Invalid admin credentials. Please try again.',
        });
        setSigningIn(false);
        return;
      }
      navigate(from, { replace: true });
      return;
    }

    try {
      const tokenPayload = JSON.stringify({ email: email.trim(), ts: Date.now() });
      if (remember) {
        localStorage.setItem('lsd_admin_auth', tokenPayload);
      } else {
        sessionStorage.setItem('lsd_admin_auth', tokenPayload);
      }
    } catch {
      // ignore storage errors
    }
    setTimeout(() => {
      navigate(from, { replace: true });
    }, 350);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background text-on-surface">
      <div className="w-full max-w-md bg-surface border border-outline rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <BackButton fallbackTo="/" label="Back to Website" className="self-start -mb-3" alwaysUseFallback />
        <div className="border-b border-outline pb-4 text-center flex flex-col items-center gap-2">
          <div className="inline-flex items-center justify-center rounded-md bg-[#310A1F] px-3 py-2 border border-antique-gold/45">
            <img
              src="/assets/logo/lakshy-logo-full.png"
              alt="Lakshy Saree Draping"
              className="h-16 w-auto object-contain"
            />
          </div>
          <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold-text">Admin Portal</span>
        </div>

        {alert && (
          <div
            role="alert"
            className="rounded p-3.5 text-body-sm flex items-start gap-2.5 bg-error-container text-on-error-container border border-error"
          >
            <span className="material-symbols-outlined shrink-0 text-body-lg" aria-hidden="true">
              {alert.icon}
            </span>
            <span>{alert.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <div>
            <h1 className="font-headline text-headline-md text-on-surface mb-1">Sign In</h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Manage booking requests, customer schedules, and operational statuses.
            </p>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Admin Email *</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Password *</span>
            <div className="relative flex items-center">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] pl-3.5 pr-12 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Show or hide password"
                className="absolute right-1 w-10 h-10 flex items-center justify-center text-on-surface-muted hover:text-primary"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {showPass ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </label>

          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="rounded border-outline-strong text-primary focus:ring-primary"
              />
              <span className="font-body text-body-sm text-on-surface">Remember me</span>
            </label>
            <button
              type="button"
              onClick={() => navigate('/admin/forgot-password')}
              className="font-label text-label-md text-primary hover:underline min-h-[44px]"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={signingIn}
            className="min-h-[44px] w-full rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
          >
            {signingIn ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>

          <div className="pt-3 border-t border-outline flex flex-wrap items-center justify-center gap-3 text-body-sm">
            <button
              type="button"
              onClick={() =>
                setAlert({
                  icon: 'error',
                  text: 'Invalid email or password. Please verify your admin credentials.',
                })
              }
              className="text-on-surface-muted hover:text-error underline"
            >
              Invalid Credentials
            </button>
            <button
              type="button"
              onClick={() =>
                setAlert({
                  icon: 'wifi_off',
                  text: 'Unable to sign in right now. Please try again in a moment.',
                })
              }
              className="text-on-surface-muted hover:text-error underline"
            >
              Login Error
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
