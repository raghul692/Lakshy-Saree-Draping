import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import BookingCsatWidget from '../../components/booking/BookingCsatWidget';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { formatDisplayDateIST, formatDisplayTime, parseInrAmount } from '../../lib/validation';
import usePageMeta from '../../hooks/usePageMeta';

const STAGES = [
  { key: 'New', label: 'Request Received', icon: 'mark_email_read', desc: 'Submitted and queued for Mrs. Poonguzhali’s schedule check.' },
  { key: 'Confirmed', label: 'Slot Confirmed', icon: 'event_available', desc: 'Your date and turnaround window are confirmed.' },
  { key: 'Pre-Pleating', label: 'Pre-Pleating / Prep', icon: 'iron', desc: 'Precision steaming, pleating, and pin-safe folding underway.' },
  { key: 'Ready for Pickup', label: 'Ready / Completed', icon: 'verified', desc: 'Ready for pickup, handover, or event-day draping.' },
];

function getStageIndex(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('complet') || s.includes('ready')) return 3;
  if (s.includes('progress') || s.includes('pleat')) return 2;
  if (s.includes('confirm')) return 1;
  return 0;
}

export default function TrackBooking() {
  usePageMeta({
    title: 'Track Your Booking | Lakshy Saree Draping',
    description: 'Check live status of your saree pre-pleating or bridal draping booking using your reference ID and mobile number.',
  });

  const [searchParams] = useSearchParams();
  const { bookings } = useBooking();
  const { settings } = useSiteConfig();
  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';
  const [refInput, setRefInput] = useState(searchParams.get('ref') || '');
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    const cleanRef = refInput.trim().toUpperCase();
    const cleanDigits = phoneInput.replace(/\D/g, '').slice(-10);
    if (!cleanRef || cleanDigits.length < 8) {
      setError('Please enter your Booking Reference (e.g., LSD-2026-0042) and registered mobile number (8 to 15 digits).');
      setResult(null);
      return;
    }

    setError('');
    setLoading(true);

    try {
      const supabase = isSupabaseConfigured ? await getSupabase() : null;
      if (isSupabaseConfigured && supabase) {
        const { data, error: rpcErr } = await supabase.rpc('track_booking_status', {
          p_ref: cleanRef,
          p_phone: cleanDigits,
        });
        if (rpcErr) {
          setResult(null);
          setError('Unable to check booking status right now. Please try again or contact us on WhatsApp.');
          setLoading(false);
          return;
        }
        if (Array.isArray(data) && data.length > 0) {
          setResult(data[0]);
          setLoading(false);
          return;
        }
      }

      // Fallback to local context records if offline or testing locally
      const localMatch = bookings.find(
        (b) =>
          String(b.ref || '').toUpperCase() === cleanRef &&
          String(b.phone || '').replace(/\D/g, '').slice(-10) === cleanDigits
      );
      if (localMatch) {
        setResult({
          ref: localMatch.ref,
          service: localMatch.service,
          service_mode: localMatch.serviceMode || 'pre-pleating',
          requested_date: localMatch.date,
          time_slot: localMatch.time,
          qty_label: localMatch.qtyLabel,
          status: localMatch.status,
          payment_status: localMatch.paymentStatus,
          quoted_amount: localMatch.quotedAmount,
          submitted_at: localMatch.submittedAt,
        });
      } else {
        setResult(null);
        setError('No matching booking found. Please double-check your Booking Reference and mobile number.');
      }
    } catch {
      setError('Unable to check booking status right now. Please try again or contact us on WhatsApp.');
    } finally {
      setLoading(false);
    }
  };

  const activeIdx = result ? getStageIndex(result.status) : 0;
  const statusLower = String(result?.status || '').toLowerCase();
  const isTerminalNotice =
    statusLower.includes('cancel') ||
    statusLower.includes('reject') ||
    statusLower.includes('reschedule') ||
    Boolean(result?.archived);
  const quotedInr = parseInrAmount(result?.quoted_amount);

  return (
    <PublicLayout showMobileCta>
      <section className="py-12 md:py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto flex flex-col gap-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Track Booking' }]} />
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-3">
          <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text">
            Live Concierge Tracker
          </p>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
            Track Your Booking
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Enter your <span className="font-mono text-primary">LSD-2026-XXXX</span> booking reference and registered mobile number to view your live preparation status.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="bg-surface border border-outline rounded-lg p-6 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-end shadow-xs"
          noValidate
        >
          <label className="md:col-span-5 flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Booking Reference *</span>
            <input
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value.toUpperCase())}
              placeholder="e.g., LSD-2026-0042"
              className="w-full min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md uppercase focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
          <label className="md:col-span-4 flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Mobile Number *</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="e.g., 98765 43210"
              className="w-full min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">search</span>
              <span>{loading ? 'Checking...' : 'Check Status'}</span>
            </button>
          </div>
        </form>

        {loading && <SkeletonLoader variant="card" count={1} />}

        {error && (
          <div role="alert" className="bg-error-container border border-error rounded-lg p-4 flex items-start gap-3 text-on-error-container">
            <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">error</span>
            <p className="font-body text-body-sm">{error}</p>
          </div>
        )}

        {result && (
          <div className="bg-surface border border-antique-gold/50 rounded-lg p-6 md:p-8 flex flex-col gap-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-4">
              <div>
                <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-muted block">
                  Booking Reference
                </span>
                <p className="font-mono text-headline-md text-primary font-semibold tabular-nums">{result.ref}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-gold-container text-on-gold-container border border-antique-gold font-label text-label-sm">
                  Status: {result.status}
                </span>
                <span className="px-3 py-1 rounded-full bg-surface-container border border-outline font-label text-label-sm text-on-surface">
                  Payment: {result.payment_status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-surface-container-low border border-outline rounded p-4">
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Service</span>
                <p className="font-body text-body-md font-medium text-on-surface">{result.service}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Requested Date</span>
                <p className="font-mono text-mono-md text-on-surface tabular-nums">
                  {formatDisplayDateIST(result.requested_date)}
                  {result.time_slot ? ` · ${formatDisplayTime(result.time_slot)}` : ''}
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">
                  {quotedInr > 0 ? 'Quoted & Balance' : 'Submitted'}
                </span>
                <p className="font-mono text-mono-md text-on-surface tabular-nums">
                  {quotedInr > 0
                    ? `₹${quotedInr.toLocaleString('en-IN')}${typeof result.balance_due === 'number' ? ` · Bal ₹${result.balance_due.toLocaleString('en-IN')}` : ''}`
                    : formatDisplayDateIST(result.submitted_at, result.submitted_at || 'Recorded')}
                </p>
              </div>
            </div>

            {Array.isArray(result.saree_items) && result.saree_items.length > 0 && (
              <div className="bg-silk-warm/45 border border-antique-gold/40 rounded-lg p-4 flex flex-col gap-2.5">
                <span className="font-label text-label-sm uppercase tracking-wider text-antique-gold-text">
                  Individual Saree Progress ({result.saree_items.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {result.saree_items.map((item) => (
                    <span
                      key={item.item_serial}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-outline font-mono text-[12px] text-on-surface"
                    >
                      <strong className="text-primary">{item.item_serial}</strong>
                      <span className="font-body text-on-surface-muted">({item.saree_type})</span>
                      <span className="px-2 py-0.5 rounded-full bg-gold-container/70 text-on-gold-container font-label text-[11px]">
                        {item.work_state}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {isTerminalNotice ? (
              <div
                role="status"
                className={`rounded-lg border p-5 flex items-start gap-3 ${
                  statusLower.includes('reschedule')
                    ? 'bg-warning-container border-warning text-on-warning-container'
                    : 'bg-error-container border-error text-on-error-container'
                }`}
              >
                <span className="material-symbols-outlined shrink-0 mt-0.5" aria-hidden="true">
                  {statusLower.includes('reschedule') ? 'edit_calendar' : 'event_busy'}
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-headline-sm">
                    {statusLower.includes('reschedule')
                      ? 'Reschedule Requested'
                      : result.archived
                      ? 'Archived Booking Record'
                      : `Booking ${result.status}`}
                  </h2>
                  <p className="font-body text-body-sm">
                    {statusLower.includes('reschedule')
                      ? 'Our team is checking alternate slots for your updated date. Message us on WhatsApp if you have a preferred Muhurtham window.'
                      : 'This request is no longer active on the live schedule. Need to book a new date or restore this enquiry? Reach Mrs. Poonguzhali on WhatsApp.'}
                  </p>
                </div>
              </div>
            ) : (
              <ol aria-label="Booking progress timeline" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {STAGES.map((stage, idx) => {
                const done = idx <= activeIdx;
                const current = idx === activeIdx;
                return (
                  <li
                    key={stage.key}
                    className={`rounded-lg border p-4 flex flex-col gap-2 ${
                      current
                        ? 'bg-silk-warm border-antique-gold shadow-xs'
                        : done
                          ? 'bg-surface border-primary/40'
                          : 'bg-surface-container-low border-outline opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center ${
                          done ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-muted'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          {stage.icon}
                        </span>
                      </span>
                      <span className="font-mono text-label-sm text-antique-gold-text">0{idx + 1}</span>
                    </div>
                    <h2 className="font-title text-title-md text-on-surface">{stage.label}</h2>
                    <p className="font-body text-body-sm text-on-surface-muted">{stage.desc}</p>
                  </li>
                );
              })}
            </ol>
            )}

            <div className="pt-2 border-t border-outline flex flex-wrap items-center justify-between gap-3">
              <p className="font-body text-body-sm text-on-surface-muted">
                Need to reschedule or update saree count?
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={`/share/${encodeURIComponent(result.ref)}`}
                  className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-md hover:bg-gold-container/50"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">qr_code_2</span>
                  <span>Share Bridal Pass</span>
                </Link>
                <a
                  href={`https://wa.me/${waNum}?text=${encodeURIComponent(`Hello Lakshy Saree Draping, I am checking on my booking ${result.ref}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded bg-success text-on-success font-label text-label-md hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
                  <span>WhatsApp Concierge</span>
                </a>
                <Link
                  to="/services"
                  className="min-h-[44px] px-4 py-2 inline-flex items-center rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container"
                >
                  Book Another Service
                </Link>
              </div>
            </div>
            <BookingCsatWidget bookingRef={result.ref} source="track_booking" />
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
