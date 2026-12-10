import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import ZariConfetti from '../../components/motion/ZariConfetti';
import BookingCsatWidget from '../../components/booking/BookingCsatWidget';
import { trackEvent } from '../../lib/analytics';
import { formatDisplayDateIST, formatDisplayTime } from '../../lib/validation';

export default function BookingSuccess() {
  const [searchParams] = useSearchParams();
  const { getBookingByRef, lastBooking, buildWhatsAppUrl } = useBooking();
  const { settings } = useSiteConfig();
  const { showToast } = useToast();

  const refParam = searchParams.get('ref');
  const serviceParam = searchParams.get('service');
  const matchingLast =
    lastBooking && (!refParam || String(lastBooking.ref || '').toUpperCase() === String(refParam).toUpperCase())
      ? lastBooking
      : null;
  const liveRec = getBookingByRef(refParam) || matchingLast;

  const hasLiveRec = Boolean(
    liveRec && (!refParam || String(liveRec.ref || '').toUpperCase() === String(refParam).toUpperCase())
  );
  const displayRef = hasLiveRec ? liveRec.ref : (refParam ? refParam.toUpperCase() : '');
  const displayService = hasLiveRec
    ? liveRec.service
    : serviceParam === 'draping'
      ? 'Bridal & Event Draping'
      : 'Saree Pre-Pleating';
  const displayDate = hasLiveRec && liveRec.date
    ? `${formatDisplayDateIST(liveRec.date)}${liveRec.time ? ` · ${formatDisplayTime(liveRec.time)}` : ''}`
    : '';
  const displayName = hasLiveRec ? liveRec.name : '';
  const displayExtra = hasLiveRec ? (liveRec.extra || liveRec.qtyLabel || '') : '';

  const studioPhoneRaw = String(settings?.studio_phone || '+91 89460 92718');
  const studioPhoneDigits = studioPhoneRaw.replace(/\D/g, '').replace(/^91/, '') || '8946092718';
  const studioWa = String(settings?.studio_whatsapp || `91${studioPhoneDigits}`).replace(/\D/g, '');

  const waUrl = hasLiveRec
    ? buildWhatsAppUrl(liveRec)
    : `https://wa.me/${studioWa}?text=${encodeURIComponent(
        `Hello Lakshy Saree Draping, I am following up on my booking request${displayRef ? ` (${displayRef})` : ''}.`
      )}`;

  const handleCopyRef = async () => {
    if (!displayRef) return;
    try {
      await navigator.clipboard.writeText(displayRef);
      showToast(`Booking ID ${displayRef} copied to clipboard`);
    } catch {
      showToast(`Reference: ${displayRef}`, 'info');
    }
  };

  const handleDownloadIcs = () => {
    const rawDate = (hasLiveRec ? liveRec.date : '').replace(/[^0-9]/g, '').slice(0, 8);
    if (!rawDate || !displayRef) {
      showToast('Open your booking via Track Booking to export your calendar reminder.', 'info');
      return;
    }
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Lakshy Saree Draping//Booking//EN',
      'BEGIN:VEVENT',
      `UID:${displayRef}@lakshydraping.com`,
      `DTSTART;VALUE=DATE:${rawDate}`,
      `SUMMARY:Lakshy Saree Draping - ${displayService} (${displayRef})`,
      `DESCRIPTION:Booking Reference: ${displayRef}\\nCustomer: ${displayName}\\nDetails: ${displayExtra}\\nConcierge: ${studioPhoneRaw}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${displayRef}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Calendar reminder ${displayRef}.ics downloaded`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <header className="bg-surface border-b border-outline print:hidden">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="min-h-[44px] inline-flex items-center gap-2.5 font-display text-headline-md text-primary">
            <img
              src="/assets/logo/lakshy-logo-transparent.webp"
              alt=""
              aria-hidden="true"
              width={36}
              height={36}
              className="h-9 w-auto object-contain shrink-0"
            />
            <span>Lakshy Saree Draping</span>
          </Link>
          <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold-text">
            Request Received
          </span>
        </div>
      </header>

      <main id="main-content" className="flex-1 py-10 md:py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-xl w-full bg-surface border border-antique-gold/50 rounded-lg p-6 sm:p-10 flex flex-col gap-6">
          <div className="flex flex-col items-center text-center gap-3">
            <div className="inline-flex items-center justify-center gap-2.5">
              <img
                src="/assets/logo/lakshy-logo-transparent.webp"
                alt="Lakshy Saree Draping"
                width={48}
                height={48}
                className="h-12 w-auto object-contain"
              />
              <span className="font-display text-headline-md text-primary">Lakshy Saree Draping</span>
            </div>
            <ZariConfetti active />
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
              Your Booking Request Has Been Received
            </h1>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              Thank you for choosing Lakshy Saree Draping. Your request has been logged and is waiting for studio availability review before final slot confirmation.
            </p>
          </div>

          <div className="bg-surface-container-low border border-outline rounded-lg p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-3">
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Booking Reference</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-title-md text-primary font-semibold tabular-nums">
                    {displayRef || 'Submitted'}
                  </span>
                  {displayRef && (
                    <button
                      type="button"
                      onClick={handleCopyRef}
                      aria-label="Copy booking reference"
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-silk-warm"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">content_copy</span>
                      <span>Copy</span>
                    </button>
                  )}
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-container text-on-gold-container border border-antique-gold font-label text-label-sm">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">schedule</span>
                <span>Request Received / Awaiting Review</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Service</span>
                <p className="font-body text-body-md text-on-surface font-medium">{displayService}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Requested Date</span>
                <p className="font-mono text-mono-md text-on-surface tabular-nums">{displayDate || 'Recorded in Studio'}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Customer Name</span>
                <p className="font-body text-body-md text-on-surface">{displayName || 'Verified via Track Booking'}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Details</span>
                <p className="font-body text-body-sm text-on-surface-muted">{displayExtra || 'Saved on your booking reference'}</p>
              </div>
            </div>
          </div>

          <section aria-label="What happens next" className="bg-silk-warm/45 border border-outline rounded-lg p-4 flex flex-col gap-2.5">
            <h2 className="font-label text-label-md uppercase tracking-wider text-primary">What Happens Next</h2>
            <ol className="flex flex-col gap-1.5 text-body-sm text-on-surface-muted list-decimal pl-5">
              <li>Mrs. Poonguzhali reviews studio and Muhurtham artist availability for your requested date.</li>
              <li>You receive a direct WhatsApp or phone confirmation with exact quote and handover or arrival timings.</li>
              <li>No payment is collected now; see our <Link to="/legal/cancellation-policy" className="text-primary underline">Cancellation Policy</Link> anytime.</li>
            </ol>
          </section>

          <p className="font-body text-body-sm text-on-surface-muted text-center">
            Note: Opening WhatsApp opens a pre-filled message draft with {studioPhoneDigits}. Availability is confirmed only after the owner responds.
          </p>

          <div className="flex flex-col gap-3 print:hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-md hover:bg-gold-container/40"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">receipt_long</span>
                <span>Print / Save Receipt</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">edit_calendar</span>
                <span>Add to Calendar (.ics)</span>
              </button>
            </div>
            <Link
              to={`/track-booking?ref=${encodeURIComponent(displayRef)}`}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">track_changes</span>
              <span>Track Live Booking Status</span>
            </Link>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_cta_click', { source_page: 'booking_success' })}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-success text-on-success font-label text-label-lg hover:opacity-90"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
              <span>Share Booking Details on WhatsApp</span>
            </a>

            {displayRef && (
              <Link
                to={`/share/${encodeURIComponent(displayRef)}`}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-lg hover:bg-gold-container/50"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">qr_code_2</span>
                <span>View &amp; Share Bridal Pass</span>
              </Link>
            )}

            <a
              href={`tel:+91${studioPhoneDigits}`}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">call</span>
              <span>Call the Business ({studioPhoneDigits})</span>
            </a>

            {displayRef && <BookingCsatWidget bookingRef={displayRef} source="booking_success" />}

            <Link
              to="/"
              className="min-h-[44px] w-full inline-flex items-center justify-center px-6 py-2.5 rounded text-primary font-label text-label-lg hover:bg-primary-container"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
