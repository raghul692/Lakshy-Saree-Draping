import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';
import PullToRefresh from '../../components/motion/PullToRefresh';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import useInfiniteScroll from '../../hooks/useInfiniteScroll';

const DEMO_ROWS = [
  { ref: 'LSD-2026-0109', name: 'Ananya Krishnan (DEMO DATA)', service: 'Bridal & Event Draping', date: '2026-12-18', qtyLabel: '2 people', status: 'New', paymentStatus: 'Unpaid', statusClass: 'bg-gold-container text-on-gold-container border border-antique-gold', payClass: 'px-3 py-1 rounded-full bg-surface-container text-on-surface-muted border border-outline font-label text-label-sm' },
  { ref: 'LSD-2026-0108', name: 'Meera Sundaram (DEMO DATA)', service: 'Saree Pre-Pleating', date: '2026-12-13', qtyLabel: '3 sarees', status: 'Contacted', paymentStatus: 'Awaiting Advance', statusClass: 'bg-info-container text-on-info-container', payClass: 'px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm' },
  { ref: 'LSD-2026-0106', name: 'Divya Nair (DEMO DATA)', service: 'Bridal & Event Draping', date: '2026-12-18', qtyLabel: '1 person', status: 'Confirmed', paymentStatus: '2026-11-22', statusClass: 'bg-success-container text-on-success-container', payClass: 'font-mono text-mono-md text-on-surface-muted' },
  { ref: 'LSD-2026-0104', name: 'Kavya Rao (DEMO DATA)', service: 'Saree Pre-Pleating', date: '2026-11-28', qtyLabel: '5 sarees', status: 'In Progress', paymentStatus: '2026-11-20', statusClass: 'bg-primary-container text-on-primary-container', payClass: 'font-mono text-mono-md text-on-surface-muted' },
  { ref: 'LSD-2026-0101', name: 'Shreya Iyer (DEMO DATA)', service: 'Bridal & Event Draping', date: '2026-11-15', qtyLabel: '1 person', status: 'Completed', paymentStatus: '2026-11-01', statusClass: 'bg-surface-container-high text-on-surface', payClass: 'font-mono text-mono-md text-on-surface-muted' },
  { ref: 'LSD-2026-0099', name: 'Pooja Menon (DEMO DATA)', service: 'Saree Pre-Pleating', date: '2026-11-12', qtyLabel: '2 sarees', status: 'Cancelled', paymentStatus: '2026-10-30', statusClass: 'bg-error-container text-on-error-container', payClass: 'font-mono text-mono-md text-on-surface-muted' },
];

const STATUS_TABS = ['All', 'New', 'Contacted', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'Rejected'];

export default function Bookings() {
  const { bookings, demoOverrides } = useBooking();
  const navigate = useNavigate();

  const [viewState, setViewState] = useState('default');
  const [activeStatus, setActiveStatus] = useState('All');
  const [query, setQuery] = useState('');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [sortMode, setSortMode] = useState(0);

  const allRows = useMemo(() => {
    const live = bookings
      .filter((b) => !b.archived)
      .map((b) => ({
        ...b,
        isLive: true,
        statusClass: 'bg-gold-container text-on-gold-container border border-antique-gold',
        payClass: 'px-3 py-1 rounded-full bg-surface-container text-on-surface-muted border border-outline font-label text-label-sm',
      }));
    const demos = DEMO_ROWS.filter((d) => !demoOverrides?.[d.ref]?.archived).map((d) => ({
      ...d,
      ...(demoOverrides?.[d.ref] || {}),
    }));
    return [...live, ...demos];
  }, [bookings, demoOverrides]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allRows.filter((row) => {
      const matchStatus = activeStatus === 'All' || row.status === activeStatus;
      const matchService = serviceFilter === 'All' || row.service === serviceFilter;
      const matchDate = !dateFilter || row.date === dateFilter;
      const matchQ = !q || row.ref.toLowerCase().includes(q) || row.name.toLowerCase().includes(q) || row.service.toLowerCase().includes(q);
      return matchStatus && matchService && matchDate && matchQ;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 1) return (a.date || '').localeCompare(b.date || '');
      return b.ref.localeCompare(a.ref);
    });
  }, [allRows, activeStatus, serviceFilter, dateFilter, query, sortMode]);

  const { visibleCount, isLoadingMore, hasMore, sentinelRef, reset } = useInfiniteScroll({
    totalCount: filteredRows.length,
    batchSize: 6,
    delayMs: 260,
  });

  return (
    <AdminLayout title="Bookings">
      <PullToRefresh onRefresh={reset} toastMessage="Bookings list synced">
      <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Booking Management</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            <span className="font-label uppercase text-antique-gold-text mr-1.5">DEMO DATA</span> Sample records for UI preview. Customer phone numbers and addresses remain protected inside Admin.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewState('loading')}
            className="min-h-[44px] px-3 py-2 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-sm hover:bg-surface-container"
          >
            Loading State
          </button>
          <button
            type="button"
            onClick={() => setViewState('empty')}
            className="min-h-[44px] px-3 py-2 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-sm hover:bg-surface-container"
          >
            Empty State
          </button>
          <button
            type="button"
            onClick={() => setViewState('default')}
            className="min-h-[44px] px-3 py-2 rounded bg-primary text-on-primary font-label text-label-sm"
          >
            Live List
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setActiveStatus(st)}
              className={
                activeStatus === st
                  ? 'min-h-[40px] px-3.5 rounded-full bg-primary text-on-primary font-label text-label-sm whitespace-nowrap'
                  : 'min-h-[40px] px-3.5 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-sm whitespace-nowrap'
              }
            >
              {st}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/archived-bookings')}
          className="min-h-[40px] px-3.5 rounded border border-outline-strong bg-surface-container text-on-surface font-label text-label-sm inline-flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-body-lg" aria-hidden="true">inventory_2</span>
          <span>Archived Records</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search reference or customer..."
          className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
        />
        <select
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
        >
          <option value="All">All Services</option>
          <option value="Saree Pre-Pleating">Saree Pre-Pleating</option>
          <option value="Bridal & Event Draping">Bridal &amp; Event Draping</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-mono text-mono-md"
        />
        <select
          value={sortMode}
          onChange={(e) => setSortMode(Number(e.target.value))}
          className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-body text-body-md"
        >
          <option value={0}>Sort: Newest Submitted</option>
          <option value={1}>Sort: Requested Date (Soonest)</option>
        </select>
      </div>

      {viewState === 'loading' ? (
        <SkeletonLoader variant="row" count={4} />
      ) : viewState === 'empty' || filteredRows.length === 0 ? (
        <div className="bg-surface border border-outline rounded-lg p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">search_off</span>
          <h2 className="font-headline text-headline-md text-on-surface">
            {viewState === 'empty' ? 'No Bookings Found' : 'No Matching Bookings'}
          </h2>
          <p className="font-body text-body-md text-on-surface-muted">
            {viewState === 'empty'
              ? 'New booking requests will appear here once submitted.'
              : 'Try clearing your search or status filters to view all booking enquiries.'}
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
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Service Type</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Requested Date</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Qty / People</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Operational Status</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Payment Status</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {filteredRows.slice(0, visibleCount).map((row) => (
                  <tr
                    key={row.ref}
                    className={`hover:bg-surface-container-low ${row.isLive ? 'bg-gold-container/20' : ''}`}
                  >
                    <td className="px-4 py-3.5 font-mono text-mono-md">{row.ref}</td>
                    <td className="px-4 py-3.5 font-body text-body-md">{row.name}</td>
                    <td className="px-4 py-3.5 font-body text-body-md">{row.service}</td>
                    <td className="px-4 py-3.5 font-mono text-mono-md">{row.date || 'TBD'}</td>
                    <td className="px-4 py-3.5 font-mono text-mono-md">{row.qtyLabel || '1'}</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-3 py-1 rounded-full font-label text-label-sm ${row.statusClass}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={row.payClass}>{row.paymentStatus || 'Unpaid'}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={row.isLive ? `/admin/booking-details?ref=${encodeURIComponent(row.ref)}` : '/admin/booking-details'}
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

          <div className="md:hidden flex flex-col gap-3">
            {filteredRows.slice(0, visibleCount).map((row) => (
              <Link
                key={row.ref}
                to={row.isLive ? `/admin/booking-details?ref=${encodeURIComponent(row.ref)}` : '/admin/booking-details'}
                className={`bg-surface border rounded-lg p-4 flex flex-col gap-2 ${row.isLive ? 'border-antique-gold' : 'border-outline'}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-md text-primary">{row.ref}</span>
                  <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${row.statusClass}`}>{row.status}</span>
                </div>
                <p className="font-title text-title-md text-on-surface">{row.name}</p>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {row.service} · {row.date} · {row.qtyLabel}
                </p>
              </Link>
            ))}
          </div>
          {hasMore && (
            <div ref={sentinelRef} className="py-4 flex items-center justify-center gap-2" aria-live="polite">
              {isLoadingMore ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-antique-gold animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '120ms' }} />
                  <span className="font-label text-label-sm text-on-surface-muted ml-1">Loading more records...</span>
                </>
              ) : (
                <span className="font-label text-label-sm text-on-surface-muted">Scroll for more bookings</span>
              )}
            </div>
          )}
        </>
      )}

      <div className="flex items-center justify-between border-t border-outline pt-4 font-body text-body-sm text-on-surface-muted">
        <span>Showing {Math.min(visibleCount, filteredRows.length)} of {filteredRows.length} record{filteredRows.length === 1 ? '' : 's'}</span>
        <div className="flex items-center gap-2">
          <button type="button" disabled className="min-h-[40px] px-3 rounded border border-outline bg-surface-container text-on-surface-muted cursor-not-allowed">
            Previous
          </button>
          <button type="button" disabled className="min-h-[40px] px-3 rounded border border-outline bg-surface-container text-on-surface-muted cursor-not-allowed">
            Next
          </button>
        </div>
      </div>
      </div>
      </PullToRefresh>
    </AdminLayout>
  );
}
