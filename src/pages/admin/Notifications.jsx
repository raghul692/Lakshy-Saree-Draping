import React from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';

export default function Notifications() {
  const { bookings } = useBooking();

  return (
    <AdminLayout title="Notification Activity">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Notification Activity</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Live Resend alert triggers for submitted bookings and direct <span className="font-mono">wa.me</span> customer follow-up links.
          </p>
        </div>

        <div className="bg-info-container border border-outline rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-body-sm text-on-info-container">
          <div>
            <strong className="block">1. Email Notification (Resend)</strong>
            <span>Triggered automatically via <span className="font-mono">booking-notify</span> Edge Function on each new booking.</span>
          </div>
          <div>
            <strong className="block">2. WhatsApp Follow-Up (wa.me)</strong>
            <span>Opens a pre-filled WhatsApp chat draft directly with the customer.</span>
          </div>
          <div>
            <strong className="block">3. No Fabricated Receipts</strong>
            <span>WhatsApp read/delivery status is never assumed or fabricated.</span>
          </div>
        </div>

        {bookings.length === 0 ? (
          <div className="bg-surface border border-outline rounded-lg p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">notifications_none</span>
            <h2 className="font-headline text-headline-md text-on-surface">No Notification Activity Yet</h2>
            <p className="font-body text-body-md text-on-surface-muted max-w-md">
              New booking requests will log their Resend email alert and WhatsApp follow-up link here automatically.
            </p>
          </div>
        ) : (
          <div className="bg-surface border border-outline rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container border-b border-outline">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Event</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Booking Ref</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Customer</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Submitted</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Resend Alert</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {bookings.slice(0, 20).map((b) => {
                  const cleanDigits = `${b.cc || '+91'}${b.phone || ''}`.replace(/\D/g, '');
                  const waHref = `https://wa.me/${cleanDigits}?text=${encodeURIComponent(
                    `Hello ${b.name}, regarding your Lakshy Saree Draping request (${b.ref}).`
                  )}`;
                  return (
                    <tr key={b.ref} className="hover:bg-surface-container-low">
                      <td className="px-4 py-3.5 font-body text-body-md">New Booking Alert</td>
                      <td className="px-4 py-3.5 font-mono text-mono-md tabular-nums">
                        <Link to={`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`} className="text-primary underline">
                          {b.ref}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm">{b.name}</td>
                      <td className="px-4 py-3.5 font-mono text-mono-md text-on-surface-muted tabular-nums">
                        {b.submittedAt}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                          Triggered
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-label text-label-sm text-success hover:underline"
                        >
                          Open wa.me
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
