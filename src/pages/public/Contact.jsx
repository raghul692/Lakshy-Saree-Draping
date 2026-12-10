import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import usePageMeta from '../../hooks/usePageMeta';
import { useToast } from '../../context/ToastContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { trackEvent, trackFirstPartyEvent } from '../../lib/analytics';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { buildMapsSearchUrl, focusFieldById } from '../../lib/validation';

export default function Contact() {
  const { settings } = useSiteConfig();
  usePageMeta({
    title: 'Contact & Studio Location | Lakshy Saree Draping',
    description: 'Reach Mrs. Poonguzhali on WhatsApp or phone for saree pre-pleating and bridal draping enquiries at our Pallikaranai, Chennai studio.',
  });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [formErr, setFormErr] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ name: false, phone: false, message: false });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const displayPhone = settings.studio_phone || '8946092718';
  const telDigits = String(displayPhone).replace(/\D/g, '') || '8946092718';
  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';
  const studioAddress =
    settings.studio_address || 'No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100';
  const mapsUrl = buildMapsSearchUrl(studioAddress);
  const embedMapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(studioAddress)}&z=15&output=embed`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const rawDigits = phone.replace(/\D/g, '');
    const digits = rawDigits.length === 12 && rawDigits.startsWith('91') ? rawDigits.slice(2) : rawDigits;
    const nameBad = name.trim().length < 2;
    const phoneBad = !/^[6-9]\d{9}$/.test(digits);
    const msgBad = message.trim().length < 5;
    if (nameBad || phoneBad || msgBad) {
      setFieldErrors({ name: nameBad, phone: phoneBad, message: msgBad });
      setFormErr(
        nameBad
          ? 'Please enter your name (at least 2 characters).'
          : phoneBad
          ? 'Please enter a valid 10-digit Indian mobile number.'
          : 'Please enter your enquiry message (at least 5 characters).'
      );
      focusFieldById(nameBad ? 'contact-name' : phoneBad ? 'contact-phone' : 'contact-message');
      return;
    }
    setFieldErrors({ name: false, phone: false, message: false });
    setFormErr('');
    setSubmitting(true);

    try {
      if (isSupabaseConfigured) {
        const supabase = await getSupabase();
        if (supabase) {
          const { data, error } = await supabase.functions.invoke('booking-notify', {
            body: {
              type: 'general_enquiry',
              name: name.trim(),
              phone: digits,
              extra: message.trim(),
              idempotencyKey: `enq_${digits}_${Date.now()}`,
            },
          });
          if (error || !data?.ok) {
            let errMsg = data?.error;
            if (!errMsg && error?.context && typeof error.context.json === 'function') {
              const errJson = await error.context.json().catch(() => null);
              errMsg = errJson?.error;
            }
            throw new Error(errMsg || 'Could not deliver your enquiry via email right now.');
          }
        }
      }
      trackEvent('enquiry_submitted', { source: 'contact_page' });
      trackFirstPartyEvent('enquiry_submitted', { source: 'contact_page' }, 'contact');
      showToast('Enquiry sent! We will respond within 3 business days.', 'success');
      navigate('/enquiry-result');
    } catch (err) {
      setSubmitting(false);
      const msg = err?.message || 'Could not send enquiry right now.';
      setFormErr(`${msg} Your message below has been preserved — please retry or message us directly on WhatsApp.`);
      showToast(msg, 'error');
    }
  };

  return (
    <PublicLayout showMobileCta>
      <div className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Contact' }]} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div>
              <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text mb-2">
                Saree Drapist Mrs. Poonguzhali
              </p>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mb-3">Contact Us</h1>
              <p className="font-body text-body-md text-on-surface-muted">
                Have a question before submitting a booking request, or need to request a change to an existing booking? Enquiries are acknowledged within 3 business days.
              </p>
            </div>

            <div className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-5">
              <div className="flex flex-col divide-y divide-outline/60">
                <div className="flex items-start gap-3.5 pb-4">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-plum-deep/[0.06] border border-antique-gold/30 flex items-center justify-center text-plum-deep">
                    <span className="material-symbols-outlined w-5 h-5 shrink-0 flex items-center justify-center text-[20px] leading-none" aria-hidden="true">call</span>
                  </div>
                  <div className="min-w-0 flex-1 break-words">
                    <h2 className="font-label text-label-md uppercase text-on-surface-muted">Phone &amp; WhatsApp</h2>
                    <p className="font-mono text-mono-md text-on-surface tabular-nums mt-0.5">
                      <a href={`tel:+91${telDigits}`} className="hover:text-primary hover:underline">
                        {displayPhone}
                      </a>
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5 py-4">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-plum-deep/[0.06] border border-antique-gold/30 flex items-center justify-center text-plum-deep">
                    <span className="material-symbols-outlined w-5 h-5 shrink-0 flex items-center justify-center text-[20px] leading-none" aria-hidden="true">location_on</span>
                  </div>
                  <div className="min-w-0 flex-1 break-words">
                    <h2 className="font-label text-label-md uppercase text-on-surface-muted">Studio Address &amp; Map</h2>
                    <p className="font-body text-body-md text-on-surface mt-0.5">
                      {studioAddress}
                    </p>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center min-h-[44px] font-label text-label-sm text-primary hover:underline mt-0.5"
                    >
                      By Appointment • Open in Google Maps ↗
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3.5 pt-4">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-plum-deep/[0.06] border border-antique-gold/30 flex items-center justify-center text-plum-deep">
                    <span className="material-symbols-outlined w-5 h-5 shrink-0 flex items-center justify-center text-[20px] leading-none" aria-hidden="true">schedule</span>
                  </div>
                  <div className="min-w-0 flex-1 break-words">
                    <h2 className="font-label text-label-md uppercase text-on-surface-muted">Working Hours</h2>
                    <p className="font-body text-body-md text-on-surface mt-0.5">{settings.working_hours || '9:00 AM – 6:00 PM IST'}</p>
                    <p className="font-body text-body-sm text-on-surface-muted mt-1">
                      Early-morning bridal Muhurtham appointments are available by prior arrangement outside regular studio hours. Open all week by appointment.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded overflow-hidden border border-outline bg-surface-container">
                <iframe
                  title="Lakshy Saree Draping Studio Map — Pallikaranai, Chennai"
                  src={embedMapUrl}
                  className="w-full h-44 border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div className="px-3 py-1.5 border-t border-outline bg-surface flex items-center justify-between gap-2">
                  <span className="font-mono text-body-sm text-on-surface-muted truncate">Pallikaranai, Chennai - 600100</span>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center font-label text-label-sm text-primary hover:underline shrink-0"
                  >
                    Open in Google Maps
                  </a>
                </div>
              </div>

              <div className="pt-3 border-t border-outline flex flex-col gap-3">
                <a
                  href={`https://wa.me/${waNum}?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20have%20an%20enquiry.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_cta_click', { source_page: 'contact' })}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-success text-on-success font-label text-label-lg hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">chat</span>
                  <span>Message on WhatsApp</span>
                </a>
                <a
                  href={`tel:+91${telDigits}`}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">call</span>
                  <span>Call {displayPhone}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-surface border border-outline rounded-lg p-6 md:p-8">
            <h2 className="font-headline text-headline-md text-on-surface mb-2">Send a General Enquiry</h2>
            <p className="font-body text-body-sm text-on-surface-muted mb-6">
              For service bookings, please use our dedicated{' '}
              <Link to="/booking/pre-pleating/step-1" className="text-primary underline">Pre-Pleating</Link> or{' '}
              <Link to="/booking/draping/step-1" className="text-primary underline">Bridal &amp; Event Draping</Link> forms.
            </p>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              {formErr && (
                <div id="contact-form-err" role="alert" className="bg-error-container border border-error rounded-lg p-3.5 text-body-sm text-on-error-container">
                  {formErr}
                </div>
              )}
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Your Name *</span>
                <input
                  id="contact-name"
                  type="text"
                  required
                  autoComplete="name"
                  aria-invalid={fieldErrors.name ? 'true' : undefined}
                  aria-describedby={formErr ? 'contact-form-err' : undefined}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((p) => ({ ...p, name: false }));
                      setFormErr('');
                    }
                  }}
                  placeholder="e.g., Priya Sundar"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-phone" className="font-label text-label-md text-on-surface">Mobile Number *</label>
                <div className="flex items-center">
                  <span className="inline-flex items-center min-h-[44px] px-3 rounded-l border border-r-0 border-outline-strong bg-surface-container text-on-surface font-mono text-mono-md">
                    +91
                  </span>
                  <input
                    id="contact-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    aria-invalid={fieldErrors.phone ? 'true' : undefined}
                    aria-describedby={formErr ? 'contact-form-err' : undefined}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (fieldErrors.phone) {
                        setFieldErrors((p) => ({ ...p, phone: false }));
                        setFormErr('');
                      }
                    }}
                    placeholder="e.g., 98765 43210"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-r bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Message *</span>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  aria-invalid={fieldErrors.message ? 'true' : undefined}
                  aria-describedby={formErr ? 'contact-form-err' : undefined}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (fieldErrors.message) {
                      setFieldErrors((p) => ({ ...p, message: false }));
                      setFormErr('');
                    }
                  }}
                  placeholder="Share your event date, saree count, or question..."
                  className="w-full px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <p className="font-body text-body-sm text-on-surface-muted flex items-center gap-1.5">
                <span className="material-symbols-outlined text-antique-gold-text text-body-lg shrink-0" aria-hidden="true">lock</span>
                <span>Your contact details are used solely to respond to your enquiry.</span>
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary w-fit"
              >
                {submitting ? 'Sending Enquiry...' : 'Send Enquiry'}
              </button>
            </form>
          </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
