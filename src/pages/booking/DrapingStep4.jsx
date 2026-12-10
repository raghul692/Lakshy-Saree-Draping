import React, { useState, useRef } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import TopProgressBar from '../../components/loaders/TopProgressBar';
import LoadingButton from '../../components/loaders/LoadingButton';
import TurnstileWidget from '../../components/common/TurnstileWidget';
import { focusFieldById, formatDisplayDateIST, formatDisplayTime, isValidBookingPhone } from '../../lib/validation';

export default function DrapingStep4() {
  const { drDraft, submitBooking, clearDrapingDraft } = useBooking();
  const { settings } = useSiteConfig();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [consent, setConsent] = useState(false);
  const [mktConsent, setMktConsent] = useState(false);
  const [consentErr, setConsentErr] = useState(false);
  const [submitErr, setSubmitErr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const idempotencyKeyRef = useRef('');
  const submittedRef = useRef(false);
  const submittingRef = useRef(false);

  const hasDraft = Boolean(
    drDraft &&
      String(drDraft.name || '').trim() &&
      isValidBookingPhone(drDraft.phone) &&
      drDraft.eventDate
  );
  if (!hasDraft && !submittedRef.current) {
    return <Navigate to="/booking/draping/step-1" replace />;
  }

  const venueLine = [drDraft.venueName, drDraft.venueArea].filter(Boolean).join(', ');
  const drapeRate = Number(settings?.bridal_draping_rate ?? settings?.bridal_draping_base_rate ?? 3500);
  const guestRate = Number(settings?.additional_drape_rate ?? 1200);
  const peopleQty = Math.max(1, Number(drDraft.peopleCount || 1));
  const extraSessionsCount = Array.isArray(drDraft.extraSessions) ? drDraft.extraSessions.length : 0;
  const estTotal = drapeRate + Math.max(0, peopleQty - 1) * guestRate;

  const handleSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (settings?.pause_new_bookings) return;
    if (!consent) {
      setConsentErr(true);
      focusFieldById('dr-consent-check');
      return;
    }
    setConsentErr(false);
    setSubmitErr('');
    if (submitting || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `dr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }

    const compiledNotes = [
      drDraft.drapeStyle ? `Style: ${drDraft.drapeStyle}` : '',
      drDraft.sareesCount ? `Sarees: ${drDraft.sareesCount}` : '',
      drDraft.notes,
    ]
      .filter(Boolean)
      .join(' · ');

    try {
      const rec = await submitBooking({
        ...drDraft,
        notes: compiledNotes,
        service: 'Bridal & Event Draping',
        serviceMode: 'draping',
        serviceShort: `${drDraft.eventType || 'Bridal'} Draping`,
        name: String(drDraft.name).trim(),
        cc: drDraft.cc || '+91',
        phone: String(drDraft.phone).trim(),
        email: drDraft.email || '',
        date: drDraft.eventDate,
        time: drDraft.preferredTime || '06:00 AM',
        qtyLabel: `${peopleQty} ${peopleQty === 1 ? 'person' : 'people'}`,
        extra: `${drDraft.eventType || 'Wedding'} · ${venueLine || 'Venue TBD'}`,
        mktConsent,
        turnstileToken,
        honeypot,
        idempotencyKey: idempotencyKeyRef.current,
      });
      submittedRef.current = true;
      showToast(`Draping request ${rec.ref} submitted!`);
      navigate(`/booking/success?service=draping&ref=${encodeURIComponent(rec.ref)}`, { replace: true });
      setTimeout(() => clearDrapingDraft(), 0);
    } catch (err) {
      submittingRef.current = false;
      setSubmitting(false);
      const errMsg = err?.message || 'Unable to submit draping request. Please check your details and try again.';
      setSubmitErr(errMsg);
      showToast(errMsg, 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <TopProgressBar progress={100} />
      <header className="sticky top-0 z-40 bg-surface border-b border-antique-gold/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/booking/draping/step-3"
            aria-disabled={submitting ? 'true' : undefined}
            className={`inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary ${
              submitting ? 'pointer-events-none opacity-50' : ''
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>Back</span>
          </Link>
          <span className="font-display text-headline-md text-primary">Lakshy Saree Draping</span>
        </div>
      </header>

      <main id="main-content" className="flex-1 py-8 md:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col gap-8">
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-1">
              Bridal &amp; Event Concierge · Step 4 of 4
            </p>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface mb-2">
              Review &amp; Submit
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Confirm your event timings, venue address, and additional sessions before submitting.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <nav aria-label="Booking progress" className="bg-surface border border-outline rounded-lg p-4">
                <ol className="grid grid-cols-4 gap-2 text-center">
                  {[
                    ['1', 'Customer', '/booking/draping/step-1'],
                    ['2', 'Event', '/booking/draping/step-2'],
                    ['3', 'Venue', '/booking/draping/step-3'],
                  ].map(([num, label, path]) => (
                    <li key={num} className="flex flex-col items-center gap-1">
                      <Link
                        to={path}
                        aria-disabled={submitting ? 'true' : undefined}
                        className={`w-8 h-8 rounded-full bg-primary text-on-primary font-mono text-mono-md flex items-center justify-center hover:bg-secondary ${
                          submitting ? 'pointer-events-none opacity-60' : ''
                        }`}
                        aria-label={`Edit Step ${num} ${label}`}
                      >
                        {num}
                      </Link>
                      <span className="font-label text-label-sm text-primary hidden sm:inline">{label}</span>
                    </li>
                  ))}
                  <li aria-current="step" className="flex flex-col items-center gap-1">
                    <span className="w-8 h-8 rounded-full bg-primary text-on-primary font-mono text-mono-md flex items-center justify-center ring-2 ring-antique-gold/50">
                      4
                    </span>
                    <span className="font-label text-label-sm text-primary font-semibold hidden sm:inline">Review</span>
                  </li>
                </ol>
              </nav>

              <form onSubmit={handleSubmit} noValidate className="bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col gap-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-3">
                  <div>
                    <h2 className="font-headline text-headline-md text-on-surface">Draping Request Summary</h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Review your entered details before submission.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/booking/draping/step-1"
                      className="min-h-[44px] px-2.5 inline-flex items-center font-label text-label-sm text-primary hover:underline"
                    >
                      Edit Contact
                    </Link>
                    <Link
                      to="/booking/draping/step-2"
                      className="min-h-[44px] px-2.5 inline-flex items-center font-label text-label-sm text-primary hover:underline"
                    >
                      Edit Event
                    </Link>
                    <Link
                      to="/booking/draping/step-3"
                      className="min-h-[44px] px-2.5 inline-flex items-center font-label text-label-sm text-primary hover:underline"
                    >
                      Edit Venue
                    </Link>
                  </div>
                </div>

                <div className="bg-surface-container-low border border-outline rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block">Customer Information</span>
                    <p className="font-body text-body-md text-on-surface font-medium">{drDraft.name}</p>
                    <p className="font-mono text-body-sm text-on-surface-muted tabular-nums">
                      {`${drDraft.cc || '+91'} ${drDraft.phone} · Prefers ${drDraft.contactMethod || 'WhatsApp'}`}
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block">Event, Style &amp; Headcount</span>
                    <p className="font-body text-body-md text-on-surface font-medium">
                      {drDraft.eventType || 'Wedding'}{drDraft.drapeStyle ? ` · ${drDraft.drapeStyle}` : ''}
                    </p>
                    <p className="font-mono text-body-sm text-on-surface-muted tabular-nums">
                      {`${peopleQty} ${peopleQty === 1 ? 'person requiring draping' : 'people requiring draping'}`}
                      {drDraft.sareesCount ? ` · ${drDraft.sareesCount} ${Number(drDraft.sareesCount) === 1 ? 'saree' : 'sarees'}` : ''}
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block">Event Date &amp; Time</span>
                    <p className="font-mono text-mono-md text-on-surface tabular-nums">
                      {formatDisplayDateIST(drDraft.eventDate)}
                      {drDraft.preferredTime ? ` · ${formatDisplayTime(drDraft.preferredTime)}` : ''}
                    </p>
                    {drDraft.muhurthamTime && (
                      <p className="font-mono text-body-sm text-on-surface-muted tabular-nums">
                        Muhurtham: {formatDisplayTime(drDraft.muhurthamTime)}
                      </p>
                    )}
                  </div>
                  <div>
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block">Primary Venue</span>
                    <p className="font-body text-body-md text-on-surface">{venueLine || 'Venue details to be confirmed'}</p>
                    {drDraft.venueAddress && (
                      <p className="font-body text-body-sm text-on-surface-muted">{drDraft.venueAddress}</p>
                    )}
                    {drDraft.venueInstr && (
                      <p className="font-body text-body-sm text-on-surface-muted">{drDraft.venueInstr}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2 border-t border-outline pt-3">
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block mb-2">Additional Sessions</span>
                    {drDraft.extraSessions && drDraft.extraSessions.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {drDraft.extraSessions.map((s, i) => (
                          <div key={i} className="bg-surface border border-outline rounded p-3.5">
                            <p className="font-title text-title-md text-on-surface">Session {i + 2}: {s.name || 'Additional Session'}</p>
                            <p className="font-mono text-body-sm text-on-surface-muted tabular-nums">
                              {[s.date ? formatDisplayDateIST(s.date) : '', s.time ? formatDisplayTime(s.time) : '', s.venue]
                                .filter(Boolean)
                                .join(' · ') || 'Details TBD'}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="font-body text-body-sm text-on-surface-muted">Single primary session.</p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block">Special Requirements</span>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {drDraft.notes || 'None specified.'}
                    </p>
                  </div>
                  <div className="sm:col-span-2 pt-3 border-t border-outline flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="font-label text-label-sm uppercase text-on-surface-muted block">
                        Indicative Venue Estimate
                      </span>
                      <span className="font-body text-body-sm text-on-surface-muted">
                        Lead bridal drape + {Math.max(0, peopleQty - 1)} guest(s){extraSessionsCount > 0 ? ` (+ ${extraSessionsCount} extra session quoted on review)` : ''} · ₹0 charged online
                      </span>
                    </div>
                    <span className="font-mono text-title-lg font-semibold text-primary tabular-nums">
                      From ₹{estTotal.toLocaleString('en-IN')}+
                    </span>
                  </div>
                </div>

                <div className="bg-warning-container border border-outline rounded p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">schedule</span>
                  <p className="font-body text-body-sm text-on-warning-container">
                    Availability must be manually confirmed by Mrs. Poonguzhali. Submitting this request does not automatically lock your Muhurtham date or time slot.
                  </p>
                </div>

                <fieldset className="flex flex-col gap-3 pt-2 border-t border-outline">
                  <legend className="font-label text-label-md text-on-surface mb-1">Consent &amp; Policies</legend>
                  <label className="min-h-[44px] flex items-start gap-3 p-3.5 rounded border border-outline-strong bg-surface-container-low cursor-pointer">
                    <input
                      id="dr-consent-check"
                      type="checkbox"
                      checked={consent}
                      aria-invalid={consentErr ? 'true' : undefined}
                      aria-describedby={consentErr ? 'dr-consent-err' : undefined}
                      onChange={(e) => {
                        setConsent(e.target.checked);
                        if (e.target.checked && consentErr) setConsentErr(false);
                      }}
                      className="mt-0.5 w-5 h-5 rounded text-primary focus:ring-primary shrink-0"
                    />
                    <span className="font-body text-body-sm text-on-surface">
                      I agree to the{' '}
                      <Link to="/legal/privacy-policy" className="text-primary underline">Privacy Policy</Link>,{' '}
                      <Link to="/legal/terms-conditions" className="text-primary underline">Booking Terms</Link>, and{' '}
                      <Link to="/legal/cancellation-policy" className="text-primary underline">Cancellation Policy</Link> for processing this booking request. *
                    </span>
                  </label>
                  {consentErr && (
                    <span id="dr-consent-err" className="font-body text-body-sm text-error" role="alert">
                      Please accept the Privacy Policy, Booking Terms, and Cancellation Policy before submitting your request.
                    </span>
                  )}

                  <label className="min-h-[44px] flex items-start gap-3 p-3.5 rounded border border-outline bg-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mktConsent}
                      onChange={(e) => setMktConsent(e.target.checked)}
                      className="mt-0.5 w-5 h-5 rounded text-primary focus:ring-primary shrink-0"
                    />
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Optional: I would like to receive seasonal offers and updates from Lakshy Saree Draping. (Unchecked by default)
                    </span>
                  </label>
                </fieldset>

                <TurnstileWidget
                  onToken={setTurnstileToken}
                  honeypot={honeypot}
                  onHoneypotChange={setHoneypot}
                />

                {submitErr && (
                  <div role="alert" className="bg-error-container border border-error rounded-lg p-4 flex flex-col gap-2 text-body-sm text-on-error-container">
                    <div className="flex items-start gap-2.5">
                      <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">error</span>
                      <span>{submitErr}</span>
                    </div>
                    <div className="pl-7 flex flex-wrap gap-3">
                      <Link
                        to="/booking/error-recovery?journey=drape"
                        className="font-label text-label-sm text-primary underline min-h-[44px] inline-flex items-center"
                      >
                        Need help? Open Backup Submission Options
                      </Link>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <Link
                    to="/booking/draping/step-3"
                    aria-disabled={submitting ? 'true' : undefined}
                    className={`min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container ${
                      submitting ? 'pointer-events-none opacity-50' : ''
                    }`}
                  >
                    Back
                  </Link>
                  <LoadingButton
                    type="submit"
                    loading={submitting}
                    disabled={Boolean(settings?.pause_new_bookings)}
                    loadingText="Submitting Your Request..."
                  >
                    {settings?.pause_new_bookings ? 'Bookings Temporarily Paused' : 'Submit Draping Request'}
                  </LoadingButton>
                </div>
              </form>
            </div>

            <BookingSummarySidebar mode="draping" collapsibleMobile />
          </div>
        </div>
      </main>
    </div>
  );
}
