import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../context/ToastContext';

export default function NotificationDetails() {
  const { showToast } = useToast();
  const [status, setStatus] = useState('failed');

  const handleRetry = () => {
    setStatus('retrying');
    setTimeout(() => {
      setStatus('delivered');
      showToast('Resend email alert retried & delivered.', 'success');
    }, 500);
  };

  return (
    <AdminLayout title="Notification Details">
      <div className="max-w-3xl flex flex-col gap-6">
        <Link to="/admin/notifications" className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span>Back to Notification Activity</span>
        </Link>

        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline pb-4">
            <div>
              <span className="font-label text-label-sm uppercase text-antique-gold-text">DEMO DATA · Resend Email Event</span>
              <h1 className="font-headline text-headline-lg text-on-surface mt-1">New Booking Owner Alert — LSD-2026-0106</h1>
            </div>
            <span
              className={`px-3 py-1 rounded-full font-label text-label-sm ${
                status === 'delivered'
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-error-container text-on-error-container'
              }`}
            >
              {status === 'delivered' ? 'Email Delivered' : 'Delivery Failed'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Channel</span>
              <p className="font-body text-body-md text-on-surface">Owner Email Alert (Resend)</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Recipient</span>
              <p className="font-mono text-mono-md text-on-surface">owner@lakshydraping.example</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Timestamp</span>
              <p className="font-mono text-mono-md text-on-surface">2026-11-22 09:05:14 IST</p>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-on-surface-muted block">Linked Booking</span>
              <Link to="/admin/booking-details" className="font-mono text-mono-md text-primary underline">
                LSD-2026-0106 (View Details)
              </Link>
            </div>
          </div>

          {status === 'delivered' ? (
            <div className="bg-success-container border border-success rounded p-4 text-body-sm text-on-success-container">
              <strong>Retry Successful:</strong> Owner alert delivered via Resend.
            </div>
          ) : (
            <div className="bg-error-container border border-error rounded p-4 text-body-sm text-on-error-container">
              <strong>Failure Reason:</strong> Temporary SMTP timeout from recipient mail server (421 Service Temporarily Unavailable).
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2 border-t border-outline">
            <button
              type="button"
              disabled={status !== 'failed'}
              onClick={handleRetry}
              className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary"
            >
              {status === 'retrying' ? 'Retrying...' : status === 'delivered' ? 'Delivered' : 'Retry Resend Email'}
            </button>
            <Link
              to="/admin/booking-details"
              className="min-h-[44px] px-5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container"
            >
              Open Booking Record
            </Link>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
