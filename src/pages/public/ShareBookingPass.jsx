import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { formatDisplayDateIST, formatDisplayTime, safeDecodeURIComponent } from '../../lib/validation';
import usePageMeta from '../../hooks/usePageMeta';

const PREP_CHECKLIST = [
  'Keep your exact ceremony footwear (heels/flats) ready for height calibration.',
  'Ensure blouse hooks and shoulder seams are stitched & comfortable.',
  'Keep a well-fitted cotton or shapewear petticoat ready.',
  'For Pre-Pleating handover, pack sarees flat in a clean bag with any custom notes.',
];

export default function ShareBookingPass() {
  const { ref } = useParams();
  const decodedRef = safeDecodeURIComponent(ref);
  const cleanRef = decodedRef === null ? '' : decodedRef.trim().toUpperCase();

  usePageMeta({
    title: `Bridal Pass ${cleanRef || ''} | Lakshy Saree Draping`,
    description: 'Read-only shareable bridal draping & pre-pleating schedule pass for family and makeup artists.',
  });

  const { bookings, lastBooking } = useBooking();
  const { settings } = useSiteConfig();
  const { showToast } = useToast();

  const [passData, setPassData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadPass() {
      if (!cleanRef) {
        setLoading(false);
        return;
      }

      if (isSupabaseConfigured) {
        try {
          const supabase = await getSupabase();
          if (supabase) {
            const { data, error } = await supabase.rpc('get_shareable_booking_pass', {
              p_ref: cleanRef,
            });
            if (!error && Array.isArray(data) && data.length > 0 && active) {
              setPassData(data[0]);
              setLoading(false);
              return;
            }
          }
        } catch {
          // Fall back cleanly to local context if offline
        }
      }

      const localMatch =
        bookings.find((b) => String(b.ref || '').toUpperCase() === cleanRef) ||
        (lastBooking && String(lastBooking.ref || '').toUpperCase() === cleanRef ? lastBooking : null);

      if (active && localMatch) {
        setPassData({
          ref: localMatch.ref,
          status: localMatch.status,
          service: localMatch.service,
          service_mode: localMatch.serviceMode || 'pre-pleating',
          requested_date: localMatch.date,
          time_slot: localMatch.time,
          qty_label: localMatch.qtyLabel,
          handover_method: localMatch.handoverMethod || '',
          assigned_artist: localMatch.assignedArtist || '',
        });
      }
      if (active) setLoading(false);
    }

    loadPass();
    return () => {
      active = false;
    };
  }, [cleanRef, bookings, lastBooking]);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';
  const waPassHref = `https://wa.me/?text=${encodeURIComponent(
    `Lakshy Saree Draping — Bridal Schedule Pass (${cleanRef}):\n${
      passData ? `${passData.service} · Date: ${passData.requested_date || 'TBD'}${passData.time_slot ? ` (${passData.time_slot})` : ''}\nStatus: ${passData.status}\n` : ''
    }View Pass: ${shareUrl}`
  )}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable Bridal Pass link copied!');
    } catch {
      showToast('Copy from address bar to share.', 'info');
    }
  };

  return (
    <PublicLayout showMobileCta>
      <section className="py-12 md:py-16 px-4 sm:px-6 max-w-3xl mx-auto flex flex-col gap-6">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Track Booking', to: '/track-booking' }, { label: cleanRef || 'Bridal Pass' }]} />
        <div className="text-center flex flex-col gap-2">
          <span className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text">
            Read-Only Family &amp; MUA Pass
          </span>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
            Bridal Schedule Pass
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Safe to share with family members and makeup artists—personal contact and billing details remain hidden.
          </p>
        </div>

        {loading ? (
          <SkeletonLoader variant="card" count={1} />
        ) : !passData ? (
          <div className="bg-surface border border-antique-gold/50 rounded-lg p-7 sm:p-10 text-center flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">
              verified_user
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">
              Pass Not Found for {cleanRef || 'Reference'}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted max-w-md">
              This reference ID may not be active yet, or the booking was archived/cancelled. You can verify your booking using your mobile number on Track Booking.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                to={`/track-booking?ref=${encodeURIComponent(cleanRef)}`}
                className="min-h-[44px] px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary inline-flex items-center"
              >
                Open Track Booking
              </Link>
              <a
                href={`https://wa.me/${waNum}?text=${encodeURIComponent(`Hello Lakshy Saree Draping, I am checking pass ${cleanRef}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 py-2.5 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-md hover:bg-gold-container/50 inline-flex items-center"
              >
                WhatsApp Studio
              </a>
            </div>
          </div>
        ) : (
          <article className="bg-surface border-2 border-antique-gold/60 rounded-xl overflow-hidden shadow-sm">
            <header className="bg-plum-deep text-on-primary px-6 py-5 flex flex-wrap items-center justify-between gap-3 border-b border-antique-gold/40">
              <div>
                <span className="font-label text-[11px] uppercase tracking-[0.2em] text-antique-gold block">
                  Lakshy Saree Draping · Concierge Pass
                </span>
                <p className="font-mono text-headline-md text-gold-container tabular-nums mt-0.5">
                  {passData.ref}
                </p>
              </div>
              <span className="px-3.5 py-1 rounded-full bg-gold-container text-on-gold-container font-label text-label-sm font-semibold">
                {passData.status}
              </span>
            </header>

            <div className="p-6 sm:p-8 flex flex-col gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-container-low border border-outline rounded-lg p-5">
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Service</span>
                  <p className="font-title text-title-md text-on-surface">{passData.service}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Scheduled Date &amp; Time</span>
                  <p className="font-mono text-title-md text-primary tabular-nums">
                    {formatDisplayDateIST(passData.requested_date)}
                    {passData.time_slot ? ` · ${formatDisplayTime(passData.time_slot)}` : ''}
                  </p>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Saree / Session Count</span>
                  <p className="font-body text-body-md text-on-surface">{passData.qty_label || 'As requested'}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-muted block">Lead Drapist / Handover</span>
                  <p className="font-body text-body-md text-on-surface">
                    {passData.assigned_artist || 'Mrs. Poonguzhali'}
                    {passData.handover_method ? ` · ${passData.handover_method}` : ''}
                  </p>
                </div>
              </div>

              {Array.isArray(passData.sessions) && passData.sessions.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Multi-Session Event Schedule ({passData.sessions.length})
                  </h2>
                  <div className="flex flex-col gap-2">
                    {passData.sessions.map((s, idx) => (
                      <div key={`${s.session_label}-${idx}`} className="rounded border border-outline bg-surface-container-low p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-title text-body-md text-on-surface">{s.session_label}</p>
                          <p className="font-mono text-[12px] text-on-surface-muted tabular-nums">
                            {formatDisplayDateIST(s.session_date)} · {formatDisplayTime(s.start_time)}–{formatDisplayTime(s.end_time)}
                            {s.muhurtham_time ? ` · Muhurtham ${formatDisplayTime(s.muhurtham_time)}` : ''}
                          </p>
                          {s.venue_name && <p className="font-body text-[12px] text-on-surface-muted">{s.venue_name}</p>}
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-gold-container/70 text-on-gold-container font-label text-[11px]">
                          {s.session_status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <h2 className="font-headline text-headline-sm text-on-surface">Bridal Slot Preparation Checklist</h2>
                <ul className="flex flex-col gap-2">
                  {PREP_CHECKLIST.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 font-body text-body-sm text-on-surface-muted">
                      <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                        check_circle
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-outline flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="min-h-[44px] px-4 rounded border border-antique-gold bg-surface text-primary font-label text-label-md inline-flex items-center gap-2 hover:bg-silk-warm"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">content_copy</span>
                  <span>Copy Pass Link</span>
                </button>
                <a
                  href={waPassHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 rounded bg-success text-on-success font-label text-label-md inline-flex items-center gap-2 hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
                  <span>Share Pass on WhatsApp</span>
                </a>
              </div>
            </div>
          </article>
        )}
      </section>
    </PublicLayout>
  );
}
