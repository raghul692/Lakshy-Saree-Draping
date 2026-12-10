import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import ModalDialog from '../../components/common/ModalDialog';
import { useToast } from '../../context/ToastContext';
import { callAdminOtpFunction, useAdminAuth } from '../../context/AdminAuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { logAdminAction } from '../../lib/auditLogger';

export default function ProfileSettings() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const {
    user,
    staffProfile,
    role,
    isOwner,
    maskedTarget,
    totpFactors,
    loadTotpFactors,
    logoutCurrent,
    logoutAllDevices,
  } = useAdminAuth();
  const { settings } = useSiteConfig();

  const [activeSessions, setActiveSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState('');
  const [loadingSessions, setLoadingSessions] = useState(false);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    const { status, data } = await callAdminOtpFunction('list_active_sessions', {
      scope: isOwner ? 'all' : 'self',
    });
    if (status === 200 && data?.ok) {
      setActiveSessions(data.sessions || []);
      setCurrentSessionId(data.currentSessionId || '');
    }
    setLoadingSessions(false);
  }, [isOwner]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleRevokeSession = async (targetSessionId) => {
    const { status, data } = await callAdminOtpFunction('revoke_session_id', { targetSessionId });
    if (status === 200 && data?.ok) {
      showToast('Device session revoked.', 'info');
      if (targetSessionId === currentSessionId) {
        await logoutCurrent();
        navigate('/admin/login', { replace: true });
        return;
      }
      await loadSessions();
    } else {
      showToast(data?.error || 'Could not revoke session.', 'error');
    }
  };

  const [newPw, setNewPw] = useState('');
  const [confPw, setConfPw] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [pwFeedback, setPwFeedback] = useState(null);

  // TOTP MFA Enrollment State
  const [enrollData, setEnrollData] = useState(null); // { id, totp: { qr_code, secret, uri } }
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);

  const [globalSignOutModal, setGlobalSignOutModal] = useState(false);

  const handlePwSubmit = async (e) => {
    e.preventDefault();
    if (newPw.length < 8 || newPw !== confPw) {
      setPwFeedback({
        kind: 'error',
        msg: 'Please enter matching new passwords (minimum 8 characters).',
      });
      showToast('Please check your matching new passwords.', 'error');
      return;
    }

    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase) return;
    setSavingPw(true);
    setPwFeedback(null);
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setSavingPw(false);

    if (error) {
      setPwFeedback({ kind: 'error', msg: error.message || 'Unable to update password.' });
      showToast(error.message || 'Password update failed.', 'error');
      return;
    }

    await logAdminAction({
      action: 'AUTH_PASSWORD_CHANGED',
      targetType: 'auth_user',
      targetId: user?.id || '',
      summary: 'Admin password updated in Supabase Auth',
    });

    setNewPw('');
    setConfPw('');
    setPwFeedback({ kind: 'success', msg: 'Admin password updated in Supabase Auth.' });
    showToast('Admin password updated successfully.', 'success');
  };

  const handleStartTotpEnroll = async () => {
    const supabase = await getSupabase();
    if (!supabase || mfaBusy) return;
    setMfaBusy(true);
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: 'Lakshy Studio Authenticator',
    });
    setMfaBusy(false);
    if (error || !data) {
      showToast(error?.message || 'Could not start Authenticator setup.', 'error');
      return;
    }
    setEnrollData(data);
    setTotpVerifyCode('');
  };

  const handleVerifyTotpEnroll = async (e) => {
    e.preventDefault();
    const supabase = await getSupabase();
    if (!enrollData || !supabase || mfaBusy) return;
    const code = totpVerifyCode.replace(/\D/g, '');
    if (code.length !== 6) {
      showToast('Enter the 6-digit code from your Authenticator app.', 'error');
      return;
    }
    setMfaBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: enrollData.id,
      code,
    });
    setMfaBusy(false);
    if (error) {
      showToast(error.message || 'Verification failed. Try the current code.', 'error');
      return;
    }
    await logAdminAction({
      action: 'AUTH_TOTP_ENROLLED',
      targetType: 'auth_factor',
      targetId: enrollData.id,
      summary: 'Enrolled Authenticator App (TOTP) 2FA factor',
    });
    setEnrollData(null);
    setTotpVerifyCode('');
    await loadTotpFactors();
    showToast('Authenticator App (TOTP) enabled! Available on next Step 2 login.', 'success');
  };

  const handleRemoveTotp = async (factorId) => {
    const supabase = await getSupabase();
    if (!supabase || mfaBusy) return;
    setMfaBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    setMfaBusy(false);
    if (error) {
      showToast(error.message || 'Could not remove Authenticator factor', 'error');
      return;
    }
    await logAdminAction({
      action: 'AUTH_TOTP_REMOVED',
      targetType: 'auth_factor',
      targetId: factorId,
      summary: 'Removed Authenticator App (TOTP) factor',
    });
    await loadTotpFactors();
    showToast('Authenticator App removed. Email OTP remains mandatory.', 'info');
  };

  const handleGlobalSignOut = async () => {
    setGlobalSignOutModal(false);
    await logoutAllDevices();
    showToast('All active sessions across devices have been signed out.', 'info');
    navigate('/admin/login', { replace: true });
  };

  return (
    <AdminLayout title="Account & 2FA Security">
      <div className="max-w-4xl flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">Admin Account &amp; 2FA Security</h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Manage admin credentials, Two-Step Verification methods, and global device sessions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setGlobalSignOutModal(true)}
              className="min-h-[44px] px-4 rounded border border-error/50 bg-error-container text-on-error-container font-label text-label-sm inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">devices</span>
              <span>Sign Out All Devices</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await logoutCurrent();
                navigate('/admin/login', { replace: true });
              }}
              className="min-h-[44px] px-4 rounded border border-outline text-on-surface-muted hover:text-error font-label text-label-sm inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
              <span>Logout</span>
            </button>
          </div>
        </div>

        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">Verified Identity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Staff Identity &amp; Role</span>
              <p className="font-body text-body-md text-on-surface">
                {staffProfile?.displayName || 'Studio Staff'} ·{' '}
                <span className="font-mono text-[12px] uppercase text-primary">{role || 'owner'}</span>
              </p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Login Email</span>
              <p className="font-mono text-mono-md text-on-surface">{user?.email || 'admin@lakshysareedraping.com'}</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">2FA Email OTP Target</span>
              <p className="font-mono text-mono-md text-on-surface">{maskedTarget || settings.contact_email}</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Idle Auto-Lock Policy</span>
              <p className="font-body text-body-md text-success font-medium">Active · 30 Minutes Inactivity Timeout</p>
            </div>
          </div>
        </section>

        {/* Two-Factor Authentication Card */}
        <section className="bg-surface border border-antique-gold/50 rounded-lg p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-3">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">Two-Step Verification (2FA)</h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Email OTP (6-digit, 5m TTL, max 3 tries) is always mandatory. Optionally pair an Authenticator App (TOTP).
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
              Enforced
            </span>
          </div>

          {totpFactors.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-success/40 bg-success-container/30 p-4">
              <div>
                <p className="font-title text-title-md text-on-surface">Authenticator App (TOTP) Connected</p>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Factor ID: <span className="font-mono">{totpFactors[0].id}</span>
                </p>
              </div>
              <button
                type="button"
                disabled={mfaBusy}
                onClick={() => handleRemoveTotp(totpFactors[0].id)}
                className="min-h-[44px] px-4 rounded border border-error/50 text-error font-label text-label-sm"
              >
                Remove Authenticator
              </button>
            </div>
          ) : enrollData ? (
            <form onSubmit={handleVerifyTotpEnroll} className="rounded border border-outline bg-surface-container-low p-4 flex flex-col sm:flex-row gap-5 items-center">
              <img
                src={enrollData.totp.qr_code}
                alt="Scan QR code with Google Authenticator or Authy"
                className="w-40 h-40 rounded border border-outline bg-white p-2 shrink-0"
              />
              <div className="flex flex-col gap-3 flex-1 min-w-0">
                <p className="font-body text-body-sm text-on-surface">
                  Scan this QR code in Google Authenticator, Authy, or 1Password, then enter the 6-digit code to activate:
                </p>
                <p className="font-mono text-[12px] text-on-surface-muted break-all">
                  Manual Key: {enrollData.totp.secret}
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    aria-label="6-digit authenticator code"
                    maxLength={6}
                    value={totpVerifyCode}
                    onChange={(e) => setTotpVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-36 min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono text-center tracking-widest"
                  />
                  <button type="submit" disabled={mfaBusy} className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-sm">
                    Verify &amp; Activate
                  </button>
                  <button type="button" onClick={() => setEnrollData(null)} className="min-h-[44px] px-3 rounded border border-outline font-label text-label-sm">
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div>
              <button
                type="button"
                disabled={mfaBusy}
                onClick={handleStartTotpEnroll}
                className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container inline-flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">qr_code_2</span>
                <span>Enroll Authenticator App (TOTP)</span>
              </button>
            </div>
          )}
        </section>

        {/* Active 2FA Device Sessions */}
        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-3">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">Active 2FA Sessions</h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Verified devices currently holding active studio access tokens.
              </p>
            </div>
            <button
              type="button"
              onClick={loadSessions}
              className="min-h-[44px] px-3.5 rounded border border-outline-strong font-label text-label-sm text-primary hover:bg-surface-container"
            >
              Refresh
            </button>
          </div>
          {loadingSessions ? (
            <p className="font-body text-body-sm text-on-surface-muted">Loading active 2FA sessions...</p>
          ) : activeSessions.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-muted">No active 2FA sessions recorded.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {activeSessions.map((s) => {
                const isCurrent = s.session_id === currentSessionId;
                return (
                  <div key={s.session_id} className="rounded border border-outline bg-surface-container-low p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[12px] text-primary break-all">
                        {s.session_id} {isCurrent && <span className="ml-1 px-2 py-0.5 rounded bg-success-container text-on-success-container font-label text-[10px]">Current Device</span>}
                      </p>
                      <p className="font-body text-[12px] text-on-surface-muted">
                        Method: <strong className="uppercase">{s.method}</strong> · Last active: {new Date(s.last_activity_at).toLocaleString()} · Expires: {new Date(s.expires_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(s.session_id)}
                      className="min-h-[44px] px-3.5 rounded border border-error/50 text-error font-label text-label-sm hover:bg-error-container shrink-0"
                    >
                      {isCurrent ? 'Revoke & Sign Out' : 'Revoke Session'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Change Password */}
        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-5">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">Change Admin Password</h2>
          {pwFeedback && (
            <div
              role="alert"
              className={`rounded p-3 text-body-sm border ${
                pwFeedback.kind === 'error'
                  ? 'bg-error-container border-error text-on-error-container'
                  : 'bg-success-container border-success text-on-success-container'
              }`}
            >
              {pwFeedback.msg}
            </div>
          )}
          <form onSubmit={handlePwSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-on-surface">New Password (min 8 chars)</span>
              <input
                type="password"
                minLength={8}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-on-surface">Confirm New Password</span>
              <input
                type="password"
                minLength={8}
                value={confPw}
                onChange={(e) => setConfPw(e.target.value)}
                className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong"
              />
            </label>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={savingPw}
                className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-60"
              >
                {savingPw ? 'Updating...' : 'Update Admin Password'}
              </button>
            </div>
          </form>
        </section>
      </div>

      <ModalDialog open={globalSignOutModal} onClose={() => setGlobalSignOutModal(false)} titleId="global-signout-title" maxWidthClass="max-w-md">
        <h2 id="global-signout-title" className="font-headline text-headline-md text-on-surface">
          Sign Out From All Devices?
        </h2>
        <p className="font-body text-body-md text-on-surface-muted">
          This revokes every active Supabase session and 2FA verification token across all browsers and phones immediately.
        </p>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => setGlobalSignOutModal(false)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
          <button type="button" onClick={handleGlobalSignOut} className="min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-md">Sign Out Everywhere</button>
        </div>
      </ModalDialog>
    </AdminLayout>
  );
}
