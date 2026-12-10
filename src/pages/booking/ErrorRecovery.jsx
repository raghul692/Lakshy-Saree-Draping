import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { isValidBookingPhone } from '../../lib/validation';

export default function ErrorRecovery() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { ppDraft, drDraft } = useBooking();
  const { settings } = useSiteConfig();
  const initialJourney = searchParams.get('journey') === 'drape' || (!ppDraft?.dropoffDate && drDraft?.eventDate) ? 'drape' : 'pre';
  const [journey, setJourney] = useState(initialJourney);

  const isPre = journey === 'pre';
  const activeDraft = isPre ? ppDraft : drDraft;
  const hasSavedDraft = isPre
    ? Boolean(activeDraft?.name && isValidBookingPhone(activeDraft?.phone) && activeDraft?.dropoffDate)
    : Boolean(activeDraft?.name && isValidBookingPhone(activeDraft?.phone) && activeDraft?.eventDate);
  const reviewPath = isPre ? '/booking/pre-pleating/step-4' : '/booking/draping/step-4';
  const fallbackStepPath = isPre ? '/booking/pre-pleating/step-1' : '/booking/draping/step-1';

  const studioPhoneDigits = String(settings?.studio_phone || '8946092718').replace(/\D/g, '').replace(/^91/, '') || '8946092718';
  const studioWa = String(settings?.studio_whatsapp || `91${studioPhoneDigits}`).replace(/\D/g, '');

  const handleRetry = () => {
    navigate(hasSavedDraft ? reviewPath : fallbackStepPath);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <header className="bg-surface border-b border-outline">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to={hasSavedDraft ? reviewPath : fallbackStepPath} className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>{hasSavedDraft ? 'Back to Review' : 'Back to Step 1'}</span>
          </Link>
          <span className="font-display text-headline-md text-primary">Lakshy Saree Draping</span>
        </div>
      </header>

      <main id="main-content" className="flex-1 py-10 md:py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-xl w-full flex flex-col gap-6">
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              aria-pressed={isPre}
              onClick={() => setJourney('pre')}
              className={
                isPre
                  ? 'min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md'
                  : 'min-h-[44px] px-4 py-2 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-md hover:border-antique-gold'
              }
            >
              Pre-Pleating Booking
            </button>
            <button
              type="button"
              aria-pressed={!isPre}
              onClick={() => setJourney('drape')}
              className={
                !isPre
                  ? 'min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md'
                  : 'min-h-[44px] px-4 py-2 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-md hover:border-antique-gold'
              }
            >
              Bridal &amp; Event Draping
            </button>
          </div>

          <section className="bg-surface border border-error rounded-lg p-6 sm:p-10 flex flex-col gap-5">
            <div className="flex flex-col items-center text-center gap-3">
              <div className="w-14 h-14 rounded-full bg-error-container text-error flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">cloud_off</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-surface-container border border-outline font-label text-label-sm text-on-surface-muted">
                {isPre ? 'Pre-Pleating Booking · Not Submitted' : 'Bridal & Event Draping · Not Submitted'}
              </span>
              <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                We Could Not Submit Your Request
              </h1>
              <p className="font-body text-body-md text-on-surface-muted">
                Your booking request was not created due to a temporary network or server issue. No reference ID was generated yet.
              </p>
            </div>

            {hasSavedDraft && (
              <div className="bg-info-container border border-outline rounded p-4 text-body-sm text-on-info-container">
                Saved draft detected for <strong>{activeDraft.name}</strong>. Click Retry Submission below to return directly to your Review screen and re-submit.
              </div>
            )}

            <div className="flex flex-col gap-3 pt-2">
              <button
                type="button"
                onClick={handleRetry}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">refresh</span>
                <span>{hasSavedDraft ? 'Retry Submission' : 'Start New Request'}</span>
              </button>
              <Link
                to={fallbackStepPath}
                className="min-h-[44px] w-full inline-flex items-center justify-center px-6 py-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
              >
                {hasSavedDraft ? 'Edit Details from Step 1' : 'Open Booking Step 1'}
              </Link>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <a
                  href={`https://wa.me/${studioWa}?text=${encodeURIComponent(
                    `Hello Lakshy Saree Draping, I had an issue submitting my ${isPre ? 'Pre-Pleating' : 'Bridal Draping'} booking request.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-success text-on-success font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
                  <span>Send via WhatsApp</span>
                </a>
                <a
                  href={`tel:+91${studioPhoneDigits}`}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">call</span>
                  <span>Call {studioPhoneDigits}</span>
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
