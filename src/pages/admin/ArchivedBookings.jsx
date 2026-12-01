import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../context/ToastContext';

export default function ArchivedBookings() {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const confirmRestore = () => {
    setModalOpen(false);
    setRestored(true);
    showToast('Record LSD-2026-0082 restored to active Bookings.', 'success');
  };

  return (
    <AdminLayout title="Archived">
      <div>
        <Link to="/admin/bookings" className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline mb-2">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span>Back to Active Bookings</span>
        </Link>
        <h1 className="font-headline text-headline-lg text-on-surface">Archived Records</h1>
        <p className="font-body text-body-sm text-on-surface-muted">
          <span className="font-label uppercase text-antique-gold-text mr-1.5">DEMO DATA</span> Archive is separate from operational status. Restoring returns a record to active lists.
        </p>
      </div>

      {restored && (
        <div className="bg-success-container border border-success rounded-lg p-4 text-body-sm text-on-success-container">
          Record <span className="font-mono">LSD-2026-0082</span> restored to active Bookings with its original Completed status intact.
        </div>
      )}

      <div className="hidden md:block bg-surface border border-outline rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container border-b border-outline">
            <tr>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Booking Ref</th>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Customer</th>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Service</th>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Status</th>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline">
            {!restored && (
              <tr className="hover:bg-surface-container-low">
                <td className="px-4 py-3.5 font-mono text-mono-md">LSD-2026-0082</td>
                <td className="px-4 py-3.5 font-body text-body-md">Lakshmi Bhat (DEMO DATA)</td>
                <td className="px-4 py-3.5 font-body text-body-md">Saree Pre-Pleating · 4 sarees</td>
                <td className="px-4 py-3.5">
                  <span className="px-3 py-1 rounded-full bg-surface-container-high text-on-surface font-label text-label-sm">
                    Completed
                  </span>
                </td>
                <td className="px-4 py-3.5 flex items-center gap-3">
                  <Link to="/admin/booking-details" className="font-label text-label-md text-primary hover:underline">
                    View
                  </Link>
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="min-h-[36px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-surface-container"
                  >
                    Restore
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!restored && (
        <div className="md:hidden flex flex-col gap-3">
          <article className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-mono-md text-primary">LSD-2026-0082</span>
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface font-label text-label-sm">
                Completed
              </span>
            </div>
            <div>
              <p className="font-title text-title-md text-on-surface">Lakshmi Bhat (DEMO DATA)</p>
              <p className="font-body text-body-sm text-on-surface-muted">Saree Pre-Pleating · 4 sarees</p>
            </div>
            <div className="flex items-center gap-3 pt-2 border-t border-outline">
              <Link
                to="/admin/booking-details"
                className="min-h-[44px] flex-1 inline-flex items-center justify-center rounded border border-outline-strong text-primary font-label text-label-md"
              >
                View
              </Link>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="min-h-[44px] flex-1 rounded bg-primary text-on-primary font-label text-label-md"
              >
                Restore
              </button>
            </div>
          </article>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-surface border border-outline rounded-lg max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface">Restore Archived Booking?</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Restoring <span className="font-mono">LSD-2026-0082</span> returns it to active Booking Management while keeping its operational status unchanged.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRestore}
                className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md"
              >
                Confirm Restore
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
