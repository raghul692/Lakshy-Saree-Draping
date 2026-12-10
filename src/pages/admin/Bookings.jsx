import React, { Suspense, lazy, useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import ModalDialog from '../../components/common/ModalDialog';
import { normalizeIndianPhone } from '../../components/admin/CustomerHistoryPanel';
import { useBooking } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import PullToRefresh from '../../components/motion/PullToRefresh';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import useInfiniteScroll from '../../hooks/useInfiniteScroll';
import { buildCsvString, triggerFileDownload } from '../../lib/csvExport';

const BookingKanbanBoard = lazy(() => import('../../components/admin/BookingKanbanBoard'));

const STATUS_TABS = [
  'All',
  'New',
  'Contacted',
  'Confirmed',
  'Pre-Pleating',
  'Ready for Pickup',
  'Completed',
  'Cancelled',
  'Rejected',
];

const STATUS_BADGE = {
  New: 'bg-gold-container text-on-gold-container border border-antique-gold',
  Contacted: 'bg-info-container text-on-info-container',
  Confirmed: 'bg-success-container text-on-success-container',
  'Pre-Pleating': 'bg-primary-container text-on-primary-container',
  'Ready for Pickup': 'bg-gold-container text-on-gold-container',
  Completed: 'bg-surface-container-high text-on-surface',
  Cancelled: 'bg-error-container text-on-error-container',
  Rejected: 'bg-error-container text-on-error-container',
};

const PAY_BADGE = {
  'Full Paid': 'px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px]',
  'Fully Paid': 'px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px]',
  Paid: 'px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px]',
  'Advance Paid': 'px-2.5 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-[11px]',
  'Awaiting Advance': 'px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-[11px]',
  Unpaid: 'px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-muted border border-outline font-label text-[11px]',
};

export default function Bookings() {
  const { bookings, fetchAdminBookings, createManualBooking, bulkMutateBookings, updateBookingStatus } = useBooking();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState('table');
  const [kanbanBusyRef, setKanbanBusyRef] = useState('');
  const [activeStatus, setActiveStatus] = useState('All');
  const [query, setQuery] = useState('');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortMode, setSortMode] = useState('newest');
  const [selectedRefs, setSelectedRefs] = useState([]);
  const [bulkStatusTarget, setBulkStatusTarget] = useState('Confirmed');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Manual Walk-in / Phone Booking Modal State
  const [newModalOpen, setNewModalOpen] = useState(searchParams.get('new') === '1');
  const [creating, setCreating] = useState(false);
  const [mName, setMName] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mService, setMService] = useState('Saree Pre-Pleating');
  const [mDate, setMDate] = useState('');
  const [mTime, setMTime] = useState('09:00 AM');
  const [mQty, setMQty] = useState('3 sarees');
  const [mSource, setMSource] = useState('phone');
  const [mStatus, setMStatus] = useState('Confirmed');
  const [mPayStatus, setMPayStatus] = useState('Unpaid');
  const [mQuoted, setMQuoted] = useState('');
  const [mAdvance, setMAdvance] = useState('');
  const [mNotes, setMNotes] = useState('');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setNewModalOpen(true);
    }
  }, [searchParams]);

  const closeNewModal = () => {
    setNewModalOpen(false);
    if (searchParams.has('new')) {
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const allRows = useMemo(() => {
    const countsByPhone = new Map();
    bookings.forEach((b) => {
      const p = normalizeIndianPhone(b.phone);
      if (p) countsByPhone.set(p, (countsByPhone.get(p) || 0) + 1);
    });
    return bookings
      .filter((b) => !b.archived)
      .map((b) => {
        const p = normalizeIndianPhone(b.phone);
        return {
          ...b,
          repeatVisits: p ? countsByPhone.get(p) || 1 : 1,
          statusClass: STATUS_BADGE[b.status] || STATUS_BADGE.New,
          payClass: PAY_BADGE[b.paymentStatus] || PAY_BADGE.Unpaid,
        };
      });
  }, [bookings]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allRows.filter((row) => {
      const matchStatus = activeStatus === 'All' || row.status === activeStatus;
      const matchService =
        serviceFilter === 'All' ||
        row.service === serviceFilter ||
        (serviceFilter === 'Bridal & Event Draping' && String(row.serviceMode) === 'draping') ||
        (serviceFilter === 'Saree Pre-Pleating' && String(row.serviceMode) === 'pre-pleating');
      const matchFrom = !dateFrom || (row.date && row.date >= dateFrom);
      const matchTo = !dateTo || (row.date && row.date <= dateTo);
      const matchQ =
        !q ||
        row.ref.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        String(row.phone || '').toLowerCase().includes(q) ||
        row.service.toLowerCase().includes(q);
      return matchStatus && matchService && matchFrom && matchTo && matchQ;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'date_asc') return (a.date || '9999').localeCompare(b.date || '9999');
      if (sortMode === 'balance_desc') return (b.balanceDue || 0) - (a.balanceDue || 0);
      return b.ref.localeCompare(a.ref);
    });
  }, [allRows, activeStatus, serviceFilter, dateFrom, dateTo, query, sortMode]);

  const { visibleCount, isLoadingMore, hasMore, sentinelRef, reset } = useInfiniteScroll({
    totalCount: filteredRows.length,
    batchSize: 10,
    delayMs: 200,
  });

  const toggleSelectRef = (ref) => {
    setSelectedRefs((prev) =>
      prev.includes(ref) ? prev.filter((r) => r !== ref) : [...prev, ref]
    );
  };

  const visibleSlice = filteredRows.slice(0, visibleCount);
  const allVisibleSelected =
    visibleSlice.length > 0 && visibleSlice.every((r) => selectedRefs.includes(r.ref));

  const toggleSelectAllVisible = () => {
    const visibleIds = visibleSlice.map((r) => r.ref);
    if (allVisibleSelected) {
      setSelectedRefs((prev) => prev.filter((r) => !visibleIds.includes(r)));
    } else {
      setSelectedRefs((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkStatus = async () => {
    if (selectedRefs.length === 0) return;
    setBulkBusy(true);
    const res = await bulkMutateBookings(selectedRefs, { status: bulkStatusTarget });
    setBulkBusy(false);
    if (res.ok) {
      showToast(`Updated ${res.count} booking(s) to "${bulkStatusTarget}".`, 'success');
      setSelectedRefs([]);
    } else {
      showToast(res.error || 'Bulk status update failed', 'error');
    }
  };

  const handleBulkArchive = async () => {
    if (selectedRefs.length === 0) return;
    setBulkBusy(true);
    const res = await bulkMutateBookings(selectedRefs, { archived: true });
    setBulkBusy(false);
    if (res.ok) {
      showToast(`Archived ${res.count} selected booking(s).`, 'success');
      setSelectedRefs([]);
    } else {
      showToast(res.error || 'Bulk archive failed', 'error');
    }
  };

  const handleExportCsv = (rowsToExport = filteredRows) => {
    const csv = buildCsvString(
      [
        { label: 'Reference', key: 'ref' },
        { label: 'Source', key: 'source' },
        { label: 'Customer', key: 'name' },
        { label: 'Phone', get: (r) => `${r.cc || '+91'} ${r.phone || ''}`.trim() },
        { label: 'Email', key: 'email' },
        { label: 'Service', key: 'service' },
        { label: 'Date', key: 'date' },
        { label: 'Time', key: 'time' },
        { label: 'Quantity / Scope', get: (r) => r.qtyLabel || r.extra || '' },
        { label: 'Status', key: 'status' },
        { label: 'Payment Status', key: 'paymentStatus' },
        { label: 'Quoted (INR)', key: 'quotedAmount' },
        { label: 'Advance (INR)', key: 'advanceAmount' },
        { label: 'Balance Due (INR)', key: 'balanceDue' },
        { label: 'Submitted At', key: 'submittedAt' },
      ],
      rowsToExport
    );
    const today = new Date().toISOString().split('T')[0];
    triggerFileDownload(`lakshy-bookings-${today}.csv`, csv);
    showToast(`Exported ${rowsToExport.length} booking rows to CSV.`, 'success');
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    if (!mName.trim() || !mPhone.trim() || !mDate) {
      showToast('Customer name, phone, and event/ready date are required.', 'error');
      return;
    }
    setCreating(true);
    const serviceMode = mService.toLowerCase().includes('drap') ? 'draping' : 'pre-pleating';
    const res = await createManualBooking({
      name: mName,
      phone: mPhone,
      email: mEmail,
      service: mService,
      serviceMode,
      date: mDate,
      time: mTime,
      qtyLabel: mQty,
      extra: mNotes || mQty,
      source: mSource,
      status: mStatus,
      paymentStatus: mPayStatus,
      quotedAmount: mQuoted,
      advanceAmount: mAdvance,
      details: { notes: mNotes },
    });
    setCreating(false);

    if (!res.ok) {
      showToast(res.error || 'Could not create manual booking', 'error');
      return;
    }
    showToast(`Manual booking ${res.booking.ref} created!`, 'success');
    setMName('');
    setMPhone('');
    setMEmail('');
    setMQuoted('');
    setMAdvance('');
    setMNotes('');
    closeNewModal();
  };

  return (
    <AdminLayout title="Bookings">
      <PullToRefresh onRefresh={fetchAdminBookings} toastMessage="Bookings synced from Supabase">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-headline text-headline-lg text-on-surface">Bookings &amp; Ledger</h1>
              <p className="font-body text-body-sm text-on-surface-muted">
                Search, filter, log walk-in/phone orders, and export customer records cleanly.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded border border-outline-strong bg-surface p-0.5">
                {[
                  ['table', 'Table', 'list_alt'],
                  ['kanban', 'Kanban', 'dashboard'],
                ].map(([mode, label, icon]) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={viewMode === mode}
                    onClick={() => setViewMode(mode)}
                    className={`min-h-[44px] px-3 rounded font-label text-label-sm inline-flex items-center gap-1.5 ${
                      viewMode === mode ? 'bg-primary text-on-primary' : 'text-on-surface-muted hover:text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{icon}</span>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleExportCsv(filteredRows)}
                disabled={filteredRows.length === 0}
                className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md hover:bg-surface-container inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
                <span>Export CSV ({filteredRows.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setNewModalOpen(true)}
                className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
                <span>New Walk-In / Phone Booking</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {STATUS_TABS.map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={activeStatus === st}
                  onClick={() => { setActiveStatus(st); reset(); }}
                  className={
                    activeStatus === st
                      ? 'min-h-[44px] px-3.5 rounded-full bg-primary text-on-primary font-label text-[12px] whitespace-nowrap'
                      : 'min-h-[44px] px-3.5 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-[12px] whitespace-nowrap'
                  }
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/archived-bookings')}
              className="min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface-container text-on-surface font-label text-label-sm inline-flex items-center gap-1.5 shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">inventory_2</span>
              <span>Archived Records</span>
            </button>
          </div>

          {/* Search & Multi-Filter Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ref, name, or phone..."
              aria-label="Search bookings"
              className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              aria-label="Filter by service"
              className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="All">All Services</option>
              <option value="Saree Pre-Pleating">Saree Pre-Pleating</option>
              <option value="Bridal & Event Draping">Bridal &amp; Event Draping</option>
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              title="From date"
              className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-body-sm tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              title="To date"
              className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-body-sm tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value)}
              aria-label="Sort bookings"
              className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong font-label text-label-md focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="newest">Sort: Newest Ref</option>
              <option value="date_asc">Sort: Event Date (Earliest)</option>
              <option value="balance_desc">Sort: Balance Due (High–Low)</option>
            </select>
          </div>

          <p aria-live="polite" className="font-body text-body-sm text-on-surface-muted tabular-nums">
            Showing {visibleSlice.length} of {filteredRows.length} matching booking{filteredRows.length === 1 ? '' : 's'}
            {selectedRefs.length > 0 ? ` · ${selectedRefs.length} selected` : ''}
          </p>

          {selectedRefs.length > 0 && (
            <div
              role="region"
              aria-label="Bulk selection actions"
              className="sticky top-[72px] lg:top-2 z-30 bg-plum-deep text-on-primary border border-antique-gold/60 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg"
            >
              <div className="flex items-center gap-2 font-label text-label-md">
                <span className="px-2 py-0.5 rounded bg-antique-gold text-plum-deep font-mono tabular-nums">
                  {selectedRefs.length}
                </span>
                <span>Selected</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bulkStatusTarget}
                  onChange={(e) => setBulkStatusTarget(e.target.value)}
                  aria-label="Bulk target status"
                  className="min-h-[38px] px-2.5 rounded bg-surface text-on-surface font-label text-label-sm"
                >
                  {STATUS_TABS.filter((s) => s !== 'All').map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={handleBulkStatus}
                  className="min-h-[38px] px-3.5 rounded bg-antique-gold text-plum-deep font-label text-label-sm hover:opacity-90 disabled:opacity-50"
                >
                  Apply Status
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={handleBulkArchive}
                  className="min-h-[38px] px-3.5 rounded border border-on-primary/40 text-on-primary font-label text-label-sm hover:bg-white/10 disabled:opacity-50"
                >
                  Archive Selected
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv(allRows.filter((r) => selectedRefs.includes(r.ref)))}
                  className="min-h-[38px] px-3.5 rounded border border-on-primary/40 text-on-primary font-label text-label-sm hover:bg-white/10"
                >
                  Export Selected CSV
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRefs([])}
                  className="min-h-[38px] px-2.5 text-label-sm font-label text-gold-container hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {filteredRows.length === 0 ? (
            <div className="bg-surface border border-outline rounded-lg p-12 text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">filter_alt_off</span>
              <h2 className="font-headline text-headline-md text-on-surface">No Bookings Match These Filters</h2>
              <button
                type="button"
                onClick={() => {
                  setActiveStatus('All');
                  setQuery('');
                  setServiceFilter('All');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              {viewMode === 'kanban' ? (
                <Suspense fallback={<div className="h-72 rounded-lg bg-surface-container animate-pulse" />}>
                  <BookingKanbanBoard
                    rows={filteredRows}
                    busyRef={kanbanBusyRef}
                    onMoveStatus={async (ref, targetStatus, item) => {
                      setKanbanBusyRef(ref);
                      const res = await updateBookingStatus(ref, targetStatus, {
                        notifyCustomer: Boolean(item?.email),
                      });
                      setKanbanBusyRef('');
                      if (res.ok) showToast(`Moved ${ref} to ${targetStatus}`);
                      else showToast(res.error || 'Could not update status', 'error');
                    }}
                  />
                </Suspense>
              ) : (
              <>
              {/* Desktop Ledger Table */}
              <div className="hidden md:block bg-surface border border-outline rounded-lg overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-container border-b border-outline">
                    <tr>
                      <th className="px-2 py-2 w-12">
                        <label className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            aria-label="Select all visible bookings"
                            className="w-4 h-4 rounded text-primary"
                          />
                        </label>
                      </th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Ref</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Customer</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Service</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Date</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Status</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Ledger</th>
                      <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {visibleSlice.map((row) => (
                      <tr key={row.ref} className={`hover:bg-surface-container-low ${selectedRefs.includes(row.ref) ? 'bg-silk-warm/45' : ''}`}>
                        <td className="px-2 py-2">
                          <label className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedRefs.includes(row.ref)}
                              onChange={() => toggleSelectRef(row.ref)}
                              aria-label={`Select booking ${row.ref}`}
                              className="w-4 h-4 rounded text-primary"
                            />
                          </label>
                        </td>
                        <td className="px-4 py-3 font-mono text-mono-md tabular-nums whitespace-nowrap">
                          {row.ref}
                          {row.source && row.source !== 'website' && (
                            <span className="block text-[10px] font-label uppercase text-antique-gold-text">
                              {row.source}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-body text-body-md">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium text-on-surface">{row.name}</span>
                            {row.repeatVisits > 1 && (
                              <span className="px-1.5 py-0.5 rounded bg-gold-container text-on-gold-container font-label text-[10px] tabular-nums" title="Repeat client">
                                {row.repeatVisits}× Client
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[12px] text-on-surface-muted tabular-nums">
                            {row.cc || '+91'} {row.phone}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-body text-body-sm">
                          {row.serviceShort || row.service}
                          {row.qtyLabel && <span className="block text-on-surface-muted">{row.qtyLabel}</span>}
                        </td>
                        <td className="px-4 py-3 font-mono text-mono-md tabular-nums whitespace-nowrap">
                          {row.date || 'TBD'}
                          {row.time && <span className="block text-[11px] text-on-surface-muted">{row.time}</span>}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full font-label text-[11px] whitespace-nowrap ${row.statusClass}`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <span className={`${row.payClass} inline-block mb-1`}>{row.paymentStatus}</span>
                          <span className="block font-mono text-[12px] text-on-surface-muted">
                            {row.quotedAmount ? `₹${Number(String(row.quotedAmount).replace(/\D/g, '') || 0).toLocaleString('en-IN')}` : 'Unquoted'}
                            {row.balanceDue > 0 ? ` · Bal ₹${row.balanceDue.toLocaleString('en-IN')}` : ''}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            to={`/admin/booking-details?ref=${encodeURIComponent(row.ref)}`}
                            className="min-h-[44px] px-2 -mx-2 inline-flex items-center font-label text-label-md text-primary hover:underline"
                          >
                            Manage
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards (360px) */}
              <div className="md:hidden flex flex-col gap-3">
                <label className="min-h-[44px] px-3 rounded border border-outline bg-surface-container-low inline-flex items-center gap-2.5 cursor-pointer self-start">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <span className="font-label text-label-sm text-on-surface">
                    Select All Visible ({visibleSlice.length})
                  </span>
                </label>
                {visibleSlice.map((row) => (
                  <article key={row.ref} className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="min-h-[44px] inline-flex items-center gap-2 cursor-pointer pr-2">
                        <input
                          type="checkbox"
                          checked={selectedRefs.includes(row.ref)}
                          onChange={() => toggleSelectRef(row.ref)}
                          aria-label={`Select booking ${row.ref}`}
                          className="w-4 h-4 rounded text-primary"
                        />
                        <span className="font-mono text-mono-md text-primary tabular-nums">{row.ref}</span>
                      </label>
                      <span className={`px-2.5 py-0.5 rounded-full font-label text-[11px] ${row.statusClass}`}>
                        {row.status}
                      </span>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-title text-title-md text-on-surface">{row.name}</p>
                        {row.repeatVisits > 1 && (
                          <span className="px-1.5 py-0.5 rounded bg-gold-container text-on-gold-container font-label text-[10px] tabular-nums">
                            {row.repeatVisits}x Client
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[12px] text-on-surface-muted tabular-nums">
                        {row.cc || '+91'} {row.phone}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-muted mt-0.5 tabular-nums">
                        {row.serviceShort || row.service} · {row.date || 'TBD'}
                      </p>
                      <p className="font-mono text-[12px] text-on-surface-muted mt-1 tabular-nums">
                        {row.quotedAmount ? `Quote: ₹${Number(String(row.quotedAmount).replace(/\D/g, '') || 0).toLocaleString('en-IN')}` : 'Unquoted'}
                        {row.balanceDue > 0 ? ` · Bal: ₹${row.balanceDue.toLocaleString('en-IN')}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-outline">
                      <span className={row.payClass}>{row.paymentStatus}</span>
                      <Link
                        to={`/admin/booking-details?ref=${encodeURIComponent(row.ref)}`}
                        className="font-label text-label-md text-primary underline min-h-[44px] inline-flex items-center"
                      >
                        Manage Record
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              {hasMore && (
                <div ref={sentinelRef} className="py-2 flex flex-col gap-3">
                  {isLoadingMore && <SkeletonLoader rows={2} />}
                </div>
              )}
              </>
              )}
            </>
          )}
        </div>
      </PullToRefresh>

      {/* Manual Walk-In / Phone Booking Modal */}
      <ModalDialog open={newModalOpen} onClose={closeNewModal} titleId="manual-booking-title" maxWidthClass="max-w-2xl">
        <div className="flex items-center justify-between border-b border-outline pb-3">
          <h2 id="manual-booking-title" className="font-headline text-headline-md text-on-surface">
            Add Walk-In / Phone Booking
          </h2>
          <button
            type="button"
            onClick={closeNewModal}
            aria-label="Close modal"
            className="w-11 h-11 rounded flex items-center justify-center text-on-surface-muted hover:bg-surface-container"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>

        <form onSubmit={handleCreateManual} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Customer Name *</span>
            <input type="text" required value={mName} onChange={(e) => setMName(e.target.value)} placeholder="e.g., Kavitha Natarajan" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Mobile Number *</span>
            <input type="tel" inputMode="tel" autoComplete="tel" required value={mPhone} onChange={(e) => setMPhone(e.target.value)} placeholder="e.g., 98765 43210" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Customer Email (Optional)</span>
            <input type="email" inputMode="email" autoComplete="email" value={mEmail} onChange={(e) => setMEmail(e.target.value)} placeholder="e.g., kavitha.n@gmail.com" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Booking Source</span>
            <select value={mSource} onChange={(e) => setMSource(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface">
              <option value="phone">Phone Call / WhatsApp</option>
              <option value="walk_in">Studio Walk-In</option>
              <option value="instagram">Instagram DM</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Service *</span>
            <select value={mService} onChange={(e) => setMService(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface">
              <option value="Saree Pre-Pleating">Saree Pre-Pleating</option>
              <option value="Bridal & Event Draping">Bridal &amp; Event Draping</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Quantity / Headcount</span>
            <input type="text" value={mQty} onChange={(e) => setMQty(e.target.value)} placeholder="e.g., 5 sarees or 2 drapes" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Event / Ready Date *</span>
            <input type="date" required value={mDate} onChange={(e) => setMDate(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Preferred Time</span>
            <input type="text" value={mTime} onChange={(e) => setMTime(e.target.value)} placeholder="e.g., 05:30 AM" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Initial Status</span>
            <select value={mStatus} onChange={(e) => setMStatus(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface">
              {STATUS_TABS.filter((s) => s !== 'All').map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Payment Status</span>
            <select value={mPayStatus} onChange={(e) => setMPayStatus(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface">
              {['Unpaid', 'Awaiting Advance', 'Advance Paid', 'Full Paid'].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Quoted Amount (INR)</span>
            <input type="number" min="0" value={mQuoted} onChange={(e) => setMQuoted(e.target.value)} placeholder="e.g., 3500" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Advance Paid (INR)</span>
            <input type="number" min="0" value={mAdvance} onChange={(e) => setMAdvance(e.target.value)} placeholder="e.g., 1000" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
          </label>
          <label className="sm:col-span-2 flex flex-col gap-1">
            <span className="font-label text-label-sm">Notes / Venue / Fabric Details</span>
            <textarea rows={2} value={mNotes} onChange={(e) => setMNotes(e.target.value)} className="p-3 rounded border border-outline-strong bg-surface" />
          </label>

          <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2 border-t border-outline">
            <button type="button" onClick={closeNewModal} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">
              Cancel
            </button>
            <button type="submit" disabled={creating} className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-60">
              {creating ? 'Creating...' : 'Create Booking Record'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </AdminLayout>
  );
}
