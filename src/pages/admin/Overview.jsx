import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';
import PullToRefresh from '../../components/motion/PullToRefresh';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import PulseBadge from '../../components/loaders/PulseBadge';
import useSimulatedHydration from '../../hooks/useSimulatedHydration';

const DEMO_RECENT = [
  { ref: 'LSD-2026-0109', name: 'Ananya Krishnan (DEMO DATA)', service: 'Bridal Draping · 18 Dec', status: 'New', badgeClass: 'bg-gold-container text-on-gold-container border border-antique-gold', action: 'Review' },
  { ref: 'LSD-2026-0108', name: 'Meera Sundaram (DEMO DATA)', service: 'Pre-Pleating · 3 Sarees', status: 'Contacted', badgeClass: 'bg-info-container text-on-info-container', action: 'Review' },
  { ref: 'LSD-2026-0106', name: 'Divya Nair (DEMO DATA)', service: 'Reception Draping · 18 Dec', status: 'Confirmed', badgeClass: 'bg-success-container text-on-success-container', action: 'View' },
];

export default function Overview() {
  const { bookings } = useBooking();
  const [isEmpty, setIsEmpty] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const isHydrating = useSimulatedHydration([refreshKey], 220);

  const addedNew = bookings.filter((b) => b.status === 'New').length;
  const counts = [
    ['New', isEmpty ? 0 : 3 + addedNew, 'Awaiting review', 'text-antique-gold-text'],
    ['Contacted', isEmpty ? 0 : 2, 'Follow-up open', 'text-info'],
    ['Confirmed', isEmpty ? 0 : 4, 'Owner verified', 'text-success'],
    ['In Progress', isEmpty ? 0 : 1, 'Active service', 'text-primary'],
    ['Completed', isEmpty ? 0 : 6, 'Finished', 'text-on-surface-muted'],
    ['Cancelled', isEmpty ? 0 : 1, 'Closed', 'text-error'],
    ['Rejected', 0, 'Declined', 'text-on-surface-muted'],
  ];

  return (
    <AdminLayout title="Lakshy Saree Draping | Admin">
      <PullToRefresh onRefresh={() => setRefreshKey((k) => k + 1)} toastMessage="Operations overview synced">
      <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1">
            <h1 className="font-headline text-headline-lg text-on-surface">Operations Overview</h1>
            {!isEmpty && <PulseBadge label={`${3 + addedNew} Awaiting Review`} tone="gold" />}
          </div>
          <p className="font-body text-body-sm text-on-surface-muted">
            <span className="font-label uppercase text-antique-gold-text mr-1.5">DEMO DATA</span> Sample records shown for UI preview. Archive is managed separately from booking status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsEmpty((v) => !v)}
          className="min-h-[44px] px-4 py-2 rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container"
        >
          Toggle Empty Business State
        </button>
      </div>

      <section aria-label="Booking status counts" className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-4">
        {isHydrating ? (
          <SkeletonLoader variant="kpi" count={7} />
        ) : (
          counts.map(([label, val, sub, color]) => (
            <div key={label} className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">{label}</span>
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">{val}</span>
              <span className={`font-body text-body-sm ${color}`}>{sub}</span>
            </div>
          ))
        )}
      </section>

      {isEmpty ? (
        <section className="bg-surface border border-outline rounded-lg p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">inbox</span>
          <h2 className="font-headline text-headline-md text-on-surface">No Booking Enquiries Yet</h2>
          <p className="font-body text-body-md text-on-surface-muted max-w-md">
            When customers submit Pre-Pleating or Bridal &amp; Event Draping requests, they will appear here and trigger an email notification via Resend.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <section className="xl:col-span-8 bg-surface border border-outline rounded-lg overflow-hidden flex flex-col">
            <header className="px-5 py-4 border-b border-outline flex items-center justify-between gap-4">
              <h2 className="font-headline text-headline-md text-on-surface">Recent Booking Requests</h2>
              <Link to="/admin/bookings" className="font-label text-label-md text-primary hover:underline">View All</Link>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container border-b border-outline">
                  <tr>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Reference</th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Customer</th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Service</th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Status</th>
                    <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {bookings.map((b) => (
                    <tr key={b.ref} className="hover:bg-surface-container-low bg-gold-container/20">
                      <td className="px-4 py-3 font-mono text-mono-md">{b.ref}</td>
                      <td className="px-4 py-3 font-body text-body-md">{b.name}</td>
                      <td className="px-4 py-3 font-body text-body-md text-on-surface">{b.serviceShort || b.service} · {b.date}</td>
                      <td className="px-4 py-3">
                        <span className="px-3 py-1 rounded-full bg-gold-container text-on-gold-container border border-antique-gold font-label text-label-sm">
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Link to={`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`} className="font-label text-label-md text-primary hover:underline">
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {DEMO_RECENT.map((r) => (
                    <tr key={r.ref} className="hover:bg-surface-container-low">
                      <td className="px-4 py-3 font-mono text-mono-md">{r.ref}</td>
                      <td className="px-4 py-3 font-body text-body-md">{r.name}</td>
                      <td className="px-4 py-3 font-body text-body-md text-on-surface">{r.service}</td>
                      <td className="px-4 py-3">
                        <span className={`px-3 py-1 rounded-full font-label text-label-sm ${r.badgeClass}`}>{r.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Link to="/admin/booking-details" className="font-label text-label-md text-primary hover:underline">
                          {r.action}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="xl:col-span-4 flex flex-col gap-6">
            <div className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-on-surface">Conflict Alerts</h2>
                <Link to="/admin/calendar-conflicts" className="font-label text-label-md text-primary hover:underline">Inspect</Link>
              </div>
              <div className="bg-warning-container border border-warning rounded p-3.5 flex items-start gap-2.5">
                <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">warning</span>
                <div className="text-body-sm text-on-warning-container">
                  <strong>18 Dec 2026:</strong> 2 overlapping morning draping venues (06:00 AM &amp; 07:30 AM). Review travel buffer manually.
                </div>
              </div>
            </div>

            <div className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-on-surface">Notifications</h2>
                <Link to="/admin/notifications" className="font-label text-label-md text-primary hover:underline">Log</Link>
              </div>
              <div className="bg-success-container border border-outline rounded p-3 text-body-sm text-on-success-container">
                <strong>Resend Email:</strong> Owner alert delivered for LSD-2026-0109.
              </div>
              <div className="bg-info-container border border-outline rounded p-3 text-body-sm text-on-info-container">
                <strong>WhatsApp Link:</strong> Pre-filled wa.me summary opened for LSD-2026-0108 (delivery not tracked).
              </div>
            </div>
          </section>
        </div>
      )}
      </div>
      </PullToRefresh>
    </AdminLayout>
  );
}
