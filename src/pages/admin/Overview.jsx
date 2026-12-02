import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';
import PulseBadge from '../../components/loaders/PulseBadge';

const STATUS_STYLE = {
  New: 'bg-gold-container text-on-gold-container border border-antique-gold',
  Contacted: 'bg-info-container text-on-info-container',
  Confirmed: 'bg-success-container text-on-success-container',
  'In Progress': 'bg-primary-container text-on-primary-container',
  Completed: 'bg-surface-container-high text-on-surface',
  Cancelled: 'bg-error-container text-on-error-container',
  Rejected: 'bg-error-container text-on-error-container',
};

export default function Overview() {
  const { bookings } = useBooking();

  const activeBookings = useMemo(() => bookings.filter((b) => !b.archived), [bookings]);

  const countByStatus = useMemo(() => {
    const map = { New: 0, Contacted: 0, Confirmed: 0, 'In Progress': 0, Completed: 0, Cancelled: 0, Rejected: 0 };
    activeBookings.forEach((b) => {
      if (b.status in map) map[b.status] += 1;
    });
    return map;
  }, [activeBookings]);

  const conflictDates = useMemo(() => {
    const byDate = {};
    activeBookings.forEach((b) => {
      if (!b.date) return;
      byDate[b.date] = (byDate[b.date] || 0) + 1;
    });
    return Object.entries(byDate).filter(([, c]) => c >= 2);
  }, [activeBookings]);

  const counts = [
    ['New', countByStatus.New, 'Awaiting review', 'text-antique-gold-text'],
    ['Contacted', countByStatus.Contacted, 'Follow-up open', 'text-info'],
    ['Confirmed', countByStatus.Confirmed, 'Owner verified', 'text-success'],
    ['In Progress', countByStatus['In Progress'], 'Active service', 'text-primary'],
    ['Completed', countByStatus.Completed, 'Finished', 'text-on-surface-muted'],
    ['Cancelled', countByStatus.Cancelled, 'Closed', 'text-error'],
    ['Rejected', countByStatus.Rejected, 'Declined', 'text-on-surface-muted'],
  ];

  return (
    <AdminLayout title="Operations Overview">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-1">
              <h1 className="font-headline text-headline-lg text-on-surface">Operations Overview</h1>
              {countByStatus.New > 0 && (
                <PulseBadge label={`${countByStatus.New} Awaiting Review`} tone="gold" />
              )}
            </div>
            <p className="font-body text-body-sm text-on-surface-muted">
              Live Supabase operations summary across Pre-Pleating and Bridal &amp; Event Draping requests.
            </p>
          </div>
        </div>

        <section aria-label="Booking status counts" className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-4">
          {counts.map(([label, val, sub, color]) => (
            <div key={label} className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">{label}</span>
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">{val}</span>
              <span className={`font-body text-body-sm ${color}`}>{sub}</span>
            </div>
          ))}
        </section>

        {activeBookings.length === 0 ? (
          <section className="bg-surface border border-outline rounded-lg p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">inbox</span>
            <h2 className="font-headline text-headline-md text-on-surface">No Active Booking Requests Yet</h2>
            <p className="font-body text-body-md text-on-surface-muted max-w-md">
              When customers submit Pre-Pleating or Bridal &amp; Event Draping requests, they will sync here in real time.
            </p>
          </section>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section className="xl:col-span-8 bg-surface border border-outline rounded-lg overflow-hidden flex flex-col">
              <header className="px-5 py-4 border-b border-outline flex items-center justify-between gap-4">
                <h2 className="font-headline text-headline-md text-on-surface">Recent Booking Requests</h2>
                <Link to="/admin/bookings" className="font-label text-label-md text-primary hover:underline">
                  View All ({activeBookings.length})
                </Link>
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
                    {activeBookings.slice(0, 8).map((b) => (
                      <tr key={b.ref} className="hover:bg-surface-container-low">
                        <td className="px-4 py-3 font-mono text-mono-md tabular-nums">{b.ref}</td>
                        <td className="px-4 py-3 font-body text-body-md">{b.name}</td>
                        <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                          {b.serviceShort || b.service} · {b.date || 'TBD'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-3 py-1 rounded-full font-label text-label-sm ${
                              STATUS_STYLE[b.status] || STATUS_STYLE.New
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            to={`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`}
                            className="font-label text-label-md text-primary hover:underline"
                          >
                            Review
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
                  <Link to="/admin/calendar-conflicts" className="font-label text-label-md text-primary hover:underline">
                    Inspect
                  </Link>
                </div>
                {conflictDates.length === 0 ? (
                  <div className="bg-success-container border border-success/40 rounded p-3.5 flex items-start gap-2.5 text-body-sm text-on-success-container">
                    <span className="material-symbols-outlined text-success shrink-0" aria-hidden="true">check_circle</span>
                    <span>No same-date scheduling overlaps detected across active bookings.</span>
                  </div>
                ) : (
                  conflictDates.map(([dt, count]) => (
                    <div key={dt} className="bg-warning-container border border-warning rounded p-3.5 flex items-start gap-2.5 text-body-sm text-on-warning-container">
                      <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">event_busy</span>
                      <span>
                        <strong className="font-mono tabular-nums">{dt}:</strong> {count} active bookings scheduled on this date.
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
