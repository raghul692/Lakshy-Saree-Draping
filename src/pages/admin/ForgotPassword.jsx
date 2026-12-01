import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import BackButton from '../../components/common/BackButton';

export default function ForgotPassword() {
  const [view, setView] = useState('forgot');
  const [email, setEmail] = useState('owner@lakshydraping.example');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [alert, setAlert] = useState(null);

  const switchView = (next) => {
    setAlert(null);
    setView(next);
  };

  const handleForgot = (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setAlert({ kind: 'error', msg: 'Please enter a valid admin email address.' });
      return;
    }
    setAlert({
      kind: 'success',
      msg: 'Reset link sent! Check your admin inbox, or switch to "B. Reset Password" to continue.',
    });
  };

  const handleReset = (e) => {
    e.preventDefault();
    if (newPass.length < 8) {
      setAlert({ kind: 'error', msg: 'Password must be at least 8 characters long.' });
      return;
    }
    if (newPass !== confirmPass) {
      setAlert({ kind: 'error', msg: 'Passwords do not match. Please re-enter.' });
      return;
    }
    setAlert({
      kind: 'success',
      msg: 'Password updated successfully. You may now return to Admin Login.',
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background text-on-surface">
      <div className="w-full max-w-md flex flex-col gap-5">
        <BackButton fallbackTo="/admin/login" label="Back to Login" className="self-start" />
        <div className="bg-surface border border-outline rounded-lg p-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => switchView('forgot')}
            className={
              view === 'forgot'
                ? 'min-h-[40px] px-4 rounded bg-primary text-on-primary font-label text-label-md'
                : 'min-h-[40px] px-4 rounded text-on-surface-muted font-label text-label-md hover:text-primary'
            }
          >
            A. Forgot Password
          </button>
          <button
            type="button"
            onClick={() => switchView('reset')}
            className={
              view === 'reset'
                ? 'min-h-[40px] px-4 rounded bg-primary text-on-primary font-label text-label-md'
                : 'min-h-[40px] px-4 rounded text-on-surface-muted font-label text-label-md hover:text-primary'
            }
          >
            B. Reset Password
          </button>
        </div>

        <div className="bg-surface border border-outline rounded-lg p-6 sm:p-8 flex flex-col gap-6">
          <div className="border-b border-outline pb-4 text-center">
            <span className="font-display text-headline-lg text-primary block">Lakshy Saree Draping</span>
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
                  : 'bg-success-container text-on-success-container border-success'
              }`}
            >
              <span className="material-symbols-outlined shrink-0 text-body-lg" aria-hidden="true">
                {alert.kind === 'error' ? 'error' : 'check_circle'}
              </span>
              <span>{alert.msg}</span>
            </div>
          )}

          {view === 'forgot' ? (
            <form onSubmit={handleForgot} noValidate className="flex flex-col gap-5">
              <div>
                <h1 className="font-headline text-headline-md text-on-surface mb-1">Forgot Password</h1>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Enter your admin email address to receive a password reset link.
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
              <button
                type="submit"
                className="min-h-[44px] w-full rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
              >
                Send Reset Link
              </button>
              <div className="flex items-center justify-between text-body-sm pt-2 border-t border-outline">
                <Link to="/admin/login" className="text-primary font-label hover:underline">
                  Back to Login
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    setAlert({
                      kind: 'error',
                      msg: 'No admin account was found for that email address, or the mail service is unavailable.',
                    })
                  }
                  className="text-on-surface-muted hover:text-error underline"
                >
                  Test Error State
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleReset} noValidate className="flex flex-col gap-5">
              <div>
                <h1 className="font-headline text-headline-md text-on-surface mb-1">Set New Password</h1>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Create a strong new password for your Lakshy Saree Draping admin account.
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
                    className="absolute right-1 w-10 h-10 flex items-center justify-center text-on-surface-muted"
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
                    className="absolute right-1 w-10 h-10 flex items-center justify-center text-on-surface-muted"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {showConfirm ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>
              <button
                type="submit"
                className="min-h-[44px] w-full rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
              >
                Update Password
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
      </div>
    </div>
  );
}
