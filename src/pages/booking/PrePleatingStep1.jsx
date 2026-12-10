import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import TopProgressBar from '../../components/loaders/TopProgressBar';
import { trackFirstPartyEvent } from '../../lib/analytics';
import { focusFieldById, isValidBookingPhone, isValidEmail } from '../../lib/validation';

export default function PrePleatingStep1() {
  const { ppDraft, savePrePleatingDraft } = useBooking();
  const { settings } = useSiteConfig();
  const navigate = useNavigate();

  useEffect(() => {
    trackFirstPartyEvent('booking_started', { mode: 'pre-pleating', step: '1' }, 'pre-pleating');
  }, []);

  const [name, setName] = useState(ppDraft.name || '');
  const [cc, setCc] = useState(ppDraft.cc || '+91');
  const [phone, setPhone] = useState(ppDraft.phone || '');
  const [email, setEmail] = useState(ppDraft.email || '');
  const [contactMethod, setContactMethod] = useState(ppDraft.contactMethod || 'WhatsApp');
  const [errors, setErrors] = useState({ banner: false, name: false, phone: false, email: false });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (settings.pause_new_bookings) return;
    const rawDigits = phone.replace(/\D/g, '');
    const digits = cc === '+91' && rawDigits.length === 12 && rawDigits.startsWith('91') ? rawDigits.slice(2) : rawDigits;
    const phoneValid = cc === '+91' ? /^[6-9]\d{9}$/.test(digits) : isValidBookingPhone(digits);
    const nameValid = Boolean(name.trim());
    const emailValid = isValidEmail(email, { required: false });
    const valid = nameValid && phoneValid && emailValid;
    setErrors({ banner: !valid, name: !nameValid, phone: !phoneValid, email: !emailValid });
    if (!valid) {
      focusFieldById(!nameValid ? 'pp-name' : !phoneValid ? 'pp-phone' : 'pp-email');
      return;
    }
    trackFirstPartyEvent('booking_step_completed', { mode: 'pre-pleating', step: '1' }, 'pre-pleating');
    savePrePleatingDraft({
      name: name.trim(),
      cc,
      phone: digits,
      email: email.trim(),
      contactMethod,
    });
    navigate('/booking/pre-pleating/step-2');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 bg-surface border-b border-antique-gold/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/services'))}
            className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>Back</span>
          </button>
          <span className="font-display text-title-md sm:text-headline-md text-primary truncate">Lakshy Saree Draping</span>
        </div>
      </header>

      <main id="main-content" className="flex-1 py-8 md:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col gap-8">
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-1">
              Pre-Pleating Concierge · Step 1 of 4
            </p>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface mb-2">
              Book Saree Pre-Pleating
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Share your contact details so our team can reach out once we review your saree schedule.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <nav aria-label="Booking progress" className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-3">
                <TopProgressBar progress={25} />
                <ol className="grid grid-cols-4 gap-2 text-center">
                  {[
                    ['1', 'Customer', true],
                    ['2', 'Sarees', false],
                    ['3', 'Schedule', false],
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

              {settings.pause_new_bookings && (
                <div role="alert" className="bg-warning-container border border-warning rounded-lg p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-warning shrink-0" aria-hidden="true">pause_circle</span>
                  <p className="font-body text-body-sm text-on-warning-container">
                    <strong>Online Booking Intake Temporarily Paused:</strong>{' '}
                    {settings.maintenance_banner_text || 'Mrs. Poonguzhali is currently handling peak Muhurtham orders. Please message on WhatsApp to enquire about urgent availability.'}
                  </p>
                </div>
              )}

              {errors.banner && (
                <div role="alert" className="bg-error-container border border-error rounded-lg p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">error</span>
                  <p className="font-body text-body-sm text-on-error-container">
                    Please enter your full name, a valid mobile number{errors.email ? ', and a valid email address' : ''}.
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col gap-6">
                <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">Customer Details</h2>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Full Name *</span>
                  <input
                    id="pp-name"
                    type="text"
                    required
                    autoComplete="name"
                    aria-invalid={errors.name ? 'true' : undefined}
                    aria-describedby={errors.name ? 'pp-name-err' : undefined}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: false }));
                    }}
                    placeholder="e.g., Meera Sundaram"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  {errors.name && (
                    <span id="pp-name-err" className="font-body text-body-sm text-error">
                      Please enter your full name.
                    </span>
                  )}
                </label>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="pp-phone" className="font-label text-label-md text-on-surface">
                    Mobile Number *
                  </label>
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
                      id="pp-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      aria-invalid={errors.phone ? 'true' : undefined}
                      aria-describedby={errors.phone ? 'pp-phone-hint pp-phone-err' : 'pp-phone-hint'}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: false }));
                      }}
                      placeholder="e.g., 98765 43210"
                      className="flex-1 min-w-0 w-full min-h-[44px] px-3.5 py-2.5 rounded-r bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <span id="pp-phone-hint" className="font-body text-body-sm text-on-surface-muted">
                    Default +91 requires a valid 10-digit Indian mobile number; international numbers accept 8 to 15 digits.
                  </span>
                  {errors.phone && (
                    <span id="pp-phone-err" className="font-body text-body-sm text-error">
                      Please enter a valid mobile number (10 digits for +91, or 8 to 15 digits for international).
                    </span>
                  )}
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Email Address (optional)</span>
                  <input
                    id="pp-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    aria-invalid={errors.email ? 'true' : undefined}
                    aria-describedby={errors.email ? 'pp-email-err' : undefined}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: false }));
                    }}
                    placeholder="e.g., priya.sundar@gmail.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  {errors.email && (
                    <span id="pp-email-err" className="font-body text-body-sm text-error">
                      Please enter a valid email address or leave this field blank.
                    </span>
                  )}
                </label>

                <fieldset className="flex flex-col gap-2">
                  <legend className="font-label text-label-md text-on-surface mb-1">Preferred Contact Method *</legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {['WhatsApp', 'Phone Call'].map((method) => (
                      <label
                        key={method}
                        className={`flex items-center gap-3 p-3.5 rounded border cursor-pointer min-h-[44px] ${
                          contactMethod === method
                            ? 'border-primary bg-primary-container/30'
                            : 'border-outline-strong bg-surface-container-low'
                        }`}
                      >
                        <input
                          type="radio"
                          name="contact-method"
                          value={method}
                          checked={contactMethod === method}
                          onChange={() => setContactMethod(method)}
                          className="text-primary focus:ring-primary"
                        />
                        <span className="font-body text-body-md text-on-surface">{method}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <Link
                    to="/services"
                    className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                  >
                    Back to Services
                  </Link>
                  <button
                    type="submit"
                    disabled={Boolean(settings.pause_new_bookings)}
                    className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {settings.pause_new_bookings ? 'Bookings Temporarily Paused' : 'Continue to Saree Details'}
                  </button>
                </div>
              </form>
            </div>

            <BookingSummarySidebar
              mode="pre-pleating"
              liveOverrides={{ name, cc, phone, contactMethod }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
