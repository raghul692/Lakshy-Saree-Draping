import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import TurnstileWidget from '../../components/common/TurnstileWidget';

const DRAPE_STYLES = [
  { label: 'Bridal Muhurtham', note: 'Structured Kanjeevaram fold' },
  { label: 'Madisar', note: 'Traditional 9-yard ceremony' },
  { label: 'Floating Pallu', note: 'Reception & sangeet drape' },
  { label: 'Classic Pleated', note: 'Family & wedding guest' },
];

export default function DrapingForm() {
  const { submitBooking } = useBooking();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [contactMethod, setContactMethod] = useState('WhatsApp');
  const [eventType, setEventType] = useState('Wedding');
  const [drapeStyle, setDrapeStyle] = useState('Bridal Muhurtham');
  const [people, setPeople] = useState('1');
  const [sarees, setSarees] = useState('1');
  const [eventDate, setEventDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [muhurthamTime, setMuhurthamTime] = useState('');
  const [venue, setVenue] = useState('');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [sessions, setSessions] = useState([]);
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [formError, setFormError] = useState('');
  const idempotencyKeyRef = useRef('');

  const addSession = () => setSessions((prev) => [...prev, { name: '', date: '', time: '', venue: '' }]);
  const removeSession = (idx) => setSessions((prev) => prev.filter((_, i) => i !== idx));
  const updateSession = (idx, key, val) => {
    setSessions((prev) => prev.map((s, i) => (i === idx ? { ...s, [key]: val } : s)));
  };

  const goStep = (target) => {
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const cleanPhoneDigits = phone.replace(/\D/g, '');
    if (name.trim().length < 2 || cleanPhoneDigits.length < 8 || !eventDate) {
      setFormError('Please provide your name, a valid mobile number, and an event date before submitting.');
      showToast('Please complete required name, mobile, and event date fields.', 'error');
      return;
    }
    setFormError('');
    setSubmitting(true);
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `dr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
    try {
      const rec = await submitBooking({
        service: 'Bridal & Event Draping',
        serviceMode: 'draping',
        serviceShort: `${eventType} Draping`,
        name: name.trim(),
        cc: '+91',
        phone: phone.trim(),
        email: email.trim(),
        contactMethod,
        eventType,
        drapeStyle,
        peopleCount: Number(people) || 1,
        sareesCount: Number(sarees) || 1,
        date: eventDate,
        time: preferredTime || '06:00 AM',
        preferredTime: preferredTime || '06:00 AM',
        muhurthamTime,
        venueName: venue.trim(),
        venueArea: area.trim(),
        venueAddress: address.trim(),
        venueInstr: landmark.trim(),
        extraSessions: sessions,
        notes: requirements.trim(),
        qtyLabel: `${people || 1} ${Number(people) === 1 ? 'person' : 'people'}`,
        extra: `${eventType} (${drapeStyle}) · ${[venue.trim(), area.trim()].filter(Boolean).join(', ') || 'Venue TBD'}`,
        turnstileToken,
        honeypot,
        idempotencyKey: idempotencyKeyRef.current,
      });
      showToast(`Booking request ${rec.ref} submitted!`, 'success');
      navigate(`/booking/success?service=draping&ref=${encodeURIComponent(rec.ref)}`);
    } catch (err) {
      setSubmitting(false);
      const msg = err?.message || 'Unable to submit draping request. Please check your details.';
      setFormError(msg);
      showToast(msg, 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <header className="sticky top-0 z-40 bg-surface border-b border-antique-gold/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/services" className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>Back to Services</span>
          </Link>
          <span className="font-display text-title-md sm:text-headline-md text-primary truncate">Lakshy Saree Draping</span>
        </div>
      </header>

      <main className="flex-1 py-8 md:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col gap-8">
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-1">
              Bridal &amp; Event Draping Concierge
            </p>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface mb-2">
              Book Bridal &amp; Event Draping
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Share your event schedule, venue details, and multiple sessions if needed. Availability is verified personally before confirmation.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <nav aria-label="Booking progress" className="bg-surface border border-outline rounded-lg p-4">
                <ol className="grid grid-cols-5 gap-2 text-center">
                  {[
                    [1, 'Customer'],
                    [2, 'Event'],
                    [3, 'Venue'],
                    [4, 'Sessions'],
                    [5, 'Review'],
                  ].map(([num, label]) => (
                    <li key={num} className="flex flex-col items-center gap-1">
                      <span
                        className={`w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center ${
                          num <= step ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-muted'
                        }`}
                      >
                        {num}
                      </span>
                      <span
                        className={`font-label text-label-sm hidden sm:inline ${
                          num <= step ? 'text-primary' : 'text-on-surface-muted'
                        }`}
                      >
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
              </nav>

              <form onSubmit={handleSubmit} noValidate className="bg-surface border border-outline rounded-lg p-4 sm:p-6 md:p-8">
                {step === 1 && (
                  <div className="flex flex-col gap-6">
                    <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">
                      1. Customer Information
                    </h2>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-on-surface">Full Name *</span>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Ananya Krishnan"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-on-surface">Mobile Number *</span>
                      <div className="flex items-center">
                        <span className="inline-flex items-center min-h-[44px] px-3 shrink-0 rounded-l border border-r-0 border-outline-strong bg-surface-container text-on-surface font-mono text-mono-md">
                          +91
                        </span>
                        <input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g., 98450 12345"
                          className="flex-1 min-w-0 w-full min-h-[44px] px-3.5 py-2.5 rounded-r bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-on-surface">Email Address (optional)</span>
                      <input
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g., priya.sundar@gmail.com"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </label>
                    <fieldset className="flex flex-col gap-2">
                      <legend className="font-label text-label-md text-on-surface mb-1">Preferred Contact Method *</legend>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {['WhatsApp', 'Phone Call'].map((m) => (
                          <label
                            key={m}
                            className={`flex items-center gap-3 p-3.5 rounded border cursor-pointer ${
                              contactMethod === m
                                ? 'border-primary bg-primary-container/30'
                                : 'border-outline-strong bg-surface-container-low'
                            }`}
                          >
                            <input
                              type="radio"
                              name="dr-contact"
                              value={m}
                              checked={contactMethod === m}
                              onChange={() => setContactMethod(m)}
                              className="text-primary focus:ring-primary"
                            />
                            <span className="font-body text-body-md">{m}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div className="pt-4 border-t border-outline flex justify-end">
                      <button
                        type="button"
                        onClick={() => goStep(2)}
                        className="min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                      >
                        Continue to Event Info
                      </button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="flex flex-col gap-6">
                    <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">
                      2. Event &amp; Draping Style
                    </h2>

                    <div className="flex flex-col gap-2">
                      <span className="font-label text-label-md text-on-surface">Preferred Draping Style</span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {DRAPE_STYLES.map((st) => (
                          <button
                            key={st.label}
                            type="button"
                            onClick={() => setDrapeStyle(st.label)}
                            className={`p-3 rounded-lg border text-left transition-all ${
                              drapeStyle === st.label
                                ? 'border-primary bg-primary-container/35'
                                : 'border-outline bg-silk-warm/40 hover:border-antique-gold'
                            }`}
                          >
                            <span className="font-title text-body-md text-on-surface block">{st.label}</span>
                            <span className="font-body text-body-sm text-on-surface-muted">{st.note}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface">Event Type *</span>
                        <select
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
                        <span className="font-label text-label-md text-on-surface">Number of People Requiring Draping *</span>
                        <input
                          type="number"
                          min="1"
                          max="30"
                          value={people}
                          onChange={(e) => setPeople(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface">Number of Sarees (optional)</span>
                        <input
                          type="number"
                          min="1"
                          max="40"
                          value={sarees}
                          onChange={(e) => setSarees(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface">Event Date *</span>
                        <input
                          type="date"
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface">Preferred Draping Time *</span>
                        <input
                          type="time"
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
                    <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row justify-between gap-3">
                      <button type="button" onClick={() => goStep(1)} className="min-h-[44px] px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg">
                        Back
                      </button>
                      <button type="button" onClick={() => goStep(3)} className="min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary">
                        Continue to Venue
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="flex flex-col gap-6">
                    <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">
                      3. Venue Details
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface">Venue Name *</span>
                        <input
                          type="text"
                          value={venue}
                          onChange={(e) => setVenue(e.target.value)}
                          placeholder="e.g., Kalyana Mandapam or Hotel"
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface">Venue Area / Locality *</span>
                        <input
                          type="text"
                          value={area}
                          onChange={(e) => setArea(e.target.value)}
                          placeholder="e.g., Chengalpattu / Chennai / Kanchipuram"
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </label>
                    </div>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-on-surface">Full Venue Address *</span>
                      <textarea
                        rows={2}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Street address, area, and city"
                        className="w-full px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-on-surface">Landmark / Location Instructions</span>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="e.g., Bridal room number, gate entrance"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </label>
                    <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row justify-between gap-3">
                      <button type="button" onClick={() => goStep(2)} className="min-h-[44px] px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg">
                        Back
                      </button>
                      <button type="button" onClick={() => goStep(4)} className="min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary">
                        Continue to Sessions
                      </button>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
                      <div>
                        <h2 className="font-headline text-headline-md text-on-surface">4. Event Sessions &amp; Notes</h2>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Add extra sessions if you need draping for multiple wedding functions (e.g., Engagement + Muhurtham + Reception).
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

                    {sessions.length > 0 && (
                      <div className="flex flex-col gap-4">
                        {sessions.map((s, idx) => (
                          <div key={idx} className="bg-surface-container-low border border-outline rounded-lg p-5 flex flex-col gap-4">
                            <div className="flex items-center justify-between">
                              <span className="font-label text-label-md text-primary">Session {idx + 2}</span>
                              <button type="button" onClick={() => removeSession(idx)} className="font-label text-label-sm text-error hover:underline">
                                Remove
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <label className="flex flex-col gap-1">
                                <span className="font-label text-label-sm text-on-surface-muted">Event Name</span>
                                <input
                                  type="text"
                                  value={s.name}
                                  onChange={(e) => updateSession(idx, 'name', e.target.value)}
                                  placeholder="e.g., Evening Reception"
                                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-body text-body-md"
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="font-label text-label-sm text-on-surface-muted">Date &amp; Preferred Time</span>
                                <input
                                  type="text"
                                  value={s.dateTime}
                                  onChange={(e) => updateSession(idx, 'dateTime', e.target.value)}
                                  placeholder="e.g., YYYY-MM-DD · 05:30 PM"
                                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-mono-md"
                                />
                              </label>
                              <label className="flex flex-col gap-1 sm:col-span-2">
                                <span className="font-label text-label-sm text-on-surface-muted">Venue</span>
                                <input
                                  type="text"
                                  value={s.venue}
                                  onChange={(e) => updateSession(idx, 'venue', e.target.value)}
                                  placeholder="e.g., Venue name and area"
                                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-body text-body-md"
                                />
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-on-surface">Additional Requirements</span>
                      <textarea
                        rows={3}
                        value={requirements}
                        onChange={(e) => setRequirements(e.target.value)}
                        placeholder="Specific saree styles, pinning needs, or coordination notes"
                        className="w-full px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </label>

                    <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row justify-between gap-3">
                      <button type="button" onClick={() => goStep(3)} className="min-h-[44px] px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg">
                        Back
                      </button>
                      <button type="button" onClick={() => goStep(5)} className="min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary">
                        Review Request
                      </button>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="flex flex-col gap-6">
                    <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">
                      5. Review &amp; Submit Draping Request
                    </h2>
                    <div className="bg-surface-container-low border border-outline rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
                      <div>
                        <span className="font-label uppercase text-on-surface-muted block">Customer</span>
                        <span className="font-body text-body-md text-on-surface">
                          {name.trim() || 'Not entered'} (+91 {phone.trim() || 'Not entered'})
                        </span>
                      </div>
                      <div>
                        <span className="font-label uppercase text-on-surface-muted block">Event &amp; Style</span>
                        <span className="font-body text-body-md text-on-surface">
                          {eventType} · {drapeStyle} · {people || '1'} people
                        </span>
                      </div>
                      <div>
                        <span className="font-label uppercase text-on-surface-muted block">Date &amp; Time</span>
                        <span className="font-mono text-mono-md text-on-surface">
                          {eventDate || 'Not selected'} at {preferredTime || 'Not selected'}
                        </span>
                      </div>
                      <div>
                        <span className="font-label uppercase text-on-surface-muted block">Venue</span>
                        <span className="font-body text-body-md text-on-surface">
                          {area.trim() ? `${venue.trim() || 'Not entered'}, ${area.trim()}` : venue.trim() || 'Not entered'}
                        </span>
                      </div>
                    </div>

                    <div className="bg-warning-container border border-outline rounded p-4 flex items-start gap-3">
                      <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">schedule</span>
                      <p className="font-body text-body-sm text-on-warning-container">
                        Availability is manually verified against our schedule before confirmation. We will contact you directly to confirm your slot.
                      </p>
                    </div>

                    <TurnstileWidget
                      onToken={setTurnstileToken}
                      honeypot={honeypot}
                      onHoneypotChange={setHoneypot}
                    />

                    {formError && (
                      <div role="alert" className="rounded border border-error bg-error-container p-3 text-body-sm text-on-error-container">
                        {formError}
                      </div>
                    )}

                    <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row justify-between gap-3">
                      <button type="button" onClick={() => goStep(4)} className="min-h-[44px] px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg">
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="min-h-[44px] px-7 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                      >
                        {submitting ? 'Confirming your slot...' : 'Submit Draping Request'}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>

            <BookingSummarySidebar
              mode="draping"
              liveOverrides={{
                name,
                cc: '+91',
                phone,
                contactMethod,
                eventType,
                drapeStyle,
                peopleCount: people,
                eventDate,
                preferredTime,
                venueName: venue,
                venueArea: area,
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
