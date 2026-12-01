import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../context/ToastContext';
import { clearAdminSession } from '../../components/auth/ProtectedRoute';

export default function ProfileSettings() {
  const { showToast } = useToast();
  const [unauth, setUnauth] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confPw, setConfPw] = useState('');
  const [pwFeedback, setPwFeedback] = useState(null);
  const [logoutModal, setLogoutModal] = useState(false);

  useEffect(() => {
    if (!logoutModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLogoutModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [logoutModal]);

  const handlePwSubmit = (e) => {
    e.preventDefault();
    if (!curPw || newPw.length < 8 || newPw !== confPw) {
      setPwFeedback({
        kind: 'error',
        msg: 'Please enter your current password and matching new passwords (minimum 8 characters).',
      });
      showToast('Please check your current and matching new passwords.', 'error');
      return;
    }
    setPwFeedback({ kind: 'success', msg: 'Admin password updated successfully.' });
    showToast('Admin password updated successfully.', 'success');
  };

  return (
    <AdminLayout title="Profile & Settings">
      <div className="max-w-4xl flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">Admin Profile &amp; Account Settings</h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Manage owner account details, password security, and session access.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUnauth((v) => !v)}
              className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-sm hover:bg-surface-container"
            >
              Preview Unauthorized State
            </button>
            <button
              type="button"
              onClick={() => setLogoutModal(true)}
              className="min-h-[44px] px-4 rounded border border-outline text-on-surface-muted hover:text-error font-label text-label-sm inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">logout</span>
              <span>Logout</span>
            </button>
          </div>
        </div>

        {unauth && (
          <div role="alert" className="bg-error-container border border-error rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">gpp_maybe</span>
              <div>
                <p className="font-title text-title-md text-on-error-container">Admin Session Expired or Unauthorized</p>
                <p className="font-body text-body-sm text-on-error-container">
                  Protected admin pages require an active owner login session.
                </p>
              </div>
            </div>
            <Link
              to="/admin/login"
              className="min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-md inline-flex items-center justify-center shrink-0"
            >
              Return to Admin Login
            </Link>
          </div>
        )}

        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">Owner Account</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Owner Name</span>
              <p className="font-body text-body-md text-on-surface">Mrs. Poonguzhali</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Admin Login Email</span>
              <p className="font-mono text-mono-md text-on-surface">owner@lakshydraping.example</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Notification Email (Resend)</span>
              <p className="font-mono text-mono-md text-on-surface">owner@lakshydraping.example</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Business WhatsApp / Phone</span>
              <p className="font-body text-body-md text-on-surface">8946092718</p>
            </div>
          </div>
        </section>

        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-5">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">Change Password</h2>

          {pwFeedback && (
            <div
              role="alert"
              className={`rounded p-3.5 text-body-sm flex items-start gap-2.5 border ${
                pwFeedback.kind === 'success'
                  ? 'bg-success-container text-on-success-container border-success'
                  : 'bg-error-container text-on-error-container border-error'
              }`}
            >
              <span className="material-symbols-outlined shrink-0" aria-hidden="true">
                {pwFeedback.kind === 'success' ? 'check_circle' : 'error'}
              </span>
              <span>{pwFeedback.msg}</span>
            </div>
          )}

          <form onSubmit={handlePwSubmit} noValidate className="flex flex-col gap-4 max-w-md">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Current Password *</span>
              <input
                type="password"
                required
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                placeholder="Enter current password"
                className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">New Password *</span>
              <input
                type="password"
                required
                minLength={8}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="Minimum 8 characters"
                className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Confirm New Password *</span>
              <input
                type="password"
                required
                minLength={8}
                value={confPw}
                onChange={(e) => setConfPw(e.target.value)}
                placeholder="Re-enter new password"
                className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="submit"
                className="min-h-[44px] px-6 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
              >
                Update Password
              </button>
              <button
                type="button"
                onClick={() =>
                  setPwFeedback({
                    kind: 'error',
                    msg: 'Current password is incorrect or passwords do not match.',
                  })
                }
                className="min-h-[44px] px-4 rounded border border-outline-strong text-on-surface-muted font-label text-label-sm hover:text-error"
              >
                Test Error State
              </button>
            </div>
          </form>
        </section>
      </div>

      {logoutModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-surface border border-outline rounded-lg max-w-sm w-full max-h-[90dvh] overflow-y-auto p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface">Log Out of Admin Portal?</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Your active session will end and you will be returned to the Admin Login page.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLogoutModal(false)}
                className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md"
              >
                Cancel
              </button>
              <Link
                to="/admin/login"
                onClick={clearAdminSession}
                className="min-h-[44px] px-5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md"
              >
                Confirm Logout
              </Link>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
