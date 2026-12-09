import React, { useState, useEffect } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import SlotAvailabilityPreview from '../../components/booking/SlotAvailabilityPreview';
import { getTodayIST, focusFieldById, isValidSareeQty } from '../../lib/validation';

const DRAPE_STYLES = [
  { label: 'Bridal Muhurtham', note: 'Structured Kanjeevaram fold' },
  { label: 'Madisar', note: 'Traditional 9-yard ceremony' },
  { label: 'Floating Pallu', note: 'Reception & sangeet drape' },
  { label: 'Classic Pleated', note: 'Family & wedding guest' },
];

export default function DrapingStep2() {
  const { drDraft, saveDrapingDraft } = useBooking();
  const { getPublicAvailability } = useSiteConfig();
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
  const [notes, setNotes] = useState(drDraft.notes || '');
  const [availability, setAvailability] = useState(null);
  const [blockErr, setBlockErr] = useState('');

  useEffect(() => {
    let active = true;
    if (!eventDate) {
      setAvailability(null);
      return undefined;
    }
    getPublicAvailability(eventDate).then((res) => {
      if (active) setAvailability(res);
    });
    return () => { active = false; };
  }, [eventDate, getPublicAvailability]);

  const handleSubmit = (e) => {
    e.preventDefault();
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
        `Event date ${eventDate} is unavailable: ${availability.block_reason || 'Fully booked / Studio blackout'}. Please select another date or message us on WhatsApp.`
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
    setBlockErr('');
    saveDrapingDraft({
      eventType,
      drapeStyle,
      eventDate,
      preferredTime,
      muhurthamTime,
      peopleCount: String(Number(peopleCount)),
      notes: [drapeStyle ? `Style: ${drapeStyle}` : '', notes.trim()].filter(Boolean).join(' · '),
    });
    navigate('/booking/draping/step-3');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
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
                  {[
                    ['1', 'Customer', true],
                    ['2', 'Event', true],
                    ['3', 'Venue', false],
                    ['4', 'Review', false],
                  ].map(([num, label, active]) => (
                    <li key={num} className="flex flex-col items-center gap-1">
                      <span className={`w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center ${active ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-muted'}`}>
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
                          onClick={() => setDrapeStyle(st.label)}
                          className={`p-3 rounded-lg border text-left transition-all ${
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
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  {blockErr && (
                    <div id="dr-step2-err" role="alert" className="sm:col-span-2 bg-error-container border border-error rounded p-3.5 text-body-sm text-on-error-container">
                      {blockErr}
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
                      onSelectDate={(iso) => setEventDate(iso)}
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
                      onChange={(e) => setPreferredTime(e.target.value)}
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

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Number of People Requiring Draping *</span>
                  <input
                    id="dr-people-count"
                    type="number"
                    min="1"
                    max="30"
                    step="1"
                    required
                    aria-invalid={blockErr && !isValidSareeQty(peopleCount, 30) ? 'true' : undefined}
                    aria-describedby={blockErr ? 'dr-step2-err' : undefined}
                    value={peopleCount}
                    onChange={(e) => setPeopleCount(e.target.value)}
                    placeholder="e.g., 2"
                    className="w-36 min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Additional Requirements</span>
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
                    className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                  >
                    Continue to Venue &amp; Sessions
                  </button>
                </div>
              </form>
            </div>

            <BookingSummarySidebar
              mode="draping"
              liveOverrides={{ eventType, drapeStyle, eventDate, preferredTime, peopleCount }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
