import React, { Suspense, lazy, useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import PulseBadge from '../../components/loaders/PulseBadge';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';

const AdminAnalyticsCharts = lazy(() => import('../../components/admin/AdminAnalyticsCharts'));

const STATUS_STYLE = {
  New: 'bg-gold-container text-on-gold-container border border-antique-gold',
  Contacted: 'bg-info-container text-on-info-container',
  Confirmed: 'bg-success-container text-on-success-container',
  'Pre-Pleating': 'bg-primary-container text-on-primary-container',
  'Ready for Pickup': 'bg-gold-container text-on-gold-container',
  Completed: 'bg-surface-container-high text-on-surface',
  Cancelled: 'bg-error-container text-on-error-container',
  Rejected: 'bg-error-container text-on-error-container',
};

const PIPELINE_LIST = [
  ['New', 'Awaiting review', 'text-antique-gold-text'],
  ['Contacted', 'Follow-up open', 'text-info'],
  ['Confirmed', 'Slot confirmed', 'text-success'],
  ['Pre-Pleating', 'In workshop prep', 'text-primary'],
  ['Ready for Pickup', 'Ready for handover', 'text-antique-gold-text'],
  ['Completed', 'Finished', 'text-on-surface-muted'],
  ['Cancelled', 'Closed', 'text-error'],
  ['Rejected', 'Declined', 'text-on-surface-muted'],
];

function parseDigits(v) {
  const s = String(v ?? '').replace(/[^0-9]/g, '');
  return s ? Number(s) : 0;
}

export default function Overview() {
  const { bookings } = useBooking();
  const { settings, blockedDates } = useSiteConfig();
  const [visitorSnap, setVisitorSnap] = useState(null);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured) return undefined;
    (async () => {
      try {
        const supabase = await getSupabase();
        if (!supabase) return;
        const { data } = await supabase.rpc('get_analytics_summary', {
          p_start: new Date(Date.now() - 30 * 86400000).toISOString(),
          p_end: new Date().toISOString(),
        });
        if (active && data) setVisitorSnap(data);
      } catch {
        // non-blocking
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const activeBookings = useMemo(() => bookings.filter((b) => !b.archived), [bookings]);

  const countByStatus = useMemo(() => {
    const map = Object.fromEntries(PIPELINE_LIST.map(([k]) => [k, 0]));
    activeBookings.forEach((b) => {
      if (b.status in map) map[b.status] += 1;
      else if (b.status === 'In Progress') map['Pre-Pleating'] += 1;
    });
    return map;
  }, [activeBookings]);

  const financials = useMemo(() => {
    let quoted = 0;
    let advance = 0;
    let balance = 0;
    let paidCount = 0;
    activeBookings
      .filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected')
      .forEach((b) => {
        const q = parseDigits(b.quotedAmount);
        const a = parseDigits(b.advanceAmount);
        const bal = typeof b.balanceDue === 'number' ? b.balanceDue : Math.max(0, q - a);
        quoted += q;
        advance += a;
        balance += bal;
        if (b.paymentStatus === 'Full Paid' || b.paymentStatus === 'Paid' || b.paymentStatus === 'Fully Paid') {
          paidCount += 1;
        }
      });
    return { quoted, advance, balance, paidCount };
  }, [activeBookings]);

  const tomorrowIso = useMemo(() => {
    const d = new Date(Date.now() + 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const tomorrowList = useMemo(
    () =>
      activeBookings.filter(
        (b) => b.date === tomorrowIso && b.status !== 'Cancelled' && b.status !== 'Rejected'
      ),
    [activeBookings, tomorrowIso]
  );

  const conflictDates = useMemo(() => {
    const byDate = {};
    activeBookings
      .filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected')
      .forEach((b) => {
        if (!b.date) return;
        byDate[b.date] = (byDate[b.date] || 0) + 1;
      });
    return Object.entries(byDate).filter(([, c]) => c >= 2);
  }, [activeBookings]);

  return (
    <AdminLayout title="Operations Overview">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-1">
              <h1 className="font-headline text-headline-lg text-on-surface">Operations &amp; Revenue Command</h1>
              {countByStatus.New > 0 && (
                <PulseBadge label={`${countByStatus.New} New Awaiting Review`} tone="gold" />
              )}
            </div>
            <p className="font-body text-body-sm text-on-surface-muted">
              100% live Supabase bookings, financial ledger, and capacity telemetry.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin/bookings?new=1"
              className="min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span>Add Walk-In / Phone Booking</span>
            </Link>
            <Link
              to="/admin/calendar-conflicts"
              className="min-h-[42px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md hover:bg-surface-container inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">event_busy</span>
              <span>Block Date</span>
            </Link>
          </div>
        </div>

        {/* Live Financial Aggregates */}
        <section aria-label="Revenue Summary" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-plum-deep text-on-primary border border-antique-gold/40 rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase tracking-wider text-antique-gold">
              Active Quoted Total
            </span>
            <span className="font-display text-display-md text-gold-container tabular-nums">
              ₹{financials.quoted.toLocaleString('en-IN')}
            </span>
            <span className="font-body text-body-sm text-on-primary/75 tabular-nums">
              Across {activeBookings.filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected').length} active requests
            </span>
          </div>
          <div className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-muted">
              Advances Collected
            </span>
            <span className="font-display text-display-md text-success tabular-nums">
              ₹{financials.advance.toLocaleString('en-IN')}
            </span>
            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
              {financials.paidCount} marked Full Paid
            </span>
          </div>
          <div className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-muted">
              Outstanding Balance Due
            </span>
            <span className="font-display text-display-md text-primary tabular-nums">
              ₹{financials.balance.toLocaleString('en-IN')}
            </span>
            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
              Daily Cap: {settings.daily_max_bookings} · Blocked Dates: {blockedDates.length}
            </span>
          </div>
        </section>

        {/* Visitor & Funnel Snapshot Strip */}
        <section aria-label="Website Visitor Snapshot" className="bg-surface border border-antique-gold/50 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted block">Today Unique Visitors</span>
              <span className="font-mono text-title-lg text-primary font-semibold tabular-nums">{visitorSnap?.today_unique ?? 0}</span>
            </div>
            <div>
              <span className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted block">30D Unique / Views</span>
              <span className="font-mono text-title-lg text-on-surface font-semibold tabular-nums">
                {visitorSnap?.last_30d_unique ?? 0} / {visitorSnap?.total_page_views ?? 0}
              </span>
            </div>
            <div>
              <span className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted block">Booking Funnel (30D)</span>
              <span className="font-mono text-body-md text-success font-semibold tabular-nums">
                {visitorSnap?.funnel?.booking_started ?? 0} started → {visitorSnap?.funnel?.booking_submitted ?? 0} submitted → {visitorSnap?.funnel?.confirmed_bookings ?? 0} confirmed
              </span>
            </div>
          </div>
          <Link to="/admin/analytics" className="min-h-[40px] px-4 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-gold-container/50">
            <span>Open Full Visitor &amp; Revenue Analytics</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
          </Link>
        </section>

        {/* Pipeline Counts */}
        <section aria-label="Booking pipeline counts" className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
          {PIPELINE_LIST.map(([label, sub, color]) => (
            <div key={label} className="bg-surface border border-outline rounded-lg p-3.5 flex flex-col gap-1">
              <span className="font-label text-[11px] uppercase text-on-surface-muted truncate">{label}</span>
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                {countByStatus[label] || 0}
              </span>
              <span className={`font-body text-[12px] ${color}`}>{sub}</span>
            </div>
          ))}
        </section>

        {/* Business Analytics & Peak Season Heatmap */}
        <Suspense fallback={<div className="h-52 rounded-lg bg-surface-container animate-pulse" />}>
          <AdminAnalyticsCharts bookings={bookings} blockedDates={blockedDates} />
        </Suspense>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <section className="xl:col-span-8 bg-surface border border-outline rounded-lg overflow-hidden flex flex-col">
            <header className="px-5 py-4 border-b border-outline flex items-center justify-between gap-4">
              <h2 className="font-headline text-headline-md text-on-surface">Recent Booking Requests</h2>
              <Link to="/admin/bookings" className="font-label text-label-md text-primary hover:underline">
                View All ({activeBookings.length})
              </Link>
            </header>
            {activeBookings.length === 0 ? (
              <div className="p-8 text-center text-body-sm text-on-surface-muted">
                No active booking requests yet. New online or manual bookings appear here live.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-container border-b border-outline">
                    <tr>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Reference</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Customer</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Service &amp; Date</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Status</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {activeBookings.slice(0, 8).map((b) => (
                      <tr key={b.ref} className="hover:bg-surface-container-low">
                        <td className="px-4 py-3 font-mono text-mono-md tabular-nums whitespace-nowrap">{b.ref}</td>
                        <td className="px-4 py-3 font-body text-body-md">{b.name}</td>
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface tabular-nums">
                          {b.serviceShort || b.service} · {b.date || 'TBD'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-1 rounded-full font-label text-[11px] whitespace-nowrap ${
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
                            Manage
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="xl:col-span-4 flex flex-col gap-5">
            <aside className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-outline pb-2.5">
                <h2 className="font-headline text-headline-md text-on-surface">Tomorrow ({tomorrowIso})</h2>
                <span className="font-mono text-label-sm text-primary tabular-nums">{tomorrowList.length}</span>
              </div>
              {tomorrowList.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-muted">No bookings scheduled for tomorrow.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {tomorrowList.map((b) => (
                    <li key={b.ref} className="rounded border border-outline p-2.5 text-body-sm flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-primary block tabular-nums">{b.ref}</span>
                        <span className="text-on-surface truncate block">{b.name} · {b.time || 'Time TBD'}</span>
                      </div>
                      <Link to={`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`} className="font-label text-label-sm text-primary underline shrink-0">
                        Open
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </aside>

            <aside className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-outline pb-2.5">
                <h2 className="font-headline text-headline-md text-on-surface">Conflict Watchlist</h2>
                <Link to="/admin/calendar-conflicts" className="font-label text-label-sm text-primary hover:underline">
                  Calendar
                </Link>
              </div>
              {conflictDates.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-muted">
                  No overlapping active dates right now.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {conflictDates.map(([dateKey, count]) => (
                    <div key={dateKey} className="bg-warning-container border border-warning rounded p-3 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-label-md text-on-warning-container tabular-nums block">{dateKey}</span>
                        <span className="font-body text-body-sm text-on-warning-container tabular-nums">{count} active bookings</span>
                      </div>
                      <Link to="/admin/calendar-conflicts" className="font-label text-label-sm text-primary underline">
                        Inspect
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
