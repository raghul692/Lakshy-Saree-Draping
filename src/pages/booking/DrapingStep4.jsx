import React, { useState, useRef } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import LoadingButton from '../../components/loaders/LoadingButton';
import TurnstileWidget from '../../components/common/TurnstileWidget';
import { isValidBookingPhone } from '../../lib/validation';

export default function DrapingStep4() {
  const { drDraft, submitBooking, clearDrapingDraft } = useBooking();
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

  const handleSubmit = async () => {
    if (!consent) {
      setConsentErr(true);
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

    try {
      const rec = await submitBooking({
        ...drDraft,
        service: 'Bridal & Event Draping',
        serviceMode: 'draping',
        serviceShort: `${drDraft.eventType || 'Bridal'} Draping`,
        name: String(drDraft.name).trim(),
        cc: drDraft.cc || '+91',
        phone: String(drDraft.phone).trim(),
        email: drDraft.email || '',
        date: drDraft.eventDate,
        time: drDraft.preferredTime || '06:00 AM',
        qtyLabel: `${drDraft.peopleCount || 1} ${Number(drDraft.peopleCount) === 1 ? 'person' : 'people'}`,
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
      <header className="sticky top-0 z-40 bg-surface border-b border-antique-gold/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/booking/draping/step-3" className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary">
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
                    ['1', 'Customer'],
                    ['2', 'Event'],
                    ['3', 'Venue'],
                    ['4', 'Review'],
                  ].map(([num, label]) => (
                    <li key={num} className="flex flex-col items-center gap-1">
                      <span className="w-8 h-8 rounded-full bg-primary text-on-primary font-mono text-mono-md flex items-center justify-center">
                        {num}
                      </span>
                      <span className="font-label text-label-sm text-primary hidden sm:inline">{label}</span>
                    </li>
                  ))}
                </ol>
              </nav>

              <div className="bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-outline pb-3">
                  <div>
                    <h2 className="font-headline text-headline-md text-on-surface">Draping Request Summary</h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Review your entered details before submission.
                    </p>
                  </div>
                  <Link
                    to="/booking/draping/step-1"
                    className="min-h-[44px] px-3 inline-flex items-center font-label text-label-md text-primary hover:underline"
                  >
                    Edit
                  </Link>
                </div>

                <div className="bg-surface-container-low border border-outline rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block">Customer Information</span>
                    <p className="font-body text-body-md text-on-surface font-medium">{drDraft.name}</p>
                    <p className="font-mono text-body-sm text-on-surface-muted">
                      {`${drDraft.cc || '+91'} ${drDraft.phone} · Prefers ${drDraft.contactMethod || 'WhatsApp'}`}
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block">Event &amp; Headcount</span>
                    <p className="font-body text-body-md text-on-surface font-medium">{drDraft.eventType || 'Wedding'}</p>
                    <p className="font-mono text-body-sm text-on-surface-muted">
                      {`${drDraft.peopleCount || 1} ${Number(drDraft.peopleCount) === 1 ? 'person requiring draping' : 'people requiring draping'}`}
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block">Event Date &amp; Time</span>
                    <p className="font-mono text-mono-md text-on-surface">
                      {`${drDraft.eventDate}${drDraft.preferredTime ? ` · ${drDraft.preferredTime}` : ''}`}
                    </p>
                    {drDraft.muhurthamTime && (
                      <p className="font-mono text-body-sm text-on-surface-muted">
                        Muhurtham: {drDraft.muhurthamTime}
                      </p>
                    )}
                  </div>
                  <div>
                    <span className="font-label text-label-sm uppercase text-on-surface-muted block">Primary Venue</span>
                    <p className="font-body text-body-md text-on-surface">{venueLine || 'Venue details to be confirmed'}</p>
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
                            <p className="font-mono text-body-sm text-on-surface-muted">
                              {[s.date, s.time, s.venue].filter(Boolean).join(' · ') || 'Details TBD'}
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
                </div>

                <div className="bg-warning-container border border-outline rounded p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">schedule</span>
                  <p className="font-body text-body-sm text-on-warning-container">
                    Availability must be manually confirmed by the business owner. Submitting this request does not automatically lock your date or time slot.
                  </p>
                </div>

                <fieldset className="flex flex-col gap-3 pt-2 border-t border-outline">
                  <legend className="font-label text-label-md text-on-surface mb-1">Consent &amp; Policies</legend>
                  <label className="flex items-start gap-3 p-3.5 rounded border border-outline-strong bg-surface-container-low cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 w-5 h-5 rounded text-primary focus:ring-primary"
                    />
                    <span className="font-body text-body-sm text-on-surface">
                      I agree to the{' '}
                      <Link to="/legal/privacy-policy" className="text-primary underline">Privacy Policy</Link> and{' '}
                      <Link to="/legal/terms-conditions" className="text-primary underline">Booking Policy</Link> for processing this booking request. *
                    </span>
                  </label>
                  {consentErr && (
                    <span className="font-body text-body-sm text-error" role="alert">
                      Please accept the Privacy Policy and Booking Policy before submitting your request.
                    </span>
                  )}

                  <label className="flex items-start gap-3 p-3.5 rounded border border-outline bg-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mktConsent}
                      onChange={(e) => setMktConsent(e.target.checked)}
                      className="mt-0.5 w-5 h-5 rounded text-primary focus:ring-primary"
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
                    className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                  >
                    Back
                  </Link>
                  <LoadingButton
                    type="button"
                    loading={submitting}
                    loadingText="Confirming Your Slot..."
                    onClick={handleSubmit}
                  >
                    Submit Draping Request
                  </LoadingButton>
                </div>
              </div>
            </div>

            <BookingSummarySidebar mode="draping" />
          </div>
        </div>
      </main>
    </div>
  );
}
