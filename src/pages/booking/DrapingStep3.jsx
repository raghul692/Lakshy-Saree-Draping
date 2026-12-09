import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';

export default function DrapingStep3() {
  const { drDraft, saveDrapingDraft } = useBooking();
  const navigate = useNavigate();

  if (!drDraft?.name) {
    return <Navigate to="/booking/draping/step-1" replace />;
  }

  const [venueName, setVenueName] = useState(drDraft.venueName || '');
  const [venueArea, setVenueArea] = useState(drDraft.venueArea || '');
  const [venueAddress, setVenueAddress] = useState(drDraft.venueAddress || '');
  const [landmark, setLandmark] = useState(drDraft.landmark || '');
  const [venueInstr, setVenueInstr] = useState(drDraft.venueInstr || '');
  const [extraSessions, setExtraSessions] = useState(
    drDraft.extraSessions && drDraft.extraSessions.length
      ? drDraft.extraSessions
      : [{ name: '', date: '', time: '', venue: '' }]
  );

  const addSession = () => setExtraSessions((prev) => [...prev, { name: '', date: '', time: '', venue: '' }]);
  const removeSession = (idx) => setExtraSessions((prev) => prev.filter((_, i) => i !== idx));
  const updateSession = (idx, key, val) => {
    setExtraSessions((prev) => prev.map((s, i) => (i === idx ? { ...s, [key]: val } : s)));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveDrapingDraft({
      venueName: venueName.trim(),
      venueArea: venueArea.trim(),
      venueAddress: venueAddress.trim(),
      landmark: landmark.trim(),
      venueInstr: venueInstr.trim(),
      extraSessions: extraSessions.filter((s) => s.name.trim() || s.venue.trim()),
    });
    navigate('/booking/draping/step-4');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <header className="sticky top-0 z-40 bg-surface border-b border-antique-gold/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/booking/draping/step-2" className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>Back</span>
          </Link>
          <span className="font-display text-headline-md text-primary">Lakshy Saree Draping</span>
        </div>
      </header>

      <main className="flex-1 py-8 md:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col gap-8">
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-1">
              Bridal &amp; Event Concierge · Step 3 of 4
            </p>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface mb-2">
              Venue &amp; Multiple Sessions
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Provide your primary venue address and optionally add extra sessions (such as Engagement, Muhurtham, or Evening Reception).
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <nav aria-label="Booking progress" className="bg-surface border border-outline rounded-lg p-4">
                <ol className="grid grid-cols-4 gap-2 text-center">
                  {[
                    ['1', 'Customer', true],
                    ['2', 'Event', true],
                    ['3', 'Venue', true],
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

              <form onSubmit={handleSubmit} className="bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col gap-6">
                <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">Primary Venue Details</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Venue Name *</span>
                    <input
                      type="text"
                      required
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      placeholder="e.g., Kalyana Mandapam or Hotel Name"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Venue Area *</span>
                    <input
                      type="text"
                      required
                      value={venueArea}
                      onChange={(e) => setVenueArea(e.target.value)}
                      placeholder="e.g., Chengalpattu / Chennai / Kanchipuram"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Full Venue Address *</span>
                  <textarea
                    rows={2}
                    required
                    value={venueAddress}
                    onChange={(e) => setVenueAddress(e.target.value)}
                    placeholder="e.g., Street address, area, city"
                    className="w-full px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Landmark</span>
                    <input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="e.g., Near main junction or temple"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Location Instructions</span>
                    <input
                      type="text"
                      value={venueInstr}
                      onChange={(e) => setVenueInstr(e.target.value)}
                      placeholder="e.g., Bridal room number or floor"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>

                <div className="pt-4 border-t border-outline flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-headline text-headline-md text-on-surface">Additional Event Sessions</h3>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Each session supports its own date, preferred time, and venue.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addSession}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-antique-gold bg-surface text-primary font-label text-label-md hover:bg-surface-container"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
                      <span>Add Another Session</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-4">
                    {extraSessions.map((s, idx) => (
                      <div key={idx} className="bg-surface-container-low border border-outline rounded-lg p-5 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                          <span className="font-label text-label-md text-primary">
                            Session {idx + 2} {idx === 0 ? '(Optional)' : ''}
                          </span>
                          <button type="button" onClick={() => removeSession(idx)} className="font-label text-label-sm text-error hover:underline">
                            Remove
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <label className="flex flex-col gap-1">
                            <span className="font-label text-label-sm text-on-surface-muted">Event Name *</span>
                            <input
                              type="text"
                              value={s.name}
                              onChange={(e) => updateSession(idx, 'name', e.target.value)}
                              placeholder={idx === 0 ? 'e.g., Evening Reception' : 'e.g., Sangeet / Haldi'}
                              className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-body text-body-md"
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="font-label text-label-sm text-on-surface-muted">Event Date *</span>
                            <input
                              type="date"
                              value={s.date}
                              onChange={(e) => updateSession(idx, 'date', e.target.value)}
                              className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-mono-md"
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="font-label text-label-sm text-on-surface-muted">Preferred Time *</span>
                            <input
                              type="time"
                              value={s.time}
                              onChange={(e) => updateSession(idx, 'time', e.target.value)}
                              className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-mono-md"
                            />
                          </label>
                          <label className="flex flex-col gap-1 sm:col-span-3">
                            <span className="font-label text-label-sm text-on-surface-muted">Venue Information *</span>
                            <input
                              type="text"
                              value={s.venue}
                              onChange={(e) => updateSession(idx, 'venue', e.target.value)}
                              placeholder="e.g., Venue name, area, and room instructions"
                              className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-body text-body-md"
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <Link
                    to="/booking/draping/step-2"
                    className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                  >
                    Back
                  </Link>
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                  >
                    Review Draping Request
                  </button>
                </div>
              </form>
            </div>

            <BookingSummarySidebar mode="draping" liveOverrides={{ venueName, venueArea }} />
          </div>
        </div>
      </main>
    </div>
  );
}
