import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';

export default function ForgotPassword() {
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [email, setEmail] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    let sub = null;
    (async () => {
      const supabase = await getSupabase();
      if (!active || !supabase) return;
      const res = supabase.auth.onAuthStateChange((event) => {
        if (event === 'PASSWORD_RECOVERY') {
          setRecoveryMode(true);
          setAlert({
            kind: 'info',
            msg: 'Recovery link verified. Enter a new password for your admin account below.',
          });
        }
      });
      sub = res?.data?.subscription;
    })();
    return () => {
      active = false;
      sub?.unsubscribe?.();
    };
  }, []);

  const handleForgot = async (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setAlert({ kind: 'error', msg: 'Please enter a valid admin email address.' });
      return;
    }
    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase) {
      setAlert({ kind: 'error', msg: 'Supabase Auth is not configured in this environment.' });
      return;
    }

    setBusy(true);
    setAlert(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin/forgot-password`,
    });
    setBusy(false);

    if (error) {
      setAlert({ kind: 'error', msg: error.message || 'Unable to send recovery email.' });
      return;
    }

    setAlert({
      kind: 'success',
      msg: `If ${email.trim()} is registered, a secure password recovery link has been dispatched.`,
    });
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPass.length < 8) {
      setAlert({ kind: 'error', msg: 'Password must be at least 8 characters long.' });
      return;
    }
    if (newPass !== confirmPass) {
      setAlert({ kind: 'error', msg: 'Passwords do not match. Please re-enter.' });
      return;
    }
    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase) return;

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPass });
    setBusy(false);

    if (error) {
      setAlert({ kind: 'error', msg: error.message || 'Failed to update password.' });
      return;
    }

    setNewPass('');
    setConfirmPass('');
    setAlert({
      kind: 'success',
      msg: 'Password updated in Supabase Auth. Return to Admin Login and verify Step 2 OTP to enter.',
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <main id="main-content" className="w-full max-w-md flex flex-col gap-5">
        <div className="bg-surface border border-outline rounded-lg p-6 sm:p-8 flex flex-col gap-6">
          <div className="border-b border-outline pb-4 text-center flex flex-col items-center gap-2">
            <img
              src="/assets/logo/lakshy-logo-transparent.webp"
              alt="Lakshy Saree Draping"
              className="h-12 w-auto object-contain"
            />
            <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold-text">
              Admin Account Recovery
            </span>
          </div>

          {alert && (
            <div
              role="alert"
              className={`rounded p-3.5 text-body-sm flex items-start gap-2.5 border ${
                alert.kind === 'error'
                  ? 'bg-error-container text-on-error-container border-error'
                  : alert.kind === 'info'
                    ? 'bg-info-container text-on-info-container border-info'
                    : 'bg-success-container text-on-success-container border-success'
              }`}
            >
              <span className="material-symbols-outlined shrink-0 text-body-lg" aria-hidden="true">
                {alert.kind === 'error' ? 'error' : 'check_circle'}
              </span>
              <span>{alert.msg}</span>
            </div>
          )}

          {!recoveryMode ? (
            <form onSubmit={handleForgot} noValidate className="flex flex-col gap-5">
              <div>
                <h1 className="font-headline text-headline-md text-on-surface mb-1">Forgot Password</h1>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Enter your registered admin email to request a Supabase password recovery link.
                </p>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Admin Email *</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Enter admin email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] w-full rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60"
              >
                {busy ? 'Sending Link...' : 'Send Reset Link'}
              </button>
              <div className="pt-2 border-t border-outline text-center">
                <Link to="/admin/login" className="min-h-[44px] inline-flex items-center justify-center text-primary font-label text-label-md hover:underline">
                  Return to Admin Login
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleReset} noValidate className="flex flex-col gap-5">
              <div>
                <h1 className="font-headline text-headline-md text-on-surface mb-1">Set New Password</h1>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Choose a strong password (minimum 8 characters) for your Lakshy Saree Draping admin account.
                </p>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">New Password *</span>
                <div className="relative flex items-center">
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full min-h-[44px] pl-3.5 pr-12 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label="Toggle password"
                    className="absolute right-0.5 w-11 h-11 flex items-center justify-center text-on-surface-muted"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {showNew ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Confirm New Password *</span>
                <div className="relative flex items-center">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full min-h-[44px] pl-3.5 pr-12 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label="Toggle confirm password"
                    className="absolute right-0.5 w-11 h-11 flex items-center justify-center text-on-surface-muted"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {showConfirm ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] w-full rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60"
              >
                {busy ? 'Updating...' : 'Update Password'}
              </button>
              <Link
                to="/admin/login"
                className="min-h-[44px] w-full inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container"
              >
                Return to Admin Login
              </Link>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
