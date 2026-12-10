import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    session,
    twoFaVerified,
    checking,
    maskedTarget,
    totpFactors,
    roleHomeRoute,
    signInPassword,
    sendEmailOtp,
    verifyEmailOtp,
    verifyTotpCode,
    logoutCurrent,
  } = useAdminAuth();

  const [step, setStep] = useState(searchParams.get('step') === 'verify' ? 2 : 1);
  const [method, setMethod] = useState('email'); // 'email' | 'totp'
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [lockoutSec, setLockoutSec] = useState(0);
  const [alert, setAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  const requestedFrom = location.state?.from?.pathname;
  const from =
    requestedFrom && requestedFrom !== '/admin/overview' ? requestedFrom : roleHomeRoute || '/admin/overview';

  useEffect(() => {
    if (!checking && session && twoFaVerified) {
      navigate(from, { replace: true });
    } else if (!checking && session && !twoFaVerified && step !== 2) {
      setStep(2);
    }
  }, [checking, session, twoFaVerified, from, navigate, step]);

  const timerActive = cooldown > 0 || lockoutSec > 0;
  useEffect(() => {
    if (!timerActive) return undefined;
    const t = setInterval(() => {
      setCooldown((c) => Math.max(0, c - 1));
      setLockoutSec((l) => Math.max(0, l - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [timerActive]);

  // Automatically trigger initial OTP send when reaching Step 2 in Email OTP mode
  const [autoSentForSession, setAutoSentForSession] = useState('');
  useEffect(() => {
    if (step === 2 && session?.access_token && method === 'email' && autoSentForSession !== session.access_token) {
      setAutoSentForSession(session.access_token);
      sendEmailOtp(false).then((res) => {
        if (res.status === 429 && res.data?.retryAfterSeconds) {
          setLockoutSec(res.data.retryAfterSeconds);
          setAlert({ icon: 'lock_clock', text: res.data.error });
        } else if (res.data?.ok) {
          setCooldown(res.data.cooldownSeconds || 60);
        } else if (res.data?.error) {
          setAlert({ icon: 'error', text: res.data.error });
        }
      }).catch(() => { });
    }
  }, [step, session, method, autoSentForSession, sendEmailOtp]);

  const handleStep1Submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setAlert({ icon: 'error', text: 'Please enter both your admin email and password.' });
      return;
    }
    if (busy || lockoutSec > 0) return;
    setAlert(null);
    setOtpCode('');
    setBusy(true);

    const res = await signInPassword(email, password);
    setBusy(false);

    if (!res.ok) {
      setAlert({ icon: 'error', text: res.error });
      return;
    }

    if (res.verified) {
      navigate(from, { replace: true });
      return;
    }

    setStep(2);
    setPassword('');
    setAlert(null);
  };

  const handleResendOtp = async () => {
    if (busy || cooldown > 0 || lockoutSec > 0) return;
    setBusy(true);
    setAlert(null);
    const res = await sendEmailOtp(true);
    setBusy(false);
    if (res.data?.ok) {
      setCooldown(res.data.cooldownSeconds || 60);
      setAlert({ icon: 'mark_email_read', kind: 'info', text: `New 6-digit code sent to ${res.data.maskedTarget}.` });
    } else {
      if (res.data?.retryAfterSeconds) setCooldown(res.data.retryAfterSeconds);
      setAlert({ icon: 'error', text: res.data?.error || 'Could not resend verification code.' });
    }
  };

  const handleStep2Submit = async (e) => {
    e.preventDefault();
    const clean = otpCode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setAlert({ icon: 'error', text: 'Enter the 6-digit numeric verification code.' });
      return;
    }
    if (busy || lockoutSec > 0) return;
    setBusy(true);
    setAlert(null);

    if (method === 'totp' && totpFactors.length > 0) {
      const res = await verifyTotpCode(totpFactors[0].id, clean);
      setBusy(false);
      if (!res.ok) {
        setAlert({ icon: 'error', text: res.error });
        return;
      }
      navigate(from, { replace: true });
      return;
    }

    const res = await verifyEmailOtp(clean);
    setBusy(false);
    if (res.status === 200 && res.data?.verified) {
      navigate(from, { replace: true });
      return;
    }

    if (res.status === 429) {
      const retrySec = Number(res.data?.retryAfterSeconds);
      setLockoutSec(Number.isFinite(retrySec) && retrySec > 0 ? retrySec : 900);
    }
    setAlert({ icon: 'error', text: res.data?.error || 'Verification failed. Check your code and try again.' });
  };

  const handleSwitchAccount = async () => {
    await logoutCurrent();
    setStep(1);
    setOtpCode('');
    setAutoSentForSession('');
    setAlert(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <main id="main-content" className="w-full max-w-md bg-surface border border-outline rounded-lg p-6 sm:p-8 flex flex-col gap-6 shadow-xs">
        <div className="border-b border-outline pb-4 text-center flex flex-col items-center gap-2">
          <img
            src="/assets/logo/lakshy-logo-transparent.webp"
            alt="Lakshy Saree Draping"
            className="h-14 w-auto object-contain"
          />
          <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold-text">
            Admin Control Center · 2FA Protected
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-center font-label text-label-sm">
          <div className={`py-1.5 px-2 rounded border ${step === 1 ? 'border-primary bg-primary/10 text-primary' : 'border-success bg-success-container/40 text-success'}`}>
            1. Password {step === 2 ? '✓' : ''}
          </div>
          <div className={`py-1.5 px-2 rounded border ${step === 2 ? 'border-primary bg-primary/10 text-primary' : 'border-outline text-on-surface-muted'}`}>
            2. 6-Digit Verification
          </div>
        </div>

        {alert && (
          <div
            role="alert"
            className={`rounded p-3.5 text-body-sm flex items-start gap-2.5 border ${alert.kind === 'info'
                ? 'bg-info-container text-on-info-container border-info'
                : 'bg-error-container text-on-error-container border-error'
              }`}
          >
            <span className="material-symbols-outlined shrink-0 text-body-lg" aria-hidden="true">
              {alert.icon}
            </span>
            <span>{alert.text}</span>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleStep1Submit} className="flex flex-col gap-5" noValidate>
            <div>
              <h1 className="font-headline text-headline-md text-on-surface mb-1">Admin Sign In</h1>
              <p className="font-body text-body-sm text-on-surface-muted">
                Step 1 of 2: Verify your primary studio credentials before receiving your security code.
              </p>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Admin Email *</span>
              <input
                type="email"
                inputMode="email"
                required
                autoComplete="email"
                placeholder="Enter Admin Email..."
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
                  autoComplete="current-password"
                  placeholder="Enter Admin Password..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] pl-3.5 pr-12 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Show or hide password"
                  className="absolute right-0.5 w-11 h-11 flex items-center justify-center text-on-surface-muted hover:text-primary"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {showPass ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between gap-2 text-body-sm">
              <span className="font-body text-on-surface-muted">30m idle auto-lock active</span>
              <button
                type="button"
                onClick={() => navigate('/admin/forgot-password')}
                className="font-label text-label-md text-primary hover:underline min-h-[44px] px-2 -mr-2 inline-flex items-center"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={busy || lockoutSec > 0}
              className="min-h-[44px] w-full rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60"
            >
              {busy ? 'Verifying Credentials...' : lockoutSec > 0 ? `Locked (${lockoutSec}s)` : 'Continue to Step 2 Verification'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleStep2Submit} className="flex flex-col gap-5" noValidate>
            <div>
              <h1 className="font-headline text-headline-md text-on-surface mb-1">Two-Step Verification</h1>
              <p className="font-body text-body-sm text-on-surface-muted">
                {method === 'totp'
                  ? 'Enter the 6-digit code from your Authenticator App.'
                  : `Enter the 6-digit security code sent to ${maskedTarget || 'your verified owner email'}. Expires in 5 minutes.`}
              </p>
            </div>

            {totpFactors.length > 0 && (
              <div className="grid grid-cols-2 gap-2 rounded border border-outline p-1 bg-surface-container">
                <button
                  type="button"
                  onClick={() => { setMethod('email'); setOtpCode(''); setAlert(null); }}
                  aria-pressed={method === 'email'}
                  className={`min-h-[44px] rounded font-label text-label-sm ${method === 'email' ? 'bg-primary text-on-primary' : 'text-on-surface-muted'}`}
                >
                  Email OTP
                </button>
                <button
                  type="button"
                  onClick={() => { setMethod('totp'); setOtpCode(''); setAlert(null); }}
                  aria-pressed={method === 'totp'}
                  className={`min-h-[44px] rounded font-label text-label-sm ${method === 'totp' ? 'bg-primary text-on-primary' : 'text-on-surface-muted'}`}
                >
                  Authenticator App
                </button>
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">6-Digit Verification Code *</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                autoComplete="one-time-code"
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full min-h-[48px] px-4 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-headline-md tracking-[0.35em] text-center tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>

            <button
              type="submit"
              disabled={busy || lockoutSec > 0}
              className="min-h-[44px] w-full rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60"
            >
              {busy ? 'Confirming Code...' : lockoutSec > 0 ? `Locked (${lockoutSec}s)` : 'Verify & Unlock Dashboard'}
            </button>
            {lockoutSec > 0 && (
              <p role="status" className="font-mono text-label-sm text-error text-center tabular-nums">
                Too many attempts. Retry allowed in {lockoutSec}s ({Math.floor(lockoutSec / 60)}:{String(lockoutSec % 60).padStart(2, '0')}).
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline text-body-sm">
              {method === 'email' ? (
                <button
                  type="button"
                  disabled={busy || cooldown > 0 || lockoutSec > 0}
                  onClick={handleResendOtp}
                  className="font-label text-label-md text-primary hover:underline disabled:text-on-surface-muted disabled:no-underline min-h-[44px]"
                >
                  {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend 6-digit code'}
                </button>
              ) : (
                <span className="text-on-surface-muted">TOTP Authenticator active</span>
              )}
              <button
                type="button"
                onClick={handleSwitchAccount}
                className="font-label text-label-md text-on-surface-muted hover:text-error min-h-[44px]"
              >
                Cancel / Switch Account
              </button>
            </div>
          </form>
        )}

        <div className="pt-3 border-t border-outline text-center">
          <Link to="/" className="min-h-[44px] inline-flex items-center justify-center font-label text-label-sm text-on-surface-muted hover:text-primary">
            Return to Lakshy Studio Website
          </Link>
        </div>
      </main>
    </div>
  );
}
