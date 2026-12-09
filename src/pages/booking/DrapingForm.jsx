import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import SlotAvailabilityPreview from '../../components/booking/SlotAvailabilityPreview';
import TurnstileWidget from '../../components/common/TurnstileWidget';
import {
  focusFieldById,
  getTodayIST,
  isValidBookingPhone,
  isValidEmail,
  isValidSareeQty,
} from '../../lib/validation';

const DRAPE_STYLES = [
  { label: 'Bridal Muhurtham', note: 'Structured Kanjeevaram fold' },
  { label: 'Madisar', note: 'Traditional 9-yard ceremony' },
  { label: 'Floating Pallu', note: 'Reception & sangeet drape' },
  { label: 'Classic Pleated', note: 'Family & wedding guest' },
];

export default function DrapingForm() {
  const { drDraft, saveDrapingDraft, submitBooking, clearDrapingDraft } = useBooking();
  const { settings, getPublicAvailability } = useSiteConfig();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const today = getTodayIST();
  const [step, setStep] = useState(1);
  const [name, setName] = useState(drDraft?.name || '');
  const [cc, setCc] = useState(drDraft?.cc || '+91');
  const [phone, setPhone] = useState(drDraft?.phone || '');
  const [email, setEmail] = useState(drDraft?.email || '');
  const [contactMethod, setContactMethod] = useState(drDraft?.contactMethod || 'WhatsApp');
  const [eventType, setEventType] = useState(drDraft?.eventType || 'Wedding');
  const [drapeStyle, setDrapeStyle] = useState(drDraft?.drapeStyle || 'Bridal Muhurtham');
  const [people, setPeople] = useState(String(drDraft?.peopleCount || '1'));
  const [sarees, setSarees] = useState(String(drDraft?.sareesCount || '1'));
  const [eventDate, setEventDate] = useState(drDraft?.eventDate || '');
  const [preferredTime, setPreferredTime] = useState(drDraft?.preferredTime || '');
  const [muhurthamTime, setMuhurthamTime] = useState(drDraft?.muhurthamTime || '');
  const [venue, setVenue] = useState(drDraft?.venueName || '');
  const [area, setArea] = useState(drDraft?.venueArea || '');
  const [address, setAddress] = useState(drDraft?.venueAddress || '');
  const [landmark, setLandmark] = useState(drDraft?.venueInstr || '');
  const [sessions, setSessions] = useState(
    Array.isArray(drDraft?.extraSessions) ? drDraft.extraSessions : []
  );
  const [requirements, setRequirements] = useState(drDraft?.notes || '');
  const [consent, setConsent] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [formError, setFormError] = useState('');
  const idempotencyKeyRef = useRef('');
  const submittingRef = useRef(false);

  useEffect(() => {
    let active = true;
    if (!eventDate) {
      setAvailability(null);
      return undefined;
    }
    getPublicAvailability(eventDate).then((res) => {
      if (active) setAvailability(res);
    });
    return () => {
      active = false;
    };
  }, [eventDate, getPublicAvailability]);

  const addSession = () => setSessions((prev) => [...prev, { name: '', date: '', time: '', venue: '' }]);
  const removeSession = (idx) => setSessions((prev) => prev.filter((_, i) => i !== idx));
  const updateSession = (idx, key, val) => {
    setSessions((prev) => prev.map((s, i) => (i === idx ? { ...s, [key]: val } : s)));
  };

  const normalizePhoneDigits = () => {
    const rawDigits = phone.replace(/\D/g, '');
    return cc === '+91' && rawDigits.length === 12 && rawDigits.startsWith('91')
      ? rawDigits.slice(2)
      : rawDigits;
  };

  const validateAndPersistStep = (currentStep) => {
    if (currentStep === 1) {
      if (settings.pause_new_bookings) return false;
      if (!name.trim()) {
        setFormError('Please enter your full name.');
        focusFieldById('df-name');
        return false;
      }
      const digits = normalizePhoneDigits();
      const phoneValid = cc === '+91' ? /^[6-9]\d{9}$/.test(digits) : isValidBookingPhone(digits);
      if (!phoneValid) {
        setFormError('Please enter a valid mobile number (10 digits for +91, or 8–15 digits for international).');
        focusFieldById('df-phone');
        return false;
      }
      if (!isValidEmail(email, { required: false })) {
        setFormError('Please enter a valid email address or leave this field blank.');
        focusFieldById('df-email');
        return false;
      }
      saveDrapingDraft({
        name: name.trim(),
        cc,
        phone: digits,
        email: email.trim(),
        contactMethod,
      });
    } else if (currentStep === 2) {
      if (!isValidSareeQty(people, 30)) {
        setFormError('Please enter a whole number of people requiring draping (1 to 30).');
        focusFieldById('df-people');
        return false;
      }
      if (!isValidSareeQty(sarees, 25)) {
        setFormError('Please enter a whole number of sarees (1 to 25).');
        focusFieldById('df-sarees');
        return false;
      }
      if (!eventDate) {
        setFormError('Please select your event date.');
        focusFieldById('df-event-date');
        return false;
      }
      if (eventDate < today) {
        setFormError(`Event date cannot be earlier than today (${today} IST).`);
        focusFieldById('df-event-date');
        return false;
      }
      if (availability?.is_blocked) {
        setFormError(`Event date ${eventDate} is unavailable: ${availability.block_reason || 'Studio blackout'}. Please choose another date.`);
        focusFieldById('df-event-date');
        return false;
      }
      if (!preferredTime) {
        setFormError('Please enter your preferred draping time.');
        focusFieldById('df-preferred-time');
        return false;
      }
      saveDrapingDraft({
        eventType,
        drapeStyle,
        peopleCount: String(Number(people)),
        sareesCount: String(Number(sarees)),
        eventDate,
        preferredTime,
        muhurthamTime,
      });
    } else if (currentStep === 3) {
      if (!venue.trim()) {
        setFormError('Please enter your venue name.');
        focusFieldById('df-venue');
        return false;
      }
      if (!area.trim()) {
        setFormError('Please enter your venue locality or city.');
        focusFieldById('df-area');
        return false;
      }
      if (!address.trim()) {
        setFormError('Please enter the full venue address.');
        focusFieldById('df-address');
        return false;
      }
      saveDrapingDraft({
        venueName: venue.trim(),
        venueArea: area.trim(),
        venueAddress: address.trim(),
        venueInstr: landmark.trim(),
      });
    } else if (currentStep === 4) {
      const cleanedSessions = [];
      for (let i = 0; i < sessions.length; i += 1) {
        const s = sessions[i];
        const hasAny = Boolean(s.name.trim() || s.date.trim() || s.time.trim() || s.venue.trim());
        if (!hasAny) continue;
        if (!s.name.trim() || !s.date.trim() || !s.venue.trim()) {
          setFormError(`Session ${i + 2} is partially filled. Please provide its event name, date, and venue, or click Remove.`);
          focusFieldById(`df-extra-name-${i}`);
          return false;
        }
        if (s.date < today) {
          setFormError(`Session ${i + 2} date cannot be earlier than today (${today} IST).`);
          focusFieldById(`df-extra-date-${i}`);
          return false;
        }
        cleanedSessions.push({
          name: s.name.trim(),
          date: s.date.trim(),
          time: s.time.trim(),
          venue: s.venue.trim(),
        });
      }
      saveDrapingDraft({
        extraSessions: cleanedSessions,
        notes: requirements.trim(),
      });
    }
    setFormError('');
    return true;
  };

  const goStep = (target) => {
    if (target > step && !validateAndPersistStep(step)) {
      return;
    }
    setFormError('');
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || submittingRef.current || settings.pause_new_bookings) return;
    const digits = normalizePhoneDigits();
    const phoneValid = cc === '+91' ? /^[6-9]\d{9}$/.test(digits) : isValidBookingPhone(digits);
    if (!name.trim() || !phoneValid || !eventDate || eventDate < today) {
      setFormError('Please complete your name, valid mobile number, and future IST event date before submitting.');
      showToast('Please complete required booking details.', 'error');
      return;
    }
    if (!consent) {
      setFormError('Please accept the Privacy Policy and Booking Policy before submitting your request.');
      focusFieldById('df-consent');
      return;
    }
    const validExtraSessions = sessions
      .filter((s) => s.name.trim() && s.date.trim() && s.venue.trim())
      .map((s) => ({
        name: s.name.trim(),
        date: s.date.trim(),
        time: s.time.trim(),
        venue: s.venue.trim(),
      }));

    setFormError('');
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
        service: 'Bridal & Event Draping',
        serviceMode: 'draping',
        serviceShort: `${eventType} Draping`,
        name: name.trim(),
        cc,
        phone: digits,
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
        extraSessions: validExtraSessions,
        notes: [drapeStyle ? `Style: ${drapeStyle}` : '', requirements.trim()].filter(Boolean).join(' · '),
        qtyLabel: `${people || 1} ${Number(people) === 1 ? 'person' : 'people'}`,
        extra: `${eventType} (${drapeStyle}) · ${[venue.trim(), area.trim()].filter(Boolean).join(', ') || 'Venue TBD'}`,
        turnstileToken,
        honeypot,
        idempotencyKey: idempotencyKeyRef.current,
      });
      showToast(`Booking request ${rec.ref} submitted!`, 'success');
      navigate(`/booking/success?service=draping&ref=${encodeURIComponent(rec.ref)}`);
      clearDrapingDraft();
    } catch (err) {
      submittingRef.current = false;
      setSubmitting(false);
      const msg = err?.message || 'Unable to submit draping request. Please check your details.';
      setFormError(msg);
      showToast(msg, 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 bg-surface border-b border-antique-gold/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/services" className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>Back to Services</span>
          </Link>
          <span className="font-display text-title-md sm:text-headline-md text-primary truncate">Lakshy Saree Draping</span>
        </div>
      </header>

      <main id="main-content" className="flex-1 py-8 md:py-12 px-4 sm:px-6">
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

              {settings.pause_new_bookings && (
                <div role="alert" className="bg-warning-container border border-warning rounded-lg p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">pause_circle</span>
                  <p className="font-body text-body-sm text-on-warning-container">
                    <strong>Online Booking Intake Temporarily Paused:</strong>{' '}
                    {settings.maintenance_banner_text || 'Mrs. Poonguzhali is currently handling peak Muhurtham orders. Please message on WhatsApp to enquire about urgent availability.'}
                  </p>
                </div>
              )}

              {formError && step < 5 && (
                <div id="df-step-err" role="alert" className="bg-error-container border border-error rounded-lg p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">error</span>
                  <p className="font-body text-body-sm text-on-error-container">{formError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="bg-surface border border-outline rounded-lg p-4 sm:p-6 md:p-8">
                {step === 1 && (
                  <div className="flex flex-col gap-6">
                    <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">
                      1. Customer Information
                    </h2>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-on-surface">Full Name *</span>
                      <input
                        id="df-name"
                        type="text"
                        required
                        autoComplete="name"
                        aria-invalid={formError && !name.trim() ? 'true' : undefined}
                        aria-describedby={formError ? 'df-step-err' : undefined}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Ananya Krishnan"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-on-surface">Mobile Number *</span>
                      <div className="flex items-center">
                        <select
                          aria-label="Country code"
                          value={cc}
                          onChange={(e) => setCc(e.target.value)}
                          className="min-h-[44px] pl-2.5 pr-8 shrink-0 rounded-l border border-r-0 border-outline-strong bg-surface-container text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                        >
                          <option value="+91">+91 (IN)</option>
                          <option value="+1">+1 (US)</option>
                          <option value="+44">+44 (UK)</option>
                          <option value="+65">+65 (SG)</option>
                          <option value="+971">+971 (AE)</option>
                        </select>
                        <input
                          id="df-phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          required
                          aria-invalid={formError ? 'true' : undefined}
                          aria-describedby={formError ? 'df-step-err' : undefined}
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
                        id="df-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        aria-invalid={formError && !isValidEmail(email, { required: false }) ? 'true' : undefined}
                        aria-describedby={formError ? 'df-step-err' : undefined}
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
                            className={`flex items-center gap-3 p-3.5 rounded border cursor-pointer min-h-[44px] ${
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
                        disabled={Boolean(settings.pause_new_bookings)}
                        onClick={() => goStep(2)}
                        className="min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {settings.pause_new_bookings ? 'Bookings Temporarily Paused' : 'Continue to Event Info'}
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
                            className={`p-3 min-h-[44px] rounded-lg border text-left transition-all ${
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
                          id="df-people"
                          type="number"
                          min="1"
                          max="30"
                          step="1"
                          value={people}
                          onChange={(e) => setPeople(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface">Number of Sarees (1 to 25)</span>
                        <input
                          id="df-sarees"
                          type="number"
                          min="1"
                          max="25"
                          step="1"
                          value={sarees}
                          onChange={(e) => setSarees(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface">Event Date *</span>
                        <input
                          id="df-event-date"
                          type="date"
                          min={today}
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </label>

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
                          id="df-preferred-time"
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
                          id="df-venue"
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
                          id="df-area"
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
                        id="df-address"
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
                              <button
                                type="button"
                                onClick={() => removeSession(idx)}
                                className="min-h-[44px] px-2 inline-flex items-center font-label text-label-sm text-error hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <label className="flex flex-col gap-1">
                                <span className="font-label text-label-sm text-on-surface-muted">Event Name (if adding)</span>
                                <input
                                  id={`df-extra-name-${idx}`}
                                  type="text"
                                  value={s.name}
                                  onChange={(e) => updateSession(idx, 'name', e.target.value)}
                                  placeholder="e.g., Evening Reception"
                                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-body text-body-md"
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="font-label text-label-sm text-on-surface-muted">Event Date</span>
                                <input
                                  id={`df-extra-date-${idx}`}
                                  type="date"
                                  min={today}
                                  value={s.date}
                                  onChange={(e) => updateSession(idx, 'date', e.target.value)}
                                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-mono-md"
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="font-label text-label-sm text-on-surface-muted">Preferred Time</span>
                                <input
                                  type="time"
                                  value={s.time}
                                  onChange={(e) => updateSession(idx, 'time', e.target.value)}
                                  className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-mono text-mono-md"
                                />
                              </label>
                              <label className="flex flex-col gap-1 sm:col-span-3">
                                <span className="font-label text-label-sm text-on-surface-muted">Venue Information</span>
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
                          {name.trim() || 'Not entered'} ({cc} {phone.trim() || 'Not entered'})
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

                    <label className="flex items-start gap-3 p-3.5 rounded border border-outline-strong bg-surface-container-low cursor-pointer min-h-[44px]">
                      <input
                        id="df-consent"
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

                    <TurnstileWidget
                      onToken={setTurnstileToken}
                      honeypot={honeypot}
                      onHoneypotChange={setHoneypot}
                    />

                    {formError && (
                      <div role="alert" className="rounded border border-error bg-error-container p-3.5 text-body-sm text-on-error-container flex flex-col gap-2">
                        <span>{formError}</span>
                        <Link
                          to="/booking/error-recovery?journey=drape"
                          className="font-label text-label-sm text-primary underline min-h-[44px] inline-flex items-center"
                        >
                          Need help? Open Backup Submission Options
                        </Link>
                      </div>
                    )}

                    <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row justify-between gap-3">
                      <button type="button" onClick={() => goStep(4)} className="min-h-[44px] px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg">
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={submitting || Boolean(settings.pause_new_bookings)}
                        className="min-h-[44px] px-7 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-50"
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
                cc,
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
