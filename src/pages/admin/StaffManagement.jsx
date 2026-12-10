import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import ModalDialog from '../../components/common/ModalDialog';
import { callAdminOtpFunction, useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../context/ToastContext';

const ROLE_OPTIONS = [
  { value: 'draping_artist', label: 'Draping Artist', desc: 'Views only assigned bridal sessions, venue map & checklist' },
  { value: 'studio_artisan', label: 'Studio Artisan', desc: 'Views only assigned saree items (-S01) with zero PII or INR' },
  { value: 'owner', label: 'Owner / Super Admin', desc: 'Full business, financial, CMS, analytics & staff control' },
];

const ROLE_BADGE = {
  owner: 'bg-plum-deep text-gold-container border border-antique-gold/60',
  draping_artist: 'bg-gold-container text-on-gold-container border border-antique-gold/50',
  studio_artisan: 'bg-info-container text-on-info-container border border-info/40',
};

export default function StaffManagement() {
  const { staffProfile } = useAdminAuth();
  const { showToast } = useToast();

  const [staff, setStaff] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('draping_artist');
  const [artistId, setArtistId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingRow, setEditingRow] = useState(null);
  const [editRole, setEditRole] = useState('draping_artist');
  const [editArtistId, setEditArtistId] = useState('');
  const [editName, setEditName] = useState('');

  const [revokeTarget, setRevokeTarget] = useState(null);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    const { status, data } = await callAdminOtpFunction('list_staff');
    if (status === 200 && data?.ok) {
      setStaff(data.staff || []);
      setArtists(data.artists || []);
    } else if (data?.error) {
      showToast(data.error, 'error');
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      showToast('Enter a staff email address.', 'error');
      return;
    }
    setSubmitting(true);
    const { status, data } = await callAdminOtpFunction('invite_staff', {
      email: email.trim(),
      displayName: displayName.trim(),
      role,
      artistId: role === 'draping_artist' ? artistId || null : null,
    });
    setSubmitting(false);
    if (status === 200 && data?.ok) {
      showToast(data.message || `Invited ${email.trim()} as ${role}`, 'success');
      setInviteOpen(false);
      setEmail('');
      setDisplayName('');
      setArtistId('');
      await loadStaff();
    } else {
      showToast(data?.error || 'Could not invite staff member.', 'error');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingRow) return;
    setSubmitting(true);
    const { status, data } = await callAdminOtpFunction('update_staff', {
      staffId: editingRow.id,
      role: editRole,
      displayName: editName.trim(),
      artistId: editRole === 'draping_artist' ? editArtistId || null : null,
    });
    setSubmitting(false);
    if (status === 200 && data?.ok) {
      showToast(`Updated permissions for ${editingRow.email}.`, 'success');
      setEditingRow(null);
      await loadStaff();
    } else {
      showToast(data?.error || 'Could not update staff role.', 'error');
    }
  };

  const handleToggleRevoke = async () => {
    if (!revokeTarget) return;
    const reactivate = !revokeTarget.is_active;
    setSubmitting(true);
    const { status, data } = await callAdminOtpFunction('revoke_staff', {
      staffId: revokeTarget.id,
      reactivate,
    });
    setSubmitting(false);
    if (status === 200 && data?.ok) {
      showToast(
        reactivate
          ? `Reactivated access for ${revokeTarget.email}.`
          : `Revoked access and terminated active sessions for ${revokeTarget.email}.`,
        reactivate ? 'success' : 'info'
      );
      setRevokeTarget(null);
      await loadStaff();
    } else {
      showToast(data?.error || 'Could not update staff status.', 'error');
    }
  };

  return (
    <AdminLayout title="Staff Access & RBAC">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Studio Staff Accounts &amp; Role-Based Access (RBAC)
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Invite individual draping artists and pre-pleating artisans with mandatory 2FA and strict PostgreSQL RLS isolation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary inline-flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person_add</span>
            <span>Invite Staff Member</span>
          </button>
        </div>

        {/* Role Matrix Summary */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ROLE_OPTIONS.map((r) => (
            <div key={r.value} className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-1.5">
              <span className={`self-start px-2.5 py-0.5 rounded-full font-label text-[11px] ${ROLE_BADGE[r.value]}`}>
                {r.label}
              </span>
              <p className="font-body text-body-sm text-on-surface-muted">{r.desc}</p>
            </div>
          ))}
        </section>

        {loading ? (
          <div className="bg-surface border border-outline rounded-lg p-8 text-center text-on-surface-muted">
            Loading staff roster...
          </div>
        ) : (
          <div className="bg-surface border border-outline rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container border-b border-outline">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Staff Member</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Role</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Linked Artist Profile</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Status</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {staff.map((row) => {
                  const linkedArtist = artists.find((a) => a.id === row.artist_id);
                  const isSelf = staffProfile?.id === row.id;
                  return (
                    <tr key={row.id} className="hover:bg-surface-container-low">
                      <td className="px-4 py-3">
                        <p className="font-title text-title-md text-on-surface">
                          {row.display_name} {isSelf && <span className="text-[11px] font-label text-antique-gold-text">(You)</span>}
                        </p>
                        <p className="font-mono text-[12px] text-on-surface-muted">{row.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full font-label text-[11px] ${ROLE_BADGE[row.role] || ''}`}>
                          {row.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-muted">
                        {linkedArtist ? linkedArtist.name : row.role === 'draping_artist' ? 'Unlinked (Select Artist)' : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {row.is_active && !row.revoked_at ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px]">
                            {row.user_id ? 'Active · 2FA' : 'Invited (Pending)'}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-[11px]">
                            Revoked
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRow(row);
                              setEditRole(row.role);
                              setEditArtistId(row.artist_id || '');
                              setEditName(row.display_name || '');
                            }}
                            className="min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface font-label text-label-sm text-primary hover:bg-surface-container"
                          >
                            Edit Role
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => setRevokeTarget(row)}
                              className={`min-h-[44px] px-3.5 rounded border font-label text-label-sm ${
                                row.is_active
                                  ? 'border-error/50 bg-error-container text-on-error-container'
                                  : 'border-success/50 bg-success-container text-on-success-container'
                              }`}
                            >
                              {row.is_active ? 'Revoke' : 'Reactivate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      <ModalDialog open={inviteOpen} onClose={() => setInviteOpen(false)} titleId="invite-staff-title" maxWidthClass="max-w-md">
        <h2 id="invite-staff-title" className="font-headline text-headline-md text-on-surface">
          Invite Studio Staff Member
        </h2>
        <form onSubmit={handleInvite} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Work Email *</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g., anitha.drapist@lakshysareedraping.com"
              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Display Name *</span>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g., Anitha K."
              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Assigned Role *</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-label"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </label>
          {role === 'draping_artist' && (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Link to Team Artist Profile</span>
              <select
                value={artistId}
                onChange={(e) => setArtistId(e.target.value)}
                className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-label"
              >
                <option value="">Select Artist Profile...</option>
                {artists.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} ({a.role})</option>
                ))}
              </select>
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t border-outline">
            <button type="button" onClick={() => setInviteOpen(false)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-60">
              {submitting ? 'Sending Invite...' : 'Send Invite'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Edit Modal */}
      <ModalDialog open={Boolean(editingRow)} onClose={() => setEditingRow(null)} titleId="edit-staff-title" maxWidthClass="max-w-md">
        <h2 id="edit-staff-title" className="font-headline text-headline-md text-on-surface">
          Edit Staff Role ({editingRow?.email})
        </h2>
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Display Name</span>
            <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Role</span>
            <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface">
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </label>
          {editRole === 'draping_artist' && (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Linked Team Artist</span>
              <select value={editArtistId} onChange={(e) => setEditArtistId(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface">
                <option value="">Unlinked</option>
                {artists.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t border-outline">
            <button type="button" onClick={() => setEditingRow(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
            <button type="submit" disabled={submitting} className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md">Save Role</button>
          </div>
        </form>
      </ModalDialog>

      {/* Revoke / Reactivate Modal */}
      <ModalDialog open={Boolean(revokeTarget)} onClose={() => setRevokeTarget(null)} titleId="revoke-staff-title" maxWidthClass="max-w-md">
        <h2 id="revoke-staff-title" className="font-headline text-headline-md text-on-surface">
          {revokeTarget?.is_active ? 'Revoke Staff Access?' : 'Reactivate Staff Access?'}
        </h2>
        <p className="font-body text-body-sm text-on-surface-muted">
          {revokeTarget?.is_active
            ? `Disabling ${revokeTarget?.email} immediately revokes all active 2FA sessions and blocks access while preserving historical audit logs.`
            : `Restoring ${revokeTarget?.email} allows them to sign in again with mandatory 2FA.`}
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => setRevokeTarget(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleToggleRevoke}
            className={`min-h-[44px] px-5 rounded font-label text-label-md ${
              revokeTarget?.is_active ? 'bg-error text-on-error' : 'bg-primary text-on-primary'
            }`}
          >
            {revokeTarget?.is_active ? 'Confirm Revoke' : 'Confirm Reactivate'}
          </button>
        </div>
      </ModalDialog>
    </AdminLayout>
  );
}
