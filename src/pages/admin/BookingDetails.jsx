import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import ModalDialog from '../../components/common/ModalDialog';
import CustomerHistoryPanel from '../../components/admin/CustomerHistoryPanel';
import PrintableInvoiceModal from '../../components/admin/PrintableInvoiceModal';
import SareeItemsPanel from '../../components/admin/SareeItemsPanel';
import BridalSessionsPanel from '../../components/admin/BridalSessionsPanel';
import QuoteLedgerPanel from '../../components/admin/QuoteLedgerPanel';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { buildWaUrl, DEFAULT_WHATSAPP_TEMPLATES, formatWaTemplate } from '../../lib/whatsappTemplates';

const PIPELINE_STATUSES = [
  'New',
  'Contacted',
  'Quote Sent',
  'Awaiting Advance',
  'Confirmed',
  'Pre-Pleating',
  'Ready for Pickup',
  'Completed',
  'Reschedule Requested',
  'Cancelled',
  'Rejected',
];

const OUTBOX_BADGE = {
  delivered: 'bg-success-container text-on-success-container',
  sent: 'bg-info-container text-on-info-container',
  queued: 'bg-warning-container text-on-warning-container',
  pending: 'bg-warning-container text-on-warning-container',
  failed: 'bg-error-container text-on-error-container',
  bounced: 'bg-error-container text-on-error-container',
  skipped: 'bg-surface-container text-on-surface-muted border border-outline',
  whatsapp_link_opened: 'bg-gold-container text-on-gold-container border border-antique-gold/50',
};

export default function BookingDetails() {
  const [searchParams] = useSearchParams();
  const {
    bookings,
    loadingBookings,
    fetchAdminBookings,
    getBookingByRef,
    updateBookingStatus,
    confirmBookingAtomic,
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
  const [canonicalArtists, setCanonicalArtists] = useState([]);

  // Conflict / Atomic Confirm Modal
  const [confirmConflictModal, setConfirmConflictModal] = useState(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [confirmingAtomic, setConfirmingAtomic] = useState(false);

  // Transition Reason Modal (for Cancelled / Rejected / Reopen)
  const [reasonModalStatus, setReasonModalStatus] = useState('');
  const [transitionReason, setTransitionReason] = useState('');

  // Outbox Logs for this booking
  const [outboxLogs, setOutboxLogs] = useState([]);
  const [retryingOutboxId, setRetryingOutboxId] = useState(null);

  const [archiveModal, setArchiveModal] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editExtra, setEditExtra] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [editReason, setEditReason] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadBookingExtras = useCallback(async () => {
    if (!isSupabaseConfigured || !refParam) return;
    const supabase = await getSupabase();
    if (!supabase) return;
    const [artRes, logRes] = await Promise.all([
      supabase.from('team_artists').select('id, name, role, is_active').eq('is_active', true).order('name'),
      supabase
        .from('notification_logs')
        .select('*')
        .eq('booking_ref', refParam)
        .order('created_at', { ascending: false })
        .limit(12),
    ]);
    if (!artRes.error && Array.isArray(artRes.data)) setCanonicalArtists(artRes.data);
    if (!logRes.error && Array.isArray(logRes.data)) setOutboxLogs(logRes.data);
  }, [refParam]);

  useEffect(() => {
    loadBookingExtras();
  }, [loadBookingExtras]);

  useEffect(() => {
    if (!liveRec) return;
    setOpStatus(liveRec.status || 'New');
    setEditDate(liveRec.date || '');
    setEditTime(liveRec.time || '');
    setEditExtra(liveRec.extra || '');
    setEditVenue(liveRec.venueAddress || [liveRec.venueName, liveRec.venueArea].filter(Boolean).join(', '));
  }, [liveRec]);

  const artistRoster = useMemo(() => {
    if (canonicalArtists.length > 0) return canonicalArtists;
    const list =
      Array.isArray(contentBlocks?.team_artists) && contentBlocks.team_artists.length
        ? contentBlocks.team_artists
        : [{ name: 'Mrs. Poonguzhali', role: 'Founder & Lead Bridal Drapist', active: true }];
    return list.filter((a) => a.active !== false);
  }, [canonicalArtists, contentBlocks?.team_artists]);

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

  const executeStatusChange = async (targetVal, reason = '') => {
    if (!liveRec || savingStatus) return;
    if (targetVal === 'Confirmed') {
      setConfirmingAtomic(true);
      const res = await confirmBookingAtomic(liveRec.ref, reason, {
        notifyCustomer: notifyOnStatus && Boolean(liveRec.email),
      });
      setConfirmingAtomic(false);
      if (res.ok) {
        setOpStatus('Confirmed');
        setConfirmConflictModal(null);
        setOverrideReason('');
        showToast('Booking atomically confirmed & schedule verified!', 'success');
        await loadBookingExtras();
      } else if (res.conflict) {
        setOpStatus(liveRec.status);
        setConfirmConflictModal(res);
      } else {
        setOpStatus(liveRec.status);
        showToast(res.error || 'Could not confirm booking', 'error');
      }
      return;
    }

    setOpStatus(targetVal);
    setSavingStatus(true);
    const res = await updateBookingStatus(liveRec.ref, targetVal, {
      notifyCustomer: notifyOnStatus && Boolean(liveRec.email),
      reason,
    });
    setSavingStatus(false);

    if (!res.ok) {
      setOpStatus(liveRec.status);
      showToast(res.error || 'Failed to update status', 'error');
      if (res.stale) await fetchAdminBookings();
      return;
    }

    await loadBookingExtras();
    if (notifyOnStatus && liveRec.email && res.notifyResult && !res.notifyResult.ok) {
      showToast(`Status saved (${targetVal}), but customer email queued/failed — use WhatsApp fallback.`, 'warning');
    } else {
      showToast(`Status updated to ${targetVal}`, 'success');
    }
  };

  const handleStatusChange = async (val) => {
    if (!liveRec) return;
    const isReopening = ['Completed', 'Cancelled', 'Rejected'].includes(liveRec.status) && val !== liveRec.status;
    if (val === 'Cancelled' || val === 'Rejected' || isReopening) {
      setReasonModalStatus(val);
      setTransitionReason('');
      return;
    }
    await executeStatusChange(val, '');
  };

  const handleConfirmTransitionReason = async (e) => {
    e.preventDefault();
    if (!transitionReason.trim()) {
      showToast('Please enter a reason for the audit trail.', 'error');
      return;
    }
    const target = reasonModalStatus;
    const rsn = transitionReason.trim();
    setReasonModalStatus('');
    setTransitionReason('');
    await executeStatusChange(target, rsn);
  };

  const handleOverrideConfirm = async (e) => {
    e.preventDefault();
    if (!overrideReason.trim()) {
      showToast('Override reason is mandatory when conflicts exist.', 'error');
      return;
    }
    await executeStatusChange('Confirmed', overrideReason.trim());
  };

  const handleWhatsAppClick = async () => {
    if (!liveRec || !isSupabaseConfigured) return;
    const supabase = await getSupabase();
    if (!supabase) return;
    await supabase
      .rpc('log_whatsapp_link_open', {
        p_booking_ref: liveRec.ref,
        p_template: 'admin_status_update',
        p_recipient_phone: `${liveRec.cc || '+91'}${liveRec.phone || ''}`,
      })
      .catch(() => {});
    setTimeout(loadBookingExtras, 400);
  };

  const handleRetryOutbox = async (logId) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    setRetryingOutboxId(logId);
    const { data, error } = await supabase.functions.invoke('booking-notify', {
      body: { retryOutboxId: logId },
    });
    setRetryingOutboxId(null);
    await loadBookingExtras();
    if (!error && data?.ok) {
      showToast('Email notification sent via Resend!', 'success');
    } else {
      showToast(data?.error || 'Retry failed — use WhatsApp fallback link.', 'error');
    }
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
          Source: {liveRec.source || 'website'} · v{liveRec.version || 1} {liveRec.archived ? '· ARCHIVED' : ''}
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
            <span className="px-3 py-1 rounded-full bg-surface-container border border-outline font-label text-label-sm text-on-surface">
              {liveRec.paymentStatus || 'Unpaid'}
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
            {liveRec.service} · Submitted {liveRec.submittedAt || 'Recently'}
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            {opStatus !== 'Confirmed' && opStatus !== 'Completed' && (
              <button
                type="button"
                disabled={confirmingAtomic}
                onClick={() => executeStatusChange('Confirmed', '')}
                className="min-h-[44px] px-4 rounded bg-success text-on-success font-label text-label-md hover:opacity-90 inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">verified</span>
                <span>{confirmingAtomic ? 'Checking...' : 'Confirm Booking'}</span>
              </button>
            )}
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
                disabled={savingStatus || confirmingAtomic}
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
            className="min-h-[44px] px-4 inline-flex items-center justify-center rounded border border-warning bg-surface text-on-warning-container font-label text-label-sm shrink-0"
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
                  onClick={handleWhatsAppClick}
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
                className="min-h-[44px] px-3.5 rounded border border-outline-strong font-label text-label-sm text-primary hover:bg-surface-container"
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

          {/* Phase 3: Per-Saree Tracking Panel */}
          {!isDraping && (
            <SareeItemsPanel
              bookingRef={liveRec.ref}
              defaultExpress={String(liveRec.extra || '').toLowerCase().includes('express')}
            />
          )}

          {/* Phase 4: Multi-Session Bridal Events & Conflict Engine */}
          {isDraping && (
            <BridalSessionsPanel
              bookingId={liveRec.id}
              bookingRef={liveRec.ref}
              defaultDate={liveRec.date}
              defaultVenue={liveRec.venueAddress || [liveRec.venueName, liveRec.venueArea].filter(Boolean).join(', ')}
            />
          )}

          {/* Phase 5: Versioned Quotes & Append-Only Payment Ledger */}
          <QuoteLedgerPanel booking={liveRec} onFinancialSync={fetchAdminBookings} />

          {/* Phase 6: Outbox Communication Log for this booking */}
          <section aria-label="Booking Notification Outbox" className="bg-surface border border-outline rounded-lg p-5 sm:p-6 flex flex-col gap-3">
            <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-2.5">
              Communication &amp; Outbox Log ({outboxLogs.length})
            </h2>
            {outboxLogs.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-muted">
                No email outbox events or WhatsApp link opens recorded yet for {liveRec.ref}.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {outboxLogs.map((log) => (
                  <div key={log.id} className="rounded border border-outline bg-surface-container-low p-3 flex flex-wrap items-center justify-between gap-2 text-body-sm">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-label text-label-sm text-on-surface">{log.event_type}</span>
                        <span className={`px-2 py-0.5 rounded-full font-label text-[10px] uppercase ${OUTBOX_BADGE[log.status] || OUTBOX_BADGE.pending}`}>
                          {log.status === 'whatsapp_link_opened' ? 'WhatsApp Link Opened' : `Email ${log.status}`}
                        </span>
                        <span className="font-mono text-[11px] text-on-surface-muted">
                          Attempt {log.attempt_count || 1}/{log.max_attempts || 3}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-on-surface-muted mt-0.5">
                        {log.recipient_email || '—'} · {new Date(log.created_at).toLocaleString()}
                      </p>
                      {log.error_message && <p className="text-[11px] text-error mt-0.5">{log.error_message}</p>}
                    </div>
                    {(log.status === 'failed' || log.status === 'queued') && log.channel === 'email' && (
                      <button
                        type="button"
                        disabled={retryingOutboxId === log.id}
                        onClick={() => handleRetryOutbox(log.id)}
                        className="min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface font-label text-label-sm text-primary"
                      >
                        {retryingOutboxId === log.id ? 'Retrying...' : 'Retry Email'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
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

      {/* Atomic Confirmation Conflict Override Modal */}
      <ModalDialog open={Boolean(confirmConflictModal)} onClose={() => setConfirmConflictModal(null)} titleId="confirm-conflict-title" maxWidthClass="max-w-lg">
        <h2 id="confirm-conflict-title" className="font-headline text-headline-md text-error">
          Schedule / Travel Conflict Detected
        </h2>
        <p className="font-body text-body-sm text-on-surface-muted">
          {confirmConflictModal?.error}
        </p>
        <div className="rounded bg-error-container/50 border border-error/40 p-3 text-[12px] flex flex-col gap-1 max-h-40 overflow-y-auto">
          {(confirmConflictModal?.conflicts || []).map((c, i) => (
            <div key={i}>
              <strong>{c.session_label}:</strong>{' '}
              {c.report?.is_blocked ? (c.report.block_reasons || []).join('; ') : ''}
              {c.report?.capacity_exceeded ? ` Capacity ${c.report.capacity_used}/${c.report.capacity_max}.` : ''}
              {(c.report?.artist_conflicts || []).map((ac) => ` Artist overlap with ${ac.booking_ref} (${ac.start_time}-${ac.end_time}).`)}
            </div>
          ))}
        </div>
        <form onSubmit={handleOverrideConfirm} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Owner Override Reason (Required to Force Confirm) *</span>
            <input
              type="text"
              required
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="e.g., Backup junior drapist accompanying Mrs. Poonguzhali"
              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setConfirmConflictModal(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">
              Cancel
            </button>
            <button type="submit" disabled={confirmingAtomic} className="min-h-[44px] px-5 rounded bg-error text-on-error font-label text-label-md">
              Override &amp; Confirm
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Transition Reason Modal (Cancel / Reject / Reopen) */}
      <ModalDialog open={Boolean(reasonModalStatus)} onClose={() => setReasonModalStatus('')} titleId="transition-reason-title" maxWidthClass="max-w-md">
        <h2 id="transition-reason-title" className="font-headline text-headline-md text-on-surface">
          Audit Reason Required ({reasonModalStatus})
        </h2>
        <form onSubmit={handleConfirmTransitionReason} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Reason for marking {liveRec.ref} as {reasonModalStatus} *</span>
            <textarea
              rows={3}
              required
              value={transitionReason}
              onChange={(e) => setTransitionReason(e.target.value)}
              placeholder="Enter clear business reason for the immutable audit log..."
              className="p-3 rounded border border-outline-strong bg-surface"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReasonModalStatus('')} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">
              Cancel
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md">
              Confirm Transition
            </button>
          </div>
        </form>
      </ModalDialog>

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
