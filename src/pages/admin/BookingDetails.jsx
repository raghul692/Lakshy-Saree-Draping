import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import ModalDialog from '../../components/common/ModalDialog';
import CustomerHistoryPanel from '../../components/admin/CustomerHistoryPanel';
import PrintableInvoiceModal from '../../components/admin/PrintableInvoiceModal';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { buildWaUrl, DEFAULT_WHATSAPP_TEMPLATES, formatWaTemplate } from '../../lib/whatsappTemplates';

const PIPELINE_STATUSES = [
  'New',
  'Contacted',
  'Confirmed',
  'Pre-Pleating',
  'Ready for Pickup',
  'Completed',
  'Cancelled',
  'Rejected',
];

const PAYMENT_STATUSES = ['Unpaid', 'Awaiting Advance', 'Advance Paid', 'Full Paid'];

export default function BookingDetails() {
  const [searchParams] = useSearchParams();
  const {
    bookings,
    loadingBookings,
    getBookingByRef,
    updateBookingStatus,
    updatePaymentStatus,
    updateBookingDetails,
    assignArtist,
    archiveBooking,
  } = useBooking();
  const { settings, contentBlocks } = useSiteConfig();
  const { showToast } = useToast();

  const refParam = searchParams.get('ref');
  const liveRec = getBookingByRef(refParam);

  const [opStatus, setOpStatus] = useState('New');
  const [notifyOnStatus, setNotifyOnStatus] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingArtist, setSavingArtist] = useState(false);

  const artistRoster = useMemo(() => {
    const list = Array.isArray(contentBlocks?.team_artists) && contentBlocks.team_artists.length
      ? contentBlocks.team_artists
      : [{ name: 'Mrs. Poonguzhali', role: 'Founder & Lead Bridal Drapist', active: true }];
    return list.filter((a) => a.active !== false);
  }, [contentBlocks?.team_artists]);

  const artistSameDayConflicts = useMemo(() => {
    if (!liveRec?.date || !liveRec?.assignedArtist) return [];
    return bookings.filter(
      (b) =>
        !b.archived &&
        b.ref !== liveRec.ref &&
        b.date === liveRec.date &&
        b.assignedArtist === liveRec.assignedArtist &&
        b.status !== 'Cancelled' &&
        b.status !== 'Rejected'
    );
  }, [bookings, liveRec]);

  const handleArtistChange = async (artistName) => {
    if (!liveRec || savingArtist) return;
    setSavingArtist(true);
    const res = await assignArtist(liveRec.ref, artistName);
    setSavingArtist(false);
    if (res.ok) {
      showToast(artistName ? `Assigned to ${artistName}` : 'Artist assignment cleared', 'success');
    } else {
      showToast(res.error || 'Could not assign artist', 'error');
    }
  };

  const [paySelect, setPaySelect] = useState('Unpaid');
  const [payQuoted, setPayQuoted] = useState('');
  const [payAdvance, setPayAdvance] = useState('');
  const [savingPay, setSavingPay] = useState(false);

  const [archiveModal, setArchiveModal] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editExtra, setEditExtra] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [editReason, setEditReason] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (!liveRec) return;
    setOpStatus(liveRec.status || 'New');
    setPaySelect(liveRec.paymentStatus || 'Unpaid');
    setPayQuoted(liveRec.quotedAmount || '');
    setPayAdvance(liveRec.advanceAmount || '');
    setEditDate(liveRec.date || '');
    setEditTime(liveRec.time || '');
    setEditExtra(liveRec.extra || '');
    setEditVenue(liveRec.venueAddress || [liveRec.venueName, liveRec.venueArea].filter(Boolean).join(', '));
  }, [liveRec]);

  const sameDayOthers = useMemo(() => {
    if (!liveRec?.date) return [];
    return bookings.filter(
      (b) =>
        !b.archived &&
        b.ref !== liveRec.ref &&
        b.date === liveRec.date &&
        b.status !== 'Cancelled' &&
        b.status !== 'Rejected'
    );
  }, [bookings, liveRec]);

  const computedBalance = useMemo(() => {
    const q = Number(String(payQuoted || '').replace(/[^0-9]/g, '') || 0);
    const a = Number(String(payAdvance || '').replace(/[^0-9]/g, '') || 0);
    return Math.max(0, q - a);
  }, [payQuoted, payAdvance]);

  const handleStatusChange = async (val) => {
    if (!liveRec || savingStatus) return;
    setOpStatus(val);
    setSavingStatus(true);
    const res = await updateBookingStatus(liveRec.ref, val, {
      notifyCustomer: notifyOnStatus && Boolean(liveRec.email),
    });
    setSavingStatus(false);

    if (!res.ok) {
      setOpStatus(liveRec.status);
      showToast(res.error || 'Failed to update status', 'error');
      return;
    }

    if (notifyOnStatus && liveRec.email && res.notifyResult && !res.notifyResult.ok) {
      showToast(`Status saved (${val}), but customer email failed — use WhatsApp fallback.`, 'warning');
    } else {
      showToast(`Status updated to ${val}`, 'success');
    }
  };

  const handleSavePayment = async () => {
    if (!liveRec || savingPay) return;
    if ((payQuoted && Number(payQuoted) < 0) || (payAdvance && Number(payAdvance) < 0)) {
      showToast('Quoted or advance amount cannot be negative.', 'error');
      return;
    }
    setSavingPay(true);
    const res = await updatePaymentStatus(liveRec.ref, paySelect, payQuoted, payAdvance);
    setSavingPay(false);
    if (!res.ok) {
      showToast(res.error || 'Could not update payment status.', 'error');
      return;
    }
    showToast(`Payment saved (${paySelect} · Bal ₹${computedBalance.toLocaleString('en-IN')})`, 'success');
  };

  const handleConfirmArchive = async () => {
    if (!liveRec) return;
    setArchiveModal(false);
    const nextArch = !liveRec.archived;
    const res = await archiveBooking(liveRec.ref, nextArch);
    if (!res.ok) {
      showToast(res.error || 'Archive action failed', 'error');
      return;
    }
    showToast(`${liveRec.ref} ${nextArch ? 'archived' : 'restored'}.`, 'success');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!liveRec || !editReason.trim()) {
      showToast('Please enter a modification reason for the audit trail.', 'error');
      return;
    }
    setSavingEdit(true);
    const res = await updateBookingDetails(liveRec.ref, {
      date: editDate,
      timeSlot: editTime.trim(),
      extra: editExtra.trim(),
      detailsPatch: { venueAddress: editVenue.trim() },
      reason: editReason.trim(),
    });
    setSavingEdit(false);
    if (!res.ok) {
      showToast(res.error || 'Failed to update details', 'error');
      return;
    }
    setEditReason('');
    setEditModal(false);
    showToast('Booking details updated and logged to audit trail.', 'success');
  };

  if (loadingBookings && !liveRec) {
    return (
      <AdminLayout title="Loading Booking...">
        <div className="bg-surface border border-outline rounded-lg p-10 text-center text-body-md text-on-surface-muted">
          Loading live Supabase booking record...
        </div>
      </AdminLayout>
    );
  }

  if (!refParam || !liveRec) {
    return (
      <AdminLayout title="Booking Not Found">
        <div className="max-w-lg mx-auto my-8 bg-surface border border-outline rounded-lg p-8 text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-error text-display-md" aria-hidden="true">search_off</span>
          <h1 className="font-headline text-headline-lg text-on-surface">Booking Reference Not Found</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            {refParam
              ? <>No live record matching <span className="font-mono text-primary">{refParam}</span> was found.</>
              : 'Select any booking from the Bookings ledger to view or modify its details.'}
          </p>
          <Link
            to="/admin/bookings"
            className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg"
          >
            Open Bookings Ledger
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const cleanWa = `${liveRec.cc || '+91'}${liveRec.phone || ''}`.replace(/\D/g, '');
  const isDraping = liveRec.serviceMode === 'draping' || String(liveRec.service || '').toLowerCase().includes('drap');

  return (
    <AdminLayout title={liveRec.ref}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/bookings" className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span>Back to Bookings</span>
        </Link>
        <span className="font-mono text-label-sm text-on-surface-muted uppercase">
          Source: {liveRec.source || 'website'} {liveRec.archived ? '· ARCHIVED' : ''}
        </span>
      </div>

      {/* Header + Pipeline Control */}
      <section className="bg-surface border border-outline rounded-lg p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-headline-md text-primary font-semibold tabular-nums">{liveRec.ref}</h1>
            <span className="px-3 py-1 rounded-full bg-gold-container text-on-gold-container border border-antique-gold font-label text-label-sm">
              {opStatus}
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
            {liveRec.service} · Submitted {liveRec.submittedAt || 'Recently'}
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
              <span className="font-label text-label-sm text-on-surface-muted">Artist:</span>
              <select
                value={liveRec.assignedArtist || ''}
                disabled={savingArtist}
                onChange={(e) => handleArtistChange(e.target.value)}
                className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="">Unassigned</option>
                {artistRoster.map((a) => (
                  <option key={a.name} value={a.name}>{a.name}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="font-label text-label-sm text-on-surface-muted">Pipeline:</span>
              <select
                value={opStatus}
                disabled={savingStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              >
                {PIPELINE_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => setInvoiceOpen(true)}
              className="min-h-[44px] px-4 rounded border border-antique-gold bg-silk-warm/60 text-primary font-label text-label-md hover:bg-gold-container/50 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">receipt_long</span>
              <span>Print / Save Quote</span>
            </button>
            <button
              type="button"
              onClick={() => setArchiveModal(true)}
              className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface-container text-on-surface font-label text-label-md hover:border-error hover:text-error inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {liveRec.archived ? 'unarchive' : 'inventory_2'}
              </span>
              <span>{liveRec.archived ? 'Restore Record' : 'Archive'}</span>
            </button>
          </div>
          {liveRec.email && (
            <label className="inline-flex items-center gap-2 text-body-sm text-on-surface-muted cursor-pointer">
              <input
                type="checkbox"
                checked={notifyOnStatus}
                onChange={(e) => setNotifyOnStatus(e.target.checked)}
                className="rounded text-primary"
              />
              <span>Send customer status update email on change</span>
            </label>
          )}
        </div>
      </section>

      {artistSameDayConflicts.length > 0 && (
        <div role="alert" className="bg-error-container border border-error rounded-lg p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">warning</span>
          <div>
            <p className="font-title text-title-md text-on-error-container">
              Artist Schedule Conflict: {liveRec.assignedArtist} is already assigned to {artistSameDayConflicts.length} other booking(s) on {liveRec.date} ({artistSameDayConflicts.map((c) => `${c.ref} ${c.time || ''}`.trim()).join(', ')}).
            </p>
          </div>
        </div>
      )}

      {sameDayOthers.length > 0 && (
        <div className="bg-warning-container border border-warning rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">warning</span>
            <div>
              <p className="font-title text-title-md text-on-warning-container">
                Same-Day Overlap on {liveRec.date} ({sameDayOthers.length} other active booking{sameDayOthers.length > 1 ? 's' : ''})
              </p>
              <p className="font-body text-body-sm text-on-warning-container">
                Also booked: {sameDayOthers.map((o) => `${o.ref} (${o.name} · ${o.time || 'TBD'})`).join(', ')}
              </p>
            </div>
          </div>
          <Link
            to="/admin/calendar-conflicts"
            className="min-h-[40px] px-4 inline-flex items-center justify-center rounded border border-warning bg-surface text-on-warning-container font-label text-label-sm shrink-0"
          >
            Inspect Calendar
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 flex flex-col gap-6">
          {/* Customer Contact */}
          <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
              <h2 className="font-headline text-headline-md text-on-surface">Customer Information</h2>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildWaUrl(
                    cleanWa,
                    formatWaTemplate(
                      contentBlocks?.whatsapp_templates?.admin_status_update ||
                        DEFAULT_WHATSAPP_TEMPLATES.admin_status_update,
                      {
                        name: liveRec.name,
                        ref: liveRec.ref,
                        status: opStatus,
                        date: liveRec.date || 'TBD',
                        phone: settings.studio_phone,
                      }
                    )
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded bg-success text-on-success font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
                  <span>WhatsApp Client</span>
                </a>
                <a
                  href={`tel:+${cleanWa}`}
                  className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">call</span>
                  <span>Call</span>
                </a>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Name</span>
                <p className="font-body text-body-md text-on-surface font-medium">{liveRec.name}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Mobile</span>
                <p className="font-mono text-mono-md text-on-surface tabular-nums">
                  {liveRec.cc || '+91'} {liveRec.phone}
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Email</span>
                <p className="font-body text-body-md text-on-surface break-all">
                  {liveRec.email || 'Not provided'}
                </p>
              </div>
            </div>
          </section>

          {/* Service & Schedule Details */}
          <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <h2 className="font-headline text-headline-md text-on-surface">
                {isDraping ? 'Bridal & Event Schedule' : 'Pre-Pleating Schedule & Fabric'}
              </h2>
              <button
                type="button"
                onClick={() => setEditModal(true)}
                className="min-h-[40px] px-3.5 rounded border border-outline-strong font-label text-label-sm text-primary hover:bg-surface-container"
              >
                Edit Schedule / Notes
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Date &amp; Time</span>
                <p className="font-mono text-mono-md text-on-surface tabular-nums">
                  {liveRec.date || 'TBD'}{liveRec.time ? ` · ${liveRec.time}` : ''}
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Quantity / Scope</span>
                <p className="font-body text-body-md text-on-surface">
                  {liveRec.qtyLabel || liveRec.extra || 'Standard Request'}
                </p>
              </div>
              {(liveRec.venueAddress || liveRec.venueName || liveRec.venueArea) && (
                <div className="sm:col-span-2">
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Venue Address</span>
                  <p className="font-body text-body-md text-on-surface">
                    {liveRec.venueAddress || [liveRec.venueName, liveRec.venueArea].filter(Boolean).join(', ')}
                  </p>
                </div>
              )}
              {(liveRec.extra || liveRec.notes) && (
                <div className="sm:col-span-2">
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Additional Details / Handover</span>
                  <p className="font-body text-body-md text-on-surface">
                    {[liveRec.extra, liveRec.handoverMethod, liveRec.notes].filter(Boolean).join(' · ')}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Financial Ledger */}
          <section aria-label="Financial Ledger" className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">Payment &amp; Financial Ledger</h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Updates live revenue KPIs on Overview and shows balance summary on Track Booking.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface border border-outline font-label text-label-sm">
                Balance Due: <strong className="font-mono tabular-nums text-primary">₹{computedBalance.toLocaleString('en-IN')}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Payment Status</span>
                <select
                  value={paySelect}
                  onChange={(e) => setPaySelect(e.target.value)}
                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-label text-label-md text-on-surface"
                >
                  {PAYMENT_STATUSES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Quoted Amount (INR)</span>
                <input
                  type="number"
                  min="0"
                  value={payQuoted}
                  onChange={(e) => setPayQuoted(e.target.value)}
                  placeholder="e.g., 3500"
                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-mono-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Advance Received (INR)</span>
                <input
                  type="number"
                  min="0"
                  value={payAdvance}
                  onChange={(e) => setPayAdvance(e.target.value)}
                  placeholder="e.g., 1000"
                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-mono-md tabular-nums"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingPay}
                onClick={handleSavePayment}
                className="min-h-[44px] px-5 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-60"
              >
                {savingPay ? 'Saving...' : 'Save Ledger Entry'}
              </button>
            </div>
          </section>

          <CustomerHistoryPanel
            phone={liveRec.phone}
            currentRef={liveRec.ref}
            allBookings={bookings}
          />
        </div>

        {/* Live Persisted Booking Timeline */}
        <aside className="xl:col-span-4 bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4 h-fit">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">
            Booking Timeline
          </h2>
          {(!liveRec.timeline || liveRec.timeline.length === 0) ? (
            <p className="font-body text-body-sm text-on-surface-muted">
              Submitted {liveRec.submittedAt}. Subsequent status and payment changes log here automatically.
            </p>
          ) : (
            <ol className="flex flex-col gap-4 text-body-sm">
              {liveRec.timeline.map((item, i) => (
                <li
                  key={`${item.title}-${i}`}
                  className={`flex flex-col gap-0.5 border-l-2 pl-3 ${i === 0 ? 'border-primary' : 'border-antique-gold'}`}
                >
                  <span className="font-title text-on-surface">{item.title}</span>
                  <span className="font-body text-on-surface-muted">{item.desc}</span>
                  <span className="font-mono text-[12px] text-on-surface-muted tabular-nums">{item.time}</span>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>

      {/* Archive / Restore Confirmation Modal */}
      <ModalDialog open={archiveModal} onClose={() => setArchiveModal(false)} titleId="archive-booking-title" maxWidthClass="max-w-md">
        <h2 id="archive-booking-title" className="font-headline text-headline-md text-on-surface">
          {liveRec.archived ? 'Restore Archived Record?' : 'Archive This Record?'}
        </h2>
        <p className="font-body text-body-md text-on-surface-muted">
          {liveRec.archived
            ? `Restoring ${liveRec.ref} returns it to the active Bookings ledger.`
            : `Archiving removes ${liveRec.ref} from active bookings while preserving all data under Archived Records.`}
        </p>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={() => setArchiveModal(false)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmArchive}
            className={`min-h-[44px] px-4 rounded font-label text-label-md ${liveRec.archived ? 'bg-primary text-on-primary' : 'bg-error text-on-error'}`}
          >
            {liveRec.archived ? 'Confirm Restore' : 'Confirm Archive'}
          </button>
        </div>
      </ModalDialog>

      {/* Edit Schedule & Details Modal */}
      <ModalDialog open={editModal} onClose={() => setEditModal(false)} titleId="edit-booking-title">
        <h2 id="edit-booking-title" className="font-headline text-headline-md text-on-surface">
          Edit Schedule &amp; Details ({liveRec.ref})
        </h2>
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Requested Date</span>
              <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Time Slot</span>
              <input type="text" value={editTime} onChange={(e) => setEditTime(e.target.value)} placeholder="e.g., 05:30 AM" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Service Notes / Fabric Details</span>
            <textarea rows={2} value={editExtra} onChange={(e) => setEditExtra(e.target.value)} className="p-3 rounded border border-outline-strong bg-surface" />
          </label>
          {isDraping && (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Venue Address</span>
              <input type="text" value={editVenue} onChange={(e) => setEditVenue(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
          )}
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Reason for Modification (Audit Log) *</span>
            <input
              type="text"
              required
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="e.g., Client requested earlier Muhurtham timing via WhatsApp"
              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
            />
          </label>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline">
            <button type="button" onClick={() => setEditModal(false)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">
              Cancel
            </button>
            <button type="submit" disabled={savingEdit} className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-60">
              {savingEdit ? 'Saving...' : 'Save & Log Change'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <PrintableInvoiceModal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        record={liveRec}
      />
    </AdminLayout>
  );
}
