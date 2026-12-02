import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import BackButton from '../../components/common/BackButton';
import usePageMeta from '../../hooks/usePageMeta';
import { useToast } from '../../context/ToastContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { trackEvent } from '../../lib/analytics';

export default function Contact() {
  const { settings } = useSiteConfig();
  usePageMeta({
    title: 'Contact & Studio Location | Lakshy Saree Draping',
    description: 'Reach Mrs. Poonguzhali on WhatsApp or phone for saree pre-pleating and bridal draping enquiries in Chengalpattu and Chennai.',
  });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setTimeout(() => {
      showToast('Enquiry sent! We will respond within 3 business days.');
      navigate('/enquiry-result');
    }, 500);
  };

  return (
    <PublicLayout>
      <div className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          <BackButton fallbackTo="/" label="Back" className="self-start" />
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
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary mt-0.5" aria-hidden="true">call</span>
                <div>
                  <h2 className="font-label text-label-md uppercase text-on-surface-muted">Phone &amp; WhatsApp</h2>
                  <p className="font-mono text-mono-md text-on-surface tabular-nums">{settings.studio_phone || '8946092718'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary mt-0.5" aria-hidden="true">location_on</span>
                <div>
                  <h2 className="font-label text-label-md uppercase text-on-surface-muted">Studio Address &amp; Map</h2>
                  <p className="font-body text-body-md text-on-surface">
                    {settings.studio_address || 'Studio Address: Madurantakam, Chengalpattu District, Tamil Nadu (By Appointment)'}
                  </p>
                  <p className="font-mono text-body-sm text-on-surface-muted mt-1">Map Coordinates: 12.3727, 79.2715</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary mt-0.5" aria-hidden="true">schedule</span>
                <div>
                  <h2 className="font-label text-label-md uppercase text-on-surface-muted">Working Hours</h2>
                  <p className="font-body text-body-md text-on-surface">{settings.working_hours || '9:00 AM – 6:00 PM IST'}</p>
                  <p className="font-body text-body-sm text-on-surface-muted mt-1">
                    Early-morning bridal Muhurtham appointments available by appointment outside regular studio hours. Weekly off day: Not decided.
                  </p>
                </div>
              </div>

              <div className="rounded overflow-hidden border border-outline bg-surface-container">
                <iframe
                  title="Lakshy Saree Draping Location Map (12.3727, 79.2715)"
                  src="https://maps.google.com/maps?q=12.3727,79.2715&z=15&output=embed"
                  className="w-full h-44 border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div className="px-3 py-2 border-t border-outline bg-surface flex items-center justify-between gap-2">
                  <span className="font-mono text-body-sm text-on-surface-muted">12.3727, 79.2715</span>
                  <a
                    href="https://maps.google.com/?q=12.3727,79.2715"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-label text-label-sm text-primary hover:underline"
                  >
                    Open in Google Maps
                  </a>
                </div>
              </div>

              <div className="pt-3 border-t border-outline flex flex-col gap-3">
                <a
                  href="https://wa.me/918946092718?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20have%20an%20enquiry."
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_cta_click', { source_page: 'contact' })}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-success text-on-success font-label text-label-lg hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
                  <span>Message on WhatsApp</span>
                </a>
                <a
                  href="tel:+918946092718"
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">call</span>
                  <span>Call 8946092718</span>
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-surface border border-outline rounded-lg p-6 md:p-8">
            <h2 className="font-headline text-headline-md text-on-surface mb-2">Send a General Enquiry</h2>
            <p className="font-body text-body-sm text-on-surface-muted mb-6">
              For service bookings, please use our dedicated{' '}
              <Link to="/booking/pre-pleating/step-1" className="text-primary underline">Pre-Pleating</Link> or{' '}
              <Link to="/booking/draping" className="text-primary underline">Bridal &amp; Event Draping</Link> forms.
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Your Name *</span>
                <input
                  type="text"
                  required
                  placeholder="Enter your name"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Mobile Number *</span>
                <div className="flex items-center">
                  <span className="inline-flex items-center min-h-[44px] px-3 rounded-l border border-r-0 border-outline-strong bg-surface-container text-on-surface font-mono text-mono-md">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    placeholder="98765 43210"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-r bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Message *</span>
                <textarea
                  rows={4}
                  required
                  placeholder="How can we assist you?"
                  className="w-full px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <p className="font-body text-body-sm text-on-surface-muted flex items-center gap-1.5">
                <span className="material-symbols-outlined text-antique-gold-text text-body-lg" aria-hidden="true">lock</span>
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
