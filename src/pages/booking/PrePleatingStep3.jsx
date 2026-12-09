import React, { useState, useEffect } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import SlotAvailabilityPreview from '../../components/booking/SlotAvailabilityPreview';
import { getTodayIST, focusFieldById } from '../../lib/validation';

export default function PrePleatingStep3() {
  const { ppDraft, savePrePleatingDraft } = useBooking();
  const { getPublicAvailability } = useSiteConfig();
  const navigate = useNavigate();

  if (!ppDraft?.name) {
    return <Navigate to="/booking/pre-pleating/step-1" replace />;
  }

  const today = getTodayIST();
  const [dropoffDate, setDropoffDate] = useState(ppDraft.dropoffDate || '');
  const [readyDate, setReadyDate] = useState(ppDraft.readyDate || '');
  const [eventDate, setEventDate] = useState(ppDraft.eventDate || '');
  const [handoverMethod, setHandoverMethod] = useState(
    ppDraft.handoverMethod || 'Customer drop-off and collection'
  );
  const [handoverNotes, setHandoverNotes] = useState(ppDraft.handoverNotes || '');
  const [dateErr, setDateErr] = useState('');
  const [availability, setAvailability] = useState(null);

  const checkTargetDate = readyDate || dropoffDate;
  useEffect(() => {
    let active = true;
    if (!checkTargetDate) {
      setAvailability(null);
      return undefined;
    }
    getPublicAvailability(checkTargetDate).then((res) => {
      if (active) setAvailability(res);
    });
    return () => { active = false; };
  }, [checkTargetDate, getPublicAvailability]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!dropoffDate) {
      setDateErr('Please choose your preferred customer drop-off date.');
      focusFieldById('pp-dropoff-date');
      return;
    }
    if (dropoffDate < today) {
      setDateErr(`Drop-off date cannot be earlier than today (${today} IST).`);
      focusFieldById('pp-dropoff-date');
      return;
    }
    if (!readyDate) {
      setDateErr('Please choose your required ready / handover date.');
      focusFieldById('pp-ready-date');
      return;
    }
    if (readyDate < today) {
      setDateErr(`Required ready date cannot be earlier than today (${today} IST).`);
      focusFieldById('pp-ready-date');
      return;
    }
    if (readyDate < dropoffDate) {
      setDateErr('Required ready date cannot be earlier than the drop-off date.');
      focusFieldById('pp-ready-date');
      return;
    }
    if (eventDate && eventDate < today) {
      setDateErr(`Optional event date cannot be in the past (${today} IST).`);
      focusFieldById('pp-event-date');
      return;
    }
    if (availability?.is_blocked) {
      setDateErr(
        `Selected date (${checkTargetDate}) is unavailable: ${availability.block_reason || 'Fully booked / Studio closed'}. Please choose an alternate date.`
      );
      focusFieldById('pp-ready-date');
      return;
    }
    setDateErr('');
    savePrePleatingDraft({
      dropoffDate,
      readyDate,
      eventDate,
      handoverMethod,
      handoverNotes: handoverNotes.trim(),
    });
    navigate('/booking/pre-pleating/step-4');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 bg-surface border-b border-antique-gold/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/booking/pre-pleating/step-2" className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary">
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
              Pre-Pleating Concierge · Step 3 of 4
            </p>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface mb-2">
              Schedule &amp; Handover
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Choose your preferred drop-off date, required ready date, and how you plan to hand over your sarees.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <nav aria-label="Booking progress" className="bg-surface border border-outline rounded-lg p-4">
                <ol className="grid grid-cols-4 gap-2 text-center">
                  {[
                    ['1', 'Customer', true],
                    ['2', 'Sarees', true],
                    ['3', 'Schedule', true],
                    ['4', 'Review', false],
                  ].map(([num, label, active]) => (
                    <li key={num} className="flex flex-col items-center gap-1">
                      <span
                        className={`w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center ${
                          active ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-muted'
                        }`}
                      >
                        {num}
                      </span>
                      <span className={`font-label text-label-sm hidden sm:inline ${active ? 'text-primary' : 'text-on-surface-muted'}`}>
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
              </nav>

              <form onSubmit={handleSubmit} noValidate className="bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col gap-6">
                <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">
                  Dates &amp; Handover Method
                </h2>

                <div className="bg-info-container border border-outline rounded p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-info shrink-0" aria-hidden="true">info</span>
                  <p className="font-body text-body-sm text-on-info-container">
                    Your requested dates will be reviewed by the business. Turnaround availability is confirmed manually by the owner.
                  </p>
                </div>

                <SlotAvailabilityPreview
                  selectedDate={readyDate || dropoffDate}
                  onSelectDate={(iso) => {
                    if (!dropoffDate) setDropoffDate(iso);
                    else setReadyDate(iso);
                  }}
                  daysCount={21}
                  compact
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Customer Drop-off Date *</span>
                    <input
                      id="pp-dropoff-date"
                      type="date"
                      required
                      min={today}
                      aria-invalid={dateErr && (!dropoffDate || dropoffDate < today) ? 'true' : undefined}
                      aria-describedby={dateErr ? 'pp-date-err' : undefined}
                      value={dropoffDate}
                      onChange={(e) => setDropoffDate(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Required Ready / Handover Date *</span>
                    <input
                      id="pp-ready-date"
                      type="date"
                      required
                      min={dropoffDate || today}
                      aria-invalid={dateErr && (!readyDate || readyDate < today || (dropoffDate && readyDate < dropoffDate)) ? 'true' : undefined}
                      aria-describedby={dateErr ? 'pp-date-err' : undefined}
                      value={readyDate}
                      onChange={(e) => setReadyDate(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>

                {dateErr && (
                  <p id="pp-date-err" role="alert" className="font-body text-body-sm text-error bg-error-container border border-error rounded p-3">
                    {dateErr}
                  </p>
                )}

                {availability?.is_blocked ? (
                  <div role="alert" className="bg-error-container border border-error rounded p-3.5 flex items-start gap-2.5 text-body-sm text-on-error-container">
                    <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">block</span>
                    <span>
                      <strong>Date Unavailable ({checkTargetDate}):</strong> {availability.block_reason || 'Studio blackout or daily capacity reached.'} Please pick another date.
                    </span>
                  </div>
                ) : availability?.booked_count > 0 && (
                  <div className="bg-warning-container border border-warning/60 rounded p-3.5 flex items-start gap-2.5 text-body-sm text-on-warning-container">
                    <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">event_busy</span>
                    <span>
                      <strong>High-Demand Date:</strong> {availability.booked_count} of {availability.max_capacity} slots requested on {checkTargetDate}. Mrs. Poonguzhali will confirm exact turnaround feasibility.
                    </span>
                  </div>
                )}

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Event Date (optional)</span>
                  <input
                    id="pp-event-date"
                    type="date"
                    min={today}
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full sm:w-1/2 min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <fieldset className="flex flex-col gap-2">
                  <legend className="font-label text-label-md text-on-surface mb-1">Handover Method *</legend>
                  <div className="grid grid-cols-1 gap-3">
                    <label className="flex items-center gap-3 p-4 rounded border border-outline-strong bg-surface-container-low cursor-pointer">
                      <input
                        type="radio"
                        name="handover"
                        value="Customer drop-off and collection"
                        checked={handoverMethod === 'Customer drop-off and collection'}
                        onChange={(e) => setHandoverMethod(e.target.value)}
                        className="shrink-0 text-primary focus:ring-primary"
                      />
                      <div>
                        <span className="font-title text-title-md text-on-surface block">Customer drop-off and collection</span>
                        <span className="font-body text-body-sm text-on-surface-muted">
                          Drop off and collect your sarees directly at Lakshy Saree Draping Studio, No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100.
                        </span>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-4 rounded border border-outline-strong bg-surface-container-low cursor-pointer">
                      <input
                        type="radio"
                        name="handover"
                        value="Customer-arranged Porter / courier"
                        checked={handoverMethod === 'Customer-arranged Porter / courier'}
                        onChange={(e) => setHandoverMethod(e.target.value)}
                        className="shrink-0 text-primary focus:ring-primary"
                      />
                      <div>
                        <span className="font-title text-title-md text-on-surface block">Customer-arranged Porter / courier</span>
                        <span className="font-body text-body-sm text-on-surface-muted">
                          You arrange pickup/delivery via Porter or courier once the business confirms readiness.
                        </span>
                      </div>
                    </label>
                  </div>
                </fieldset>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Additional Handover Instructions</span>
                  <textarea
                    rows={2}
                    value={handoverNotes}
                    onChange={(e) => setHandoverNotes(e.target.value)}
                    placeholder="Preferred drop-off time window or courier coordination notes"
                    className="w-full px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <Link
                    to="/booking/pre-pleating/step-2"
                    className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                  >
                    Back
                  </Link>
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                  >
                    Review Booking
                  </button>
                </div>
              </form>
            </div>

            <BookingSummarySidebar mode="pre-pleating" liveOverrides={{ dropoffDate, readyDate, handoverMethod }} />
          </div>
        </div>
      </main>
    </div>
  );
}
