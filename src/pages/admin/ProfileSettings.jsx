import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../context/ToastContext';
import { clearAdminSession } from '../../components/auth/ProtectedRoute';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';

export default function ProfileSettings() {
  const { showToast } = useToast();
  const [adminEmail, setAdminEmail] = useState('admin@lakshysareedraping.com');
  const [newPw, setNewPw] = useState('');
  const [confPw, setConfPw] = useState('');
  const [saving, setSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState(null);
  const [logoutModal, setLogoutModal] = useState(false);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getUser().then(({ data }) => {
        if (data?.user?.email) setAdminEmail(data.user.email);
      });
    }
  }, []);

  useEffect(() => {
    if (!logoutModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLogoutModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [logoutModal]);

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

    if (!isSupabaseConfigured || !supabase) {
      setPwFeedback({ kind: 'error', msg: 'Supabase Auth is not configured in this environment.' });
      return;
    }

    setSaving(true);
    setPwFeedback(null);
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setSaving(false);

    if (error) {
      setPwFeedback({ kind: 'error', msg: error.message || 'Unable to update password.' });
      showToast(error.message || 'Password update failed.', 'error');
      return;
    }

    setNewPw('');
    setConfPw('');
    setPwFeedback({ kind: 'success', msg: 'Admin password updated in Supabase Auth.' });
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
          <button
            type="button"
            onClick={() => setLogoutModal(true)}
            className="min-h-[44px] px-4 rounded border border-outline text-on-surface-muted hover:text-error font-label text-label-sm inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">logout</span>
            <span>Logout</span>
          </button>
        </div>

        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">Owner Account</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Owner Name</span>
              <p className="font-body text-body-md text-on-surface">Mrs. Poonguzhali</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Admin Login Email</span>
              <p className="font-mono text-mono-md text-on-surface">{adminEmail}</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Notification Email (Resend)</span>
              <p className="font-mono text-mono-md text-on-surface">raghulraja2006@gmail.com</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Business WhatsApp / Phone</span>
              <p className="font-mono text-mono-md text-on-surface tabular-nums">8946092718</p>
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
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60 self-start"
            >
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>

        {logoutModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4"
          >
            <div className="bg-surface border border-outline rounded-lg p-6 max-w-sm w-full flex flex-col gap-4">
              <h3 id="logout-dialog-title" className="font-headline text-headline-md text-on-surface">
                Sign Out of Admin Portal?
              </h3>
              <p className="font-body text-body-sm text-on-surface-muted">
                You will need to sign in again with your Supabase Admin credentials.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLogoutModal(false)}
                  className="min-h-[40px] px-4 rounded border border-outline font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await clearAdminSession();
                    window.location.href = '/admin/login';
                  }}
                  className="min-h-[40px] px-4 rounded bg-error text-on-error font-label text-label-md"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
