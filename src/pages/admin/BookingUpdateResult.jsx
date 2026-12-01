import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';

export default function BookingUpdateResult() {
  const [state, setState] = useState('ok');

  const btnClass = (k) =>
    state === k
      ? 'min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md'
      : 'min-h-[44px] px-4 py-2 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-md hover:border-antique-gold';

  return (
    <AdminLayout title="Update Result">
      <div className="max-w-3xl flex flex-col gap-6">
        <Link to="/admin/booking-details" className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline w-fit">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span>Back to Booking Details</span>
        </Link>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setState('ok')} className={btnClass('ok')}>Update Succeeded</button>
          <button type="button" onClick={() => setState('fail')} className={btnClass('fail')}>Update Failed</button>
          <button type="button" onClick={() => setState('val')} className={btnClass('val')}>Edit Validation Error</button>
        </div>

        {state === 'ok' && (
          <section className="bg-surface border border-success rounded-lg p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-success-container text-success flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">check_circle</span>
              </div>
              <div>
                <span className="font-mono text-mono-md text-on-surface-muted">LSD-2026-0109 · Change Logged</span>
                <h1 className="font-headline text-headline-lg text-on-surface">Booking Record Updated</h1>
                <p className="font-body text-body-md text-on-surface-muted mt-1">
                  Your admin modification has been saved and appended to the booking change-history timeline.
                </p>
              </div>
            </div>
            <div className="bg-surface-container-low border border-outline rounded p-4 text-body-sm">
              <strong className="block text-on-surface mb-1">Timeline Entry Added:</strong>
              <span className="text-on-surface-muted">
                Preferred draping time updated from 06:00 AM to 05:30 AM · Reason: "Customer requested earlier draping time via WhatsApp".
              </span>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/admin/booking-details" className="min-h-[44px] px-5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary">
                Return to Booking Details
              </Link>
              <Link to="/admin/bookings" className="min-h-[44px] px-5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container">
                View All Bookings
              </Link>
            </div>
          </section>
        )}

        {state === 'fail' && (
          <section className="bg-surface border border-error rounded-lg p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-error-container text-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">error</span>
              </div>
              <div>
                <span className="font-mono text-mono-md text-error">LSD-2026-0109 · Save Failed</span>
                <h1 className="font-headline text-headline-lg text-on-surface">Unable to Save Booking Changes</h1>
                <p className="font-body text-body-md text-on-surface-muted mt-1">
                  A server or connection error occurred while updating this record. No changes were written to the timeline.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button type="button" onClick={() => setState('ok')} className="min-h-[44px] px-5 inline-flex items-center gap-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">refresh</span>
                <span>Retry Update</span>
              </button>
              <Link to="/admin/booking-details" className="min-h-[44px] px-5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-md">
                Return to Booking Details
              </Link>
            </div>
          </section>
        )}

        {state === 'val' && (
          <section className="bg-surface border border-warning rounded-lg p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-warning-container text-warning flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">warning</span>
              </div>
              <div>
                <span className="font-label text-label-md uppercase text-warning">Validation Required</span>
                <h1 className="font-headline text-headline-lg text-on-surface">Please Review Invalid Fields</h1>
                <p className="font-body text-body-md text-on-surface-muted mt-1">
                  The booking update could not be saved because one or more required fields or audit rules failed validation:
                </p>
              </div>
            </div>
            <ul className="bg-warning-container border border-outline rounded p-4 list-disc pl-6 text-body-sm text-on-warning-container flex flex-col gap-1">
              <li><strong>Modification Reason:</strong> An admin edit reason is required for the timeline audit log.</li>
              <li><strong>Quoted Amount:</strong> Amount must be zero or a positive number.</li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/admin/booking-details" className="min-h-[44px] px-5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary">
                Return to Edit Form
              </Link>
            </div>
          </section>
        )}
      </div>
    </AdminLayout>
  );
}
