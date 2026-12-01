import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useToast } from '../../context/ToastContext';

export default function Notifications() {
  const { showToast } = useToast();
  const [retryState, setRetryState] = useState('failed');

  const handleRetry = () => {
    setRetryState('retrying');
    setTimeout(() => {
      setRetryState('delivered');
      showToast('Resend email alert retried & delivered.', 'success');
    }, 500);
  };

  return (
    <AdminLayout title="Notification Activity">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Notification Activity</h1>
        <p className="font-body text-body-sm text-on-surface-muted">
          <span className="font-label uppercase text-antique-gold-text mr-1.5">DEMO DATA</span> Owner email alerts are sent via Resend. WhatsApp actions open a pre-filled <span className="font-mono">wa.me</span> link—delivery or read receipts are not tracked.
        </p>
      </div>

      <div className="bg-info-container border border-outline rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-body-sm text-on-info-container">
        <div>
          <strong className="block">1. Email Notification (Resend)</strong>
          <span>Automated owner alert on new booking requests with delivery/failure status.</span>
        </div>
        <div>
          <strong className="block">2. WhatsApp Link Opened (wa.me)</strong>
          <span>Logs when admin or customer opens a pre-filled WhatsApp chat draft.</span>
        </div>
        <div>
          <strong className="block">3. No WhatsApp API Receipts</strong>
          <span>Confirmed WhatsApp delivery or read status is never assumed or fabricated.</span>
        </div>
      </div>

      <div className="hidden md:block bg-surface border border-outline rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container border-b border-outline">
            <tr>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Event</th>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Booking Ref</th>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Channel</th>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Timestamp</th>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">State</th>
              <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline">
            <tr className="hover:bg-surface-container-low">
              <td className="px-4 py-3.5 font-body text-body-md">
                <Link to="/admin/notification-details" className="hover:text-primary hover:underline">New Booking Owner Alert</Link>
              </td>
              <td className="px-4 py-3.5 font-mono text-mono-md">
                <Link to="/admin/booking-details" className="text-primary underline">LSD-2026-0109</Link>
              </td>
              <td className="px-4 py-3.5 font-body text-body-sm">Resend Email</td>
              <td className="px-4 py-3.5 font-mono text-mono-md text-on-surface-muted">2026-11-26 10:15</td>
              <td className="px-4 py-3.5">
                <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                  Email Delivered
                </span>
              </td>
              <td className="px-4 py-3.5">
                <a
                  href="https://wa.me/919845012345?text=Hello%20Ananya%2C%20regarding%20LSD-2026-0109"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label text-label-sm text-success hover:underline"
                >
                  Open wa.me
                </a>
              </td>
            </tr>
            <tr className="hover:bg-surface-container-low">
              <td className="px-4 py-3.5 font-body text-body-md">
                <Link to="/admin/notification-details" className="hover:text-primary hover:underline">WhatsApp Summary Opened</Link>
              </td>
              <td className="px-4 py-3.5 font-mono text-mono-md">
                <Link to="/admin/booking-details" className="text-primary underline">LSD-2026-0108</Link>
              </td>
              <td className="px-4 py-3.5 font-body text-body-sm">wa.me Link (Admin)</td>
              <td className="px-4 py-3.5 font-mono text-mono-md text-on-surface-muted">2026-11-25 16:40</td>
              <td className="px-4 py-3.5">
                <span className="px-3 py-1 rounded-full bg-info-container text-on-info-container font-label text-label-sm">
                  Link Opened
                </span>
              </td>
              <td className="px-4 py-3.5">
                <a
                  href="https://wa.me/919876543210?text=Hello%20Meera%2C%20regarding%20LSD-2026-0108"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label text-label-sm text-success hover:underline"
                >
                  Open wa.me
                </a>
              </td>
            </tr>
            <tr className="hover:bg-surface-container-low">
              <td className="px-4 py-3.5 font-body text-body-md">
                <Link to="/admin/notification-details" className="hover:text-primary hover:underline">New Booking Owner Alert</Link>
              </td>
              <td className="px-4 py-3.5 font-mono text-mono-md">
                <Link to="/admin/booking-details" className="text-primary underline">LSD-2026-0106</Link>
              </td>
              <td className="px-4 py-3.5 font-body text-body-sm">Resend Email</td>
              <td className="px-4 py-3.5 font-mono text-mono-md text-on-surface-muted">2026-11-22 09:05</td>
              <td className="px-4 py-3.5">
                <span
                  className={`px-3 py-1 rounded-full font-label text-label-sm ${
                    retryState === 'delivered'
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-error-container text-on-error-container'
                  }`}
                >
                  {retryState === 'delivered' ? 'Email Delivered' : 'Delivery Failed'}
                </span>
              </td>
              <td className="px-4 py-3.5">
                <button
                  type="button"
                  disabled={retryState !== 'failed'}
                  onClick={handleRetry}
                  className="min-h-[36px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-surface-container"
                >
                  {retryState === 'retrying' ? 'Retrying...' : retryState === 'delivered' ? 'Resent' : 'Retry Resend'}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="md:hidden flex flex-col gap-3">
        <article className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <Link to="/admin/booking-details" className="font-mono text-mono-md text-primary underline">LSD-2026-0109</Link>
            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">Email Delivered</span>
          </div>
          <Link to="/admin/notification-details" className="font-title text-title-md text-on-surface">New Booking Owner Alert</Link>
          <p className="font-body text-body-sm text-on-surface-muted">Resend Email · 2026-11-26 10:15</p>
          <a
            href="https://wa.me/919845012345?text=Hello%20Ananya%2C%20regarding%20LSD-2026-0109"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center justify-center rounded border border-success/40 text-success font-label text-label-md"
          >
            Open wa.me
          </a>
        </article>

        <article className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <Link to="/admin/booking-details" className="font-mono text-mono-md text-primary underline">LSD-2026-0108</Link>
            <span className="px-2.5 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm">Link Opened</span>
          </div>
          <Link to="/admin/notification-details" className="font-title text-title-md text-on-surface">WhatsApp Summary Opened</Link>
          <p className="font-body text-body-sm text-on-surface-muted">wa.me Link (Admin) · 2026-11-25 16:40</p>
          <a
            href="https://wa.me/919876543210?text=Hello%20Meera%2C%20regarding%20LSD-2026-0108"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center justify-center rounded border border-success/40 text-success font-label text-label-md"
          >
            Open wa.me
          </a>
        </article>

        <article className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <Link to="/admin/booking-details" className="font-mono text-mono-md text-primary underline">LSD-2026-0106</Link>
            <span
              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                retryState === 'delivered'
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-error-container text-on-error-container'
              }`}
            >
              {retryState === 'delivered' ? 'Email Delivered' : 'Delivery Failed'}
            </span>
          </div>
          <Link to="/admin/notification-details" className="font-title text-title-md text-on-surface">New Booking Owner Alert</Link>
          <p className="font-body text-body-sm text-on-surface-muted">Resend Email · 2026-11-22 09:05</p>
          <button
            type="button"
            disabled={retryState !== 'failed'}
            onClick={handleRetry}
            className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container disabled:opacity-60"
          >
            {retryState === 'retrying' ? 'Retrying...' : retryState === 'delivered' ? 'Resent' : 'Retry Resend'}
          </button>
        </article>
      </div>
    </AdminLayout>
  );
}
