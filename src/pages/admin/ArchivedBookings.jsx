import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import ModalDialog from '../../components/common/ModalDialog';
import { useBooking } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';

export default function ArchivedBookings() {
  const { bookings, archiveBooking } = useBooking();
  const { showToast } = useToast();
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [restoring, setRestoring] = useState(false);

  const archivedRows = useMemo(() => bookings.filter((b) => b.archived), [bookings]);

  const confirmRestore = async () => {
    if (!restoreTarget || restoring) return;
    setRestoring(true);
    const res = await archiveBooking(restoreTarget.ref, false);
    setRestoring(false);
    if (!res.ok) {
      showToast(res.error || 'Failed to restore booking', 'error');
      return;
    }
    showToast(`Record ${restoreTarget.ref} restored to active Bookings.`, 'success');
    setRestoreTarget(null);
  };

  return (
    <AdminLayout title="Archived Records">
      <div>
        <Link to="/admin/bookings" className="min-h-[44px] inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline mb-2">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span>Back to Active Bookings</span>
        </Link>
        <h1 className="font-headline text-headline-lg text-on-surface">Archived Records</h1>
        <p className="font-body text-body-sm text-on-surface-muted">
          Archive is soft-deleted from active booking queues. Restoring returns a record to active Bookings with its status and ledger intact.
        </p>
      </div>

      {archivedRows.length === 0 ? (
        <div className="bg-surface border border-outline rounded-lg p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">inventory_2</span>
          <h2 className="font-headline text-headline-md text-on-surface">No Archived Bookings</h2>
          <p className="font-body text-body-sm text-on-surface-muted max-w-md">
            Records you archive from Booking Details appear here for audit retention and 1-click restoration.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden md:block bg-surface border border-outline rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container border-b border-outline">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Booking Ref</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Customer</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Service &amp; Date</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Status</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {archivedRows.map((row) => (
                  <tr key={row.ref} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3.5 font-mono text-mono-md tabular-nums">{row.ref}</td>
                    <td className="px-4 py-3.5 font-body text-body-md">
                      {row.name}
                      <span className="block font-mono text-[12px] text-on-surface-muted tabular-nums">
                        {row.cc || '+91'} {row.phone}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-body text-body-sm tabular-nums">
                      {row.serviceShort || row.service} · {row.date || 'TBD'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-3 py-1 rounded-full bg-surface-container-high text-on-surface font-label text-label-sm">
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 flex items-center gap-3">
                      <Link
                        to={`/admin/booking-details?ref=${encodeURIComponent(row.ref)}`}
                        className="min-h-[44px] px-2 inline-flex items-center font-label text-label-md text-primary hover:underline"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => setRestoreTarget(row)}
                        className="min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-surface-container"
                      >
                        Restore
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden flex flex-col gap-3">
            {archivedRows.map((row) => (
              <article key={row.ref} className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-md text-primary tabular-nums">{row.ref}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface font-label text-[11px]">
                    {row.status}
                  </span>
                </div>
                <div>
                  <p className="font-title text-title-md text-on-surface">{row.name}</p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {row.serviceShort || row.service} · {row.date || 'TBD'}
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-2 border-t border-outline">
                  <Link
                    to={`/admin/booking-details?ref=${encodeURIComponent(row.ref)}`}
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center rounded border border-outline-strong text-primary font-label text-label-md"
                  >
                    View
                  </Link>
                  <button
                    type="button"
                    onClick={() => setRestoreTarget(row)}
                    className="min-h-[44px] flex-1 rounded bg-primary text-on-primary font-label text-label-md"
                  >
                    Restore
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <ModalDialog open={Boolean(restoreTarget)} onClose={() => setRestoreTarget(null)} titleId="restore-booking-title" maxWidthClass="max-w-md">
        <h2 id="restore-booking-title" className="font-headline text-headline-md text-on-surface">
          Restore Archived Booking?
        </h2>
        <p className="font-body text-body-md text-on-surface-muted">
          Restoring <span className="font-mono">{restoreTarget?.ref}</span> ({restoreTarget?.name}) returns it to active Bookings with its status ({restoreTarget?.status}) unchanged.
        </p>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => setRestoreTarget(null)}
            className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={restoring}
            onClick={confirmRestore}
            className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md disabled:opacity-60"
          >
            {restoring ? 'Restoring...' : 'Confirm Restore'}
          </button>
        </div>
      </ModalDialog>
    </AdminLayout>
  );
}
