import React, { useState, useEffect } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import SlotAvailabilityPreview from '../../components/booking/SlotAvailabilityPreview';
import TopProgressBar from '../../components/loaders/TopProgressBar';
import { getTodayIST, focusFieldById, isValidSareeQty } from '../../lib/validation';

const DRAPE_STYLES = [
  { label: 'Bridal Muhurtham', note: 'Structured Kanjeevaram fold' },
  { label: 'Madisar', note: 'Traditional 9-yard ceremony' },
  { label: 'Floating Pallu', note: 'Reception & sangeet drape' },
  { label: 'Classic Pleated', note: 'Family & wedding guest' },
];

function stripStylePrefix(raw = '') {
  return String(raw).replace(/^Style:\s*[^·]+(?:\s*·\s*)?/i, '').trim();
}

export default function DrapingStep2() {
  const { drDraft, saveDrapingDraft } = useBooking();
  const { getPublicAvailability, settings } = useSiteConfig();
  const navigate = useNavigate();

  if (!drDraft?.name) {
    return <Navigate to="/booking/draping/step-1" replace />;
  }

  const today = getTodayIST();
  const [eventType, setEventType] = useState(drDraft.eventType || 'Wedding');
  const [drapeStyle, setDrapeStyle] = useState(drDraft.drapeStyle || 'Bridal Muhurtham');
  const [eventDate, setEventDate] = useState(drDraft.eventDate || '');
  const [preferredTime, setPreferredTime] = useState(drDraft.preferredTime || '');
  const [muhurthamTime, setMuhurthamTime] = useState(drDraft.muhurthamTime || '');
  const [peopleCount, setPeopleCount] = useState(drDraft.peopleCount || '');
  const [sareesCount, setSareesCount] = useState(drDraft.sareesCount || '');
  const [notes, setNotes] = useState(() => stripStylePrefix(drDraft.notes || ''));
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [blockErr, setBlockErr] = useState('');

  useEffect(() => {
    let active = true;
    if (!eventDate) {
      setAvailability(null);
      setCheckingAvail(false);
      return undefined;
    }
    setCheckingAvail(true);
    getPublicAvailability(eventDate).then((res) => {
      if (active) {
        setAvailability(res);
        setCheckingAvail(false);
      }
    });
    return () => { active = false; };
  }, [eventDate, getPublicAvailability]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (settings?.pause_new_bookings) return;
    if (!eventDate) {
      setBlockErr('Please select your ceremony or event date.');
      focusFieldById('dr-event-date');
      return;
    }
    if (eventDate < today) {
      setBlockErr(`Event date cannot be earlier than today (${today} IST).`);
      focusFieldById('dr-event-date');
      return;
    }
    if (availability?.is_blocked) {
      setBlockErr(
        `Event date ${eventDate} is unavailable: ${availability.block_reason || 'Fully booked or studio blackout'}. Please select another date or message us on WhatsApp.`
      );
      focusFieldById('dr-event-date');
      return;
    }
    if (!preferredTime) {
      setBlockErr('Please select your preferred draping start time.');
      focusFieldById('dr-preferred-time');
      return;
    }
    if (!isValidSareeQty(peopleCount, 30)) {
      setBlockErr('Please enter a whole number of people requiring draping (1 to 30).');
      focusFieldById('dr-people-count');
      return;
    }
    if (sareesCount && !isValidSareeQty(sareesCount, 30)) {
      setBlockErr('Total sarees must be a whole number between 1 and 30, or left blank.');
      focusFieldById('dr-sarees-count');
      return;
    }
    setBlockErr('');
    saveDrapingDraft({
      eventType,
      drapeStyle,
      eventDate,
      preferredTime,
      muhurthamTime,
      peopleCount: String(Number(peopleCount)),
      sareesCount: sareesCount ? String(Number(sareesCount)) : '',
      notes: notes.trim(),
    });
    navigate('/booking/draping/step-3');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <TopProgressBar progress={50} />
      <header className="sticky top-0 z-40 bg-surface border-b border-antique-gold/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/booking/draping/step-1" className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary">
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
              Bridal &amp; Event Concierge · Step 2 of 4
            </p>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface mb-2">
              Event Information
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Select your preferred draping style, Muhurtham or event timings, and headcount.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <nav aria-label="Booking progress" className="bg-surface border border-outline rounded-lg p-4">
                <ol className="grid grid-cols-4 gap-2 text-center">
                  <li className="flex flex-col items-center gap-1">
                    <Link
                      to="/booking/draping/step-1"
                      className="w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center bg-primary text-on-primary hover:bg-secondary"
                      aria-label="Edit Step 1 Customer"
                    >
                      1
                    </Link>
                    <span className="font-label text-label-sm hidden sm:inline text-primary">Customer</span>
                  </li>
                  <li aria-current="step" className="flex flex-col items-center gap-1">
                    <span className="w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center bg-primary text-on-primary ring-2 ring-antique-gold/50">
                      2
                    </span>
                    <span className="font-label text-label-sm hidden sm:inline text-primary font-semibold">Event</span>
                  </li>
                  <li className="flex flex-col items-center gap-1">
                    <span className="w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center bg-surface-container text-on-surface-muted">
                      3
                    </span>
                    <span className="font-label text-label-sm hidden sm:inline text-on-surface-muted">Venue</span>
                  </li>
                  <li className="flex flex-col items-center gap-1">
                    <span className="w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center bg-surface-container text-on-surface-muted">
                      4
                    </span>
                    <span className="font-label text-label-sm hidden sm:inline text-on-surface-muted">Review</span>
                  </li>
                </ol>
              </nav>

              <form onSubmit={handleSubmit} noValidate className="bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col gap-6">
                <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">Occasion, Style &amp; Timing</h2>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface">Preferred Draping Style</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {DRAPE_STYLES.map((st) => {
                      const active = drapeStyle === st.label;
                      return (
                        <button
                          key={st.label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDrapeStyle(st.label)}
                          className={`min-h-[44px] p-3 rounded-lg border text-left transition-all ${
                            active
                              ? 'border-primary bg-primary-container/35'
                              : 'border-outline bg-silk-warm/40 hover:border-antique-gold'
                          }`}
                        >
                          <span className="font-title text-body-md text-on-surface block">{st.label}</span>
                          <span className="font-body text-body-sm text-on-surface-muted">{st.note}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Event Type *</span>
                    <select
                      required
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                    >
                      <option value="Wedding">Wedding</option>
                      <option value="Engagement">Engagement</option>
                      <option value="Reception">Reception</option>
                      <option value="Family function">Family function</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Event Date *</span>
                    <input
                      id="dr-event-date"
                      type="date"
                      required
                      min={today}
                      aria-invalid={blockErr && (!eventDate || eventDate < today || availability?.is_blocked) ? 'true' : undefined}
                      aria-describedby={blockErr ? 'dr-step2-err' : undefined}
                      value={eventDate}
                      onChange={(e) => {
                        setEventDate(e.target.value);
                        if (blockErr) setBlockErr('');
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  {blockErr && (
                    <div id="dr-step2-err" role="alert" className="sm:col-span-2 bg-error-container border border-error rounded p-3.5 text-body-sm text-on-error-container">
                      {blockErr}
                    </div>
                  )}

                  {checkingAvail && (
                    <p className="sm:col-span-2 font-mono text-label-sm text-antique-gold-text">
                      Checking live studio availability for {eventDate}...
                    </p>
                  )}

                  {!checkingAvail && availability?.is_error && (
                    <div className="sm:col-span-2 bg-surface-container-low border border-outline rounded p-3 text-body-sm text-on-surface-muted flex items-center gap-2">
                      <span className="material-symbols-outlined text-antique-gold-text shrink-0" aria-hidden="true">info</span>
                      <span>Live slot count check could not respond right now. Your date will still be verified personally by Mrs. Poonguzhali.</span>
                    </div>
                  )}

                  {availability?.is_blocked ? (
                    <div role="alert" className="sm:col-span-2 bg-error-container border border-error rounded p-3.5 flex items-start gap-2.5 text-body-sm text-on-error-container">
                      <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">block</span>
                      <span>
                        <strong>Date Unavailable ({eventDate}):</strong> {availability.block_reason || 'This Muhurtham date is blocked or fully booked.'} Please pick an alternate date.
                      </span>
                    </div>
                  ) : (availability?.blocked_slots?.length > 0 || availability?.booked_count > 0) && (
                    <div className="sm:col-span-2 bg-warning-container border border-warning/60 rounded p-3.5 flex items-start gap-2.5 text-body-sm text-on-warning-container">
                      <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">event_busy</span>
                      <span>
                        <strong>Slot Notice ({eventDate}):</strong>{' '}
                        {availability.blocked_slots?.length > 0 && `Blocked window(s): ${availability.blocked_slots.join(', ')}. `}
                        {availability.booked_count > 0 && `${availability.booked_count} of ${availability.max_capacity} daily slots requested.`}
                      </span>
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <SlotAvailabilityPreview
                      selectedDate={eventDate}
                      onSelectDate={(iso) => {
                        setEventDate(iso);
                        if (blockErr) setBlockErr('');
                      }}
                      daysCount={21}
                      compact
                    />
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Preferred Draping Time *</span>
                    <input
                      id="dr-preferred-time"
                      type="time"
                      required
                      aria-invalid={blockErr && !preferredTime ? 'true' : undefined}
                      aria-describedby={blockErr ? 'dr-step2-err' : undefined}
                      value={preferredTime}
                      onChange={(e) => {
                        setPreferredTime(e.target.value);
                        if (blockErr) setBlockErr('');
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Muhurtham Time (optional)</span>
                    <input
                      type="time"
                      value={muhurthamTime}
                      onChange={(e) => setMuhurthamTime(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Number of People Requiring Draping *</span>
                    <input
                      id="dr-people-count"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="30"
                      step="1"
                      required
                      aria-invalid={blockErr && !isValidSareeQty(peopleCount, 30) ? 'true' : undefined}
                      aria-describedby={blockErr ? 'dr-step2-err' : undefined}
                      value={peopleCount}
                      onChange={(e) => {
                        setPeopleCount(e.target.value);
                        if (blockErr) setBlockErr('');
                      }}
                      placeholder="e.g., 2"
                      className="w-36 min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Total Sarees to Drape (optional)</span>
                    <input
                      id="dr-sarees-count"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="30"
                      step="1"
                      aria-invalid={blockErr && sareesCount && !isValidSareeQty(sareesCount, 30) ? 'true' : undefined}
                      aria-describedby={blockErr ? 'dr-step2-err' : undefined}
                      value={sareesCount}
                      onChange={(e) => {
                        setSareesCount(e.target.value);
                        if (blockErr) setBlockErr('');
                      }}
                      placeholder="e.g., 3"
                      className="w-36 min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Additional Requirements (optional)</span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Special saree pinning notes, blouse style, or family coordination details"
                    className="w-full px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <Link
                    to="/booking/draping/step-1"
                    className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                  >
                    Back
                  </Link>
                  <button
                    type="submit"
                    disabled={Boolean(settings?.pause_new_bookings)}
                    className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {settings?.pause_new_bookings ? 'Bookings Temporarily Paused' : 'Continue to Venue & Sessions'}
                  </button>
                </div>
              </form>
            </div>

            <BookingSummarySidebar
              mode="draping"
              collapsibleMobile
              liveOverrides={{ eventType, drapeStyle, eventDate, preferredTime, peopleCount, sareesCount }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
