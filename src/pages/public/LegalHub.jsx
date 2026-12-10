import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import usePageMeta from '../../hooks/usePageMeta';
import { useSiteConfig } from '../../context/SiteConfigContext';

const LEGAL_DOCS = {
  'privacy-policy': {
    title: 'Privacy Policy',
    eyebrow: 'Customer Data & Consent',
    updated: 'Updated December 2026 · Lakshy Saree Draping',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'When you submit a Pre-Pleating, Bridal Draping, or Contact enquiry, we collect your name, mobile number, optional email address, preferred contact method, event/handover dates, saree fabric notes, and venue details solely to coordinate your draping service.',
      },
      {
        heading: '2. How Your Details Are Used',
        body: 'Your contact details are used exclusively for availability verification, Muhurtham scheduling, pre-pleating handover updates, and WhatsApp/email concierge communication. We never sell or share client data with third-party advertisers.',
      },
      {
        heading: '3. Public Booking Pass & Tracking Privacy',
        body: 'Our Track Booking lookup and Shareable Bridal Pass (/share/:ref) expose only non-sensitive schedule details (reference ID, status, date, time slot, and saree count)—never your phone number, email, or home address.',
      },
      {
        heading: '4. Data Retention & Deletion Requests',
        body: 'To update or delete your booking contact details, message Lakshy Saree Draping at +91 8946092718 with your Booking Reference ID.',
      },
    ],
  },
  'terms-conditions': {
    title: 'Terms & Conditions',
    eyebrow: 'Booking & Service Terms',
    updated: 'Effective December 2026 · Lakshy Saree Draping',
    sections: [
      {
        heading: '1. Request-Based Slot Confirmation',
        body: 'Submitting a Pre-Pleating or Bridal & Event Draping form logs a request with status "New". Slots are locked only after Mrs. Poonguzhali personally verifies Muhurtham timing, travel feasibility, and studio capacity.',
      },
      {
        heading: '2. Transparent Pricing & Quotes',
        body: 'Online calculators provide transparent estimates based on saree count, zari complexity, and turnaround speed. Final pricing is confirmed after inspecting fabric weight, border stiffness, and venue schedule.',
      },
      {
        heading: '3. Heirloom Silk & Zero-Damage Care Guarantee',
        body: 'Every Kanjeevaram, Banarasi, tissue, and organza saree is handled with controlled steam-setting and concealed micro-pinning techniques designed to protect delicate gold zari borders and handloom weaves.',
      },
      {
        heading: '4. Handover & Venue Logistics',
        body: 'Pre-pleating handover is arranged via studio drop-off/collection at No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100 or customer-arranged Porter/courier. For on-site bridal draping, please ensure blouse, petticoat, and safety-pin readiness 15 minutes prior to the slot.',
      },
    ],
  },
  'cancellation-policy': {
    title: 'Advance, Cancellation & Rescheduling Policy',
    eyebrow: 'Bridal Slot Protection',
    updated: 'Effective December 2026 · Lakshy Saree Draping',
    sections: [
      {
        heading: '1. Token Advance & Slot Locking',
        body: 'Peak Muhurtham dates and multi-saree bridal bookings are reserved upon mutual confirmation and any agreed token advance (settled via UPI or cash). Unconfirmed requests do not block other brides indefinitely.',
      },
      {
        heading: '2. Muhurtham Date Rescheduling',
        body: 'If your wedding or reception date shifts, inform us at least 7 days in advance via WhatsApp (+91 8946092718) with your Booking Reference ID. We gladly transfer your booking and advance to the new date subject to slot availability.',
      },
      {
        heading: '3. Cancellations & Pre-Pleating Turnaround',
        body: 'For on-site bridal draping cancelled 7+ days before the event, advances are eligible for credit toward future draping or pre-pleating within 6 months. Once pre-pleating work has begun on submitted sarees, standard preparation charges apply.',
      },
      {
        heading: '4. Emergency & Last-Minute Adjustments',
        body: 'We understand wedding mornings can shift by 15–30 minutes. Please notify Mrs. Poonguzhali as early as possible so venue arrival and bridesmaid coordination remain calm and punctual.',
      },
    ],
  },
};

const TABS = [
  { id: 'privacy-policy', label: 'Privacy Policy', to: '/legal/privacy-policy', icon: 'lock' },
  { id: 'terms-conditions', label: 'Terms & Conditions', to: '/legal/terms-conditions', icon: 'receipt_long' },
  { id: 'cancellation-policy', label: 'Advance & Cancellation', to: '/legal/cancellation-policy', icon: 'event_available' },
];

export default function LegalHub({ activeDoc = 'terms-conditions' }) {
  const { settings } = useSiteConfig();
  const displayPhone = settings.studio_phone || '8946092718';
  const studioAddress =
    settings.studio_address || 'No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100';
  const doc = LEGAL_DOCS[activeDoc] || LEGAL_DOCS['terms-conditions'];

  usePageMeta({
    title: `${doc.title} | Lakshy Saree Draping`,
    description: `${doc.title} for Lakshy Saree Draping — clear South Indian bridal booking, silk care, advance, and privacy policies.`,
  });

  const hydrateBody = (text) =>
    text
      .replace(/\+91 8946092718/g, `+91 ${displayPhone}`)
      .replace('No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100', studioAddress);

  return (
    <PublicLayout>
      <div className="py-12 md:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto flex flex-col gap-6">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Legal Hub' }, { label: doc.title }]} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-4 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-3">
            <span className="font-label text-[11px] uppercase tracking-[0.18em] text-antique-gold-text">
              Boutique Policies
            </span>
            <nav aria-label="Legal Documents" className="flex flex-col gap-1.5">
              {TABS.map((t) => {
                const isActive = t.id === activeDoc;
                return (
                  <Link
                    key={t.id}
                    to={t.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-md flex items-center gap-2.5 font-label text-label-md transition-colors ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-muted hover:bg-surface-container hover:text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{t.icon}</span>
                    <span>{t.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-outline text-body-sm text-on-surface-muted">
              Questions about a Muhurtham booking?{' '}
              <Link to="/contact" className="text-primary underline font-medium">
                Contact Studio
              </Link>
            </div>
          </aside>

          {/* Document Body */}
          <article className="lg:col-span-8 bg-surface border border-antique-gold/45 rounded-lg p-6 md:p-10 flex flex-col gap-6 shadow-xs">
            <div className="border-b border-outline pb-4">
              <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text mb-1">
                {doc.eyebrow}
              </p>
              <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                {doc.title}
              </h1>
              <p className="font-body text-body-sm text-on-surface-muted mt-1">{doc.updated}</p>
            </div>

            {doc.sections.map((sec) => (
              <section key={sec.heading} className="flex flex-col gap-2">
                <h2 className="font-headline text-headline-md text-on-surface">{sec.heading}</h2>
                <p className="font-body text-body-md text-on-surface-muted leading-relaxed">{hydrateBody(sec.body)}</p>
              </section>
            ))}
          </article>
        </div>
      </div>
    </PublicLayout>
  );
}
