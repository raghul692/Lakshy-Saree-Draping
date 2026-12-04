import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import ZariConfetti from '../../components/motion/ZariConfetti';
import BookingCsatWidget from '../../components/booking/BookingCsatWidget';
import { trackEvent } from '../../lib/analytics';

export default function BookingSuccess() {
  const [searchParams] = useSearchParams();
  const { getBookingByRef, lastBooking, buildWhatsAppUrl } = useBooking();
  const { showToast } = useToast();

  const refParam = searchParams.get('ref');
  const serviceParam = searchParams.get('service');
  const liveRec = getBookingByRef(refParam) || (lastBooking && !refParam ? lastBooking : null);

  let displayRef = 'LSD-YYYY-XXXX';
  let displayService = 'Saree Pre-Pleating';
  let displayDate = '2026-12-13 (Example)';
  let displayName = 'Meera Sundaram (Example)';
  let displayExtra = '3 Sarees · Customer drop-off';

  if (liveRec && (!refParam || liveRec.ref === refParam)) {
    displayRef = liveRec.ref;
    displayService = liveRec.service;
    displayDate = liveRec.date + (liveRec.time ? ` · ${liveRec.time}` : '');
    displayName = liveRec.name;
    displayExtra = liveRec.extra || liveRec.qtyLabel || '';
  } else if (serviceParam === 'draping') {
    displayRef = 'LSD-2026-0109';
    displayService = 'Bridal & Event Draping';
    displayDate = '2026-12-18 · 06:00 AM';
    displayName = 'Ananya Krishnan (Sample)';
    displayExtra = 'Wedding · Chengalpattu';
  }

  const waUrl = liveRec
    ? buildWhatsAppUrl(liveRec)
    : 'https://wa.me/918946092718?text=Hello%20Lakshy%20Saree%20Draping%2C%20here%20is%20my%20booking%20request%20summary%3A%0ARef%3A%20LSD-2026-0108%0AService%3A%20Saree%20Pre-Pleating%0ARequested%20Date%3A%202026-12-13%0AQuantity%3A%203%20Sarees';

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(displayRef);
      showToast(`Booking ID ${displayRef} copied to clipboard`);
    } catch {
      showToast(`Reference: ${displayRef}`, 'info');
    }
  };

  const handleDownloadIcs = () => {
    const rawDate = (liveRec?.date || '2026-12-13').replace(/[^0-9]/g, '').slice(0, 8) || '20261213';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Lakshy Saree Draping//Booking//EN',
      'BEGIN:VEVENT',
      `UID:${displayRef}@lakshydraping.com`,
      `DTSTART;VALUE=DATE:${rawDate}`,
      `SUMMARY:Lakshy Saree Draping — ${displayService} (${displayRef})`,
      `DESCRIPTION:Booking Reference: ${displayRef}\\nCustomer: ${displayName}\\nDetails: ${displayExtra}\\nConcierge: +91 8946092718`,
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
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      <header className="bg-surface border-b border-outline print:hidden">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="font-display text-headline-md text-primary">Lakshy Saree Draping</Link>
          <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold-text">Booking Confirmed</span>
        </div>
      </header>

      <main className="flex-1 py-10 md:py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-xl w-full bg-surface border border-antique-gold/50 rounded-lg p-6 sm:p-10 flex flex-col gap-6">
          <div className="flex flex-col items-center text-center gap-3">
            <div className="inline-flex items-center justify-center rounded-md bg-[#310A1F] px-3 py-2 border border-antique-gold/45">
              <img
                src="/assets/logo/lakshy-logo-full.png"
                alt="Lakshy Saree Draping"
                className="h-16 w-auto object-contain"
              />
            </div>
            <ZariConfetti active />
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
              Your Booking Request Has Been Received!
            </h1>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              Thank you for choosing Lakshy Saree Draping. Your request has been submitted successfully and is waiting for availability review.
            </p>
          </div>

          <div className="bg-surface-container-low border border-outline rounded-lg p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-3">
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Booking Reference</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-title-md text-primary font-semibold tabular-nums">{displayRef}</span>
                  <button
                    type="button"
                    onClick={handleCopyRef}
                    aria-label="Copy booking reference"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-silk-warm"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">content_copy</span>
                    <span>Copy</span>
                  </button>
                </div>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-gold-container text-on-gold-container border border-antique-gold font-label text-label-sm">
                Request Received / Awaiting Review
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Service</span>
                <p className="font-body text-body-md text-on-surface font-medium">{displayService}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Requested Date</span>
                <p className="font-mono text-mono-md text-on-surface">{displayDate}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Customer Name</span>
                <p className="font-body text-body-md text-on-surface">{displayName}</p>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Details</span>
                <p className="font-body text-body-sm text-on-surface-muted">{displayExtra}</p>
              </div>
            </div>
          </div>

          <p className="font-body text-body-sm text-on-surface-muted text-center">
            Note: Opening WhatsApp opens a pre-filled message draft with 8946092718. Availability is confirmed only after the owner responds.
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

            <Link
              to={`/share/${encodeURIComponent(displayRef)}`}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-lg hover:bg-gold-container/50"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">qr_code_2</span>
              <span>View &amp; Share Bridal Pass</span>
            </Link>

            <a
              href="tel:+918946092718"
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">call</span>
              <span>Call the Business (8946092718)</span>
            </a>

            <BookingCsatWidget bookingRef={displayRef} source="booking_success" />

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
