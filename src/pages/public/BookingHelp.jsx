import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import usePageMeta from '../../hooks/usePageMeta';
import { useSiteConfig } from '../../context/SiteConfigContext';

export default function BookingHelp() {
  usePageMeta({
    title: 'Booking Request Help | Lakshy Saree Draping',
    description: 'How to modify dates, cancel a request, or look up your Lakshy Saree Draping booking reference.',
  });
  const { settings } = useSiteConfig();
  const displayPhone = settings.studio_phone || '8946092718';
  const telDigits = String(displayPhone).replace(/\D/g, '') || '8946092718';
  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';
  const hours = settings.working_hours || '9:00 AM – 6:00 PM IST';

  return (
    <PublicLayout showMobileCta>
      <div className="py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'FAQ', to: '/faq' }, { label: 'Booking Help' }]} />
          <div>
            <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text mb-2">Customer Support</p>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mb-3">
              Booking Request Help
            </h1>
            <p className="font-body text-body-lg text-on-surface-muted">
              Because Lakshy Saree Draping manually verifies every request, changes and questions are handled directly with Mrs. Poonguzhali.
            </p>
          </div>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-2">
              <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">edit_calendar</span>
              <h2 className="font-headline text-headline-md text-on-surface">Need to Change Your Date or Venue?</h2>
              <p className="font-body text-body-md text-on-surface-muted">
                Customers cannot edit submitted requests directly online. Message us on WhatsApp or call {displayPhone} with your Booking Reference (e.g., <span className="font-mono">LSD-2026-0109</span>), and our team will update your record.
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-2">
              <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">event_busy</span>
              <h2 className="font-headline text-headline-md text-on-surface">Requesting a Cancellation</h2>
              <p className="font-body text-body-md text-on-surface-muted">
                Please contact us directly via phone or WhatsApp with your reference ID to cancel a booking request. Review our{' '}
                <Link to="/legal/cancellation-policy" className="text-primary underline">Advance &amp; Cancellation Policy</Link> for full rescheduling details.
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-2">
              <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">receipt_long</span>
              <h2 className="font-headline text-headline-md text-on-surface">Lost or Checking Your Booking Reference?</h2>
              <p className="font-body text-body-md text-on-surface-muted">
                Already have your ID? Check live status on{' '}
                <Link to="/track-booking" className="text-primary underline">Track Your Booking</Link>. Otherwise, share your full name and mobile number on WhatsApp or phone and we will look it up for you.
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-2">
              <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">schedule</span>
              <h2 className="font-headline text-headline-md text-on-surface">Availability &amp; Turnaround</h2>
              <p className="font-body text-body-md text-on-surface-muted">
                Submitting a request does not auto-lock a date. Our team checks studio schedule and venue travel before confirming directly with you.
              </p>
            </article>
          </section>

          <section className="bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">Contact Lakshy Saree Draping</h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Working Hours: {hours} · Enquiries acknowledged within 3 business days.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={`https://wa.me/${waNum}?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20need%20help%20with%20my%20booking%20request.`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 inline-flex items-center gap-2 rounded bg-success text-on-success font-label text-label-md"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
                <span>Message on WhatsApp</span>
              </a>
              <a
                href={`tel:+91${telDigits}`}
                className="min-h-[44px] px-5 inline-flex items-center gap-2 rounded border border-outline-strong bg-surface text-primary font-label text-label-md"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">call</span>
                <span>Call {displayPhone}</span>
              </a>
            </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
