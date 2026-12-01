import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';

export default function BookingDetails() {
  const [searchParams] = useSearchParams();
  const { getBookingByRef, updateBookingStatus, updatePaymentStatus, archiveBooking, demoOverrides } = useBooking();
  const { showToast } = useToast();
  const refParam = searchParams.get('ref');
  const liveRec = getBookingByRef(refParam);
  const isKnownDemoRef = !refParam || refParam === 'LSD-2026-0109' || refParam === 'LSD-2026-0108';
  const notFound = Boolean(refParam && !liveRec && !isKnownDemoRef);

  const [sampleType, setSampleType] = useState(refParam === 'LSD-2026-0108' ? 'pre-pleating' : 'draping');
  const displayRef = liveRec ? liveRec.ref : sampleType === 'draping' ? 'LSD-2026-0109' : 'LSD-2026-0108';
  const activeOverride = !liveRec ? demoOverrides?.[displayRef] : null;

  const [opStatus, setOpStatus] = useState(liveRec?.status || activeOverride?.status || 'New');
  const [payStatus, setPayStatus] = useState(liveRec?.paymentStatus || activeOverride?.paymentStatus || 'Unpaid');
  const [paySelect, setPaySelect] = useState(liveRec?.paymentStatus || activeOverride?.paymentStatus || 'Unpaid');
  const [payQuoted, setPayQuoted] = useState('');
  const [payAdvance, setPayAdvance] = useState('');
  const [payFeedback, setPayFeedback] = useState(null);
  const [archiveModal, setArchiveModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [editReason, setEditReason] = useState('Customer requested earlier draping time via WhatsApp');
  const [editReasonErr, setEditReasonErr] = useState(false);
  const [timeline, setTimeline] = useState([
    {
      title: 'Request Submitted',
      desc: 'Status set to New · Email sent via Resend',
      time: '2026-11-26 10:15 AM',
      primary: false,
    },
  ]);

  useEffect(() => {
    if (liveRec) {
      setOpStatus(liveRec.status || 'New');
      setPayStatus(liveRec.paymentStatus || 'Unpaid');
      setPaySelect(liveRec.paymentStatus || 'Unpaid');
    } else if (activeOverride) {
      setOpStatus(activeOverride.status || 'New');
      setPayStatus(activeOverride.paymentStatus || 'Unpaid');
      setPaySelect(activeOverride.paymentStatus || 'Unpaid');
    }
  }, [liveRec, activeOverride]);

  useEffect(() => {
    if (!archiveModal && !editModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setArchiveModal(false);
        setEditModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [archiveModal, editModal]);

  const addTimeline = (title, desc) => {
    setTimeline((prev) => [{ title, desc, time: 'Just now (Admin)', primary: true }, ...prev]);
  };

  const handleStatusChange = (val) => {
    setOpStatus(val);
    updateBookingStatus(displayRef, val);
    addTimeline('Status Updated', `Operational status changed to ${val}`);
    showToast(`Operational status updated to ${val}`);
  };

  const handleSavePayment = () => {
    if ((payQuoted && Number(payQuoted) < 0) || (payAdvance && Number(payAdvance) < 0)) {
      setPayFeedback({ kind: 'error', msg: 'Amounts cannot be negative.' });
      showToast('Amounts cannot be negative', 'error');
      return;
    }
    setPayStatus(paySelect);
    updatePaymentStatus(displayRef, paySelect, payQuoted, payAdvance);
    setPayFeedback({
      kind: 'success',
      msg: `Payment status updated to ${paySelect}${payQuoted ? ` (Quoted: INR ${payQuoted})` : ''}. Operational booking status remains unchanged.`,
    });
    addTimeline(
      'Payment Status Updated',
      `Payment set to ${paySelect}${payQuoted ? ` · Quoted INR ${payQuoted}` : ''}${payAdvance ? ` · Advance INR ${payAdvance}` : ''}`
    );
    showToast(`Payment status saved (${paySelect})`);
  };

  const handleConfirmArchive = () => {
    setArchiveModal(false);
    archiveBooking(displayRef, true);
    addTimeline('Record Archived', 'Moved to Archived Records (operational status unchanged)');
    showToast(`${displayRef} moved to Archived Records`);
  };

  const handleSaveEdit = () => {
    if (!editReason.trim()) {
      setEditReasonErr(true);
      return;
    }
    setEditReasonErr(false);
    setEditModal(false);
    addTimeline('Details Modified by Admin', editReason.trim());
    showToast('Modification logged to timeline');
  };

  const displaySub = liveRec
    ? `${liveRec.service} · Submitted ${liveRec.submittedAt || 'Recently'}`
    : 'Bridal & Event Draping · Submitted 2026-11-26 10:15 AM';
  const displayName = liveRec ? liveRec.name : 'Ananya Krishnan (DEMO DATA)';

  if (notFound) {
    return (
      <AdminLayout title="Booking Not Found">
        <div className="max-w-lg mx-auto my-8 bg-surface border border-outline rounded-lg p-8 text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-error text-display-md" aria-hidden="true">search_off</span>
          <h1 className="font-headline text-headline-lg text-on-surface">Booking Reference Not Found</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            No booking matching <span className="font-mono text-primary">{refParam}</span> was found in active records.
          </p>
          <Link
            to="/admin/bookings"
            className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg"
          >
            Back to Bookings
          </Link>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title={displayRef}>
      <div className="flex items-center justify-between">
        <Link to="/admin/bookings" className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span>Back to Bookings</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSampleType('draping')}
            className="min-h-[40px] px-3 rounded bg-primary text-on-primary font-label text-label-sm"
          >
            Bridal Sample
          </button>
          <button
            type="button"
            onClick={() => setSampleType('prepleating')}
            className="min-h-[40px] px-3 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-sm"
          >
            Pre-Pleating Sample
          </button>
        </div>
      </div>

      <section className="bg-surface border border-outline rounded-lg p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-headline-md text-primary font-semibold">{displayRef}</h1>
            <span className="px-3 py-1 rounded-full bg-gold-container text-on-gold-container border border-antique-gold font-label text-label-sm">
              {opStatus}
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-muted">
            {!liveRec && <span className="font-label uppercase text-antique-gold-text mr-1.5">DEMO DATA</span>}
            {displaySub}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            <span className="font-label text-label-sm text-on-surface-muted">Operational Status:</span>
            <select
              value={opStatus}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              {['New', 'Contacted', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'Rejected'].map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setArchiveModal(true)}
            className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface-container text-on-surface font-label text-label-md hover:border-error hover:text-error inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">inventory_2</span>
            <span>Archive Record</span>
          </button>
        </div>
      </section>

      <div className="bg-warning-container border border-warning rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">warning</span>
          <div>
            <p className="font-title text-title-md text-on-warning-container">Potential Scheduling Overlap on 18 Dec 2026</p>
            <p className="font-body text-body-sm text-on-warning-container">
              Requested 06:00 AM (Jayanagar) is near Confirmed booking LSD-2026-0106 at 07:30 AM (Indiranagar).
            </p>
          </div>
        </div>
        <Link
          to="/admin/calendar-conflicts"
          className="min-h-[44px] px-4 inline-flex items-center justify-center rounded border border-warning bg-surface text-on-warning-container font-label text-label-md shrink-0"
        >
          Review Conflict
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 flex flex-col gap-6">
          <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
              <h2 className="font-headline text-headline-md text-on-surface">Customer Information</h2>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://wa.me/91${(liveRec?.phone || '9845012345').replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${displayName}, regarding your Lakshy Saree Draping request ${displayRef}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded bg-success text-on-success font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
                  <span>WhatsApp (wa.me)</span>
                </a>
                <a
                  href={`tel:+91${(liveRec?.phone || '9845012345').replace(/\D/g, '')}`}
                  className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">call</span>
                  <span>Call Customer</span>
                </a>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Name</span>
                <p className="font-body text-body-md text-on-surface font-medium">{displayName}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Mobile (Admin Only)</span>
                <p className="font-mono text-mono-md text-on-surface">{liveRec ? `${liveRec.cc || '+91'} ${liveRec.phone}` : '+91 98450 12345'}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Email</span>
                <p className="font-body text-body-md text-on-surface">{liveRec?.email || 'ananya.k@example.in'}</p>
              </div>
            </div>
          </section>

          {sampleType === 'draping' ? (
            <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-outline pb-3">
                <h2 className="font-headline text-headline-md text-on-surface">Bridal &amp; Event Details</h2>
                <button
                  type="button"
                  onClick={() => setEditModal(true)}
                  className="min-h-[40px] px-3 rounded border border-outline-strong font-label text-label-sm text-primary hover:bg-surface-container"
                >
                  Edit Details
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Event Type</span>
                  <p className="font-body text-body-md text-on-surface">{liveRec?.extra || 'Wedding (2 people)'}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Event Date &amp; Preferred Time</span>
                  <p className="font-mono text-mono-md text-on-surface">
                    {liveRec ? `${liveRec.date} ${liveRec.time ? `· ${liveRec.time}` : ''}` : '2026-12-18 · 06:00 AM (Muhurtham: 08:15 AM)'}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Venue Address</span>
                  <p className="font-body text-body-md text-on-surface">
                    Sri Lakshmi Narasimha Kalyana Mantapa, 14th Main Road, Jayanagar 4th Block, Bengaluru (Near Cool Joint · Bridal Room 204)
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-outline pb-3">
                <h2 className="font-headline text-headline-md text-on-surface">Pre-Pleating Details</h2>
                <button
                  type="button"
                  onClick={() => setEditModal(true)}
                  className="min-h-[40px] px-3 rounded border border-outline-strong font-label text-label-sm text-primary"
                >
                  Edit Details
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Saree Quantity</span>
                  <p className="font-mono text-mono-md text-on-surface">3 Sarees</p>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Handover Method</span>
                  <p className="font-body text-body-md text-on-surface">Customer drop-off and collection</p>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Customer Drop-off Date</span>
                  <p className="font-mono text-mono-md text-on-surface">2026-12-10</p>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Required Ready Date</span>
                  <p className="font-mono text-mono-md text-on-surface">2026-12-13</p>
                </div>
                <div className="sm:col-span-2">
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Fabric &amp; Handling</span>
                  <p className="font-body text-body-md text-on-surface">2 Kanjeevaram silk sarees, 1 Organza saree — Box folding preferred for travel</p>
                </div>
              </div>
            </section>
          )}

          <section aria-label="Payment Status Management" className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">Payment Status &amp; Advance (Independent)</h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Managed separately from operational booking status. Offline UPI/cash handling only.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-muted border border-outline font-label text-label-sm">
                {payStatus}
              </span>
            </div>

            {payFeedback && (
              <div
                role="alert"
                className={`rounded p-3 text-body-sm border ${
                  payFeedback.kind === 'error'
                    ? 'bg-error-container border-error text-on-error-container'
                    : 'bg-success-container border-success text-on-success-container'
                }`}
              >
                {payFeedback.msg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Payment Status</span>
                <select
                  value={paySelect}
                  onChange={(e) => setPaySelect(e.target.value)}
                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  {['Unpaid', 'Awaiting Advance', 'Partially Paid', 'Fully Paid'].map((p) => (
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
                  placeholder="Admin-set quote"
                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-mono-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">Advance Amount (INR)</span>
                <input
                  type="number"
                  min="0"
                  value={payAdvance}
                  onChange={(e) => setPayAdvance(e.target.value)}
                  placeholder="Optional per booking"
                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-mono-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="font-body text-body-sm text-on-surface-muted">
                Standard advance % and payment deadline: Not decided (owner sets per booking).
              </span>
              <button
                type="button"
                onClick={handleSavePayment}
                className="min-h-[44px] px-5 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary"
              >
                Save Payment Status
              </button>
            </div>
          </section>
        </div>

        <aside className="xl:col-span-4 bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4 h-fit">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">Booking Timeline</h2>
          <ol className="flex flex-col gap-4 text-body-sm">
            {timeline.map((item, i) => (
              <li
                key={i}
                className={`flex flex-col gap-0.5 border-l-2 pl-3 ${item.primary ? 'border-primary' : 'border-antique-gold'}`}
              >
                <span className="font-title text-on-surface">{item.title}</span>
                <span className="font-body text-on-surface-muted">{item.desc}</span>
                <span className="font-mono text-on-surface-muted">{item.time}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>

      {archiveModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-surface border border-outline rounded-lg max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface">Archive This Record?</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Archiving removes this record from active booking lists without changing its operational status ({opStatus}). You can still view it under Archived Records.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button type="button" onClick={() => setArchiveModal(false)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md text-on-surface">
                Cancel
              </button>
              <button type="button" onClick={handleConfirmArchive} className="min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-md">
                Confirm Archive
              </button>
            </div>
          </div>
        </div>
      )}

      {editModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-surface border border-outline rounded-lg max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface">Admin-Mediated Modification</h2>
            <p className="font-body text-body-sm text-on-surface-muted">All owner-applied edits are logged to the booking timeline.</p>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Reason for Modification *</span>
              <input
                type="text"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-body text-body-md"
              />
              {editReasonErr && (
                <span className="font-body text-body-sm text-error">Please enter a reason for this modification before saving.</span>
              )}
            </label>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditModal(false)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">
                Cancel
              </button>
              <button type="button" onClick={handleSaveEdit} className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md">
                Save &amp; Log Change
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
