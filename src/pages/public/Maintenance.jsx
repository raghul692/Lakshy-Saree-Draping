import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import { useSiteConfig } from '../../context/SiteConfigContext';
import usePageMeta from '../../hooks/usePageMeta';

export default function Maintenance() {
  usePageMeta({
    title: 'Peak Muhurtham Schedule & Waitlist | Lakshy Saree Draping',
    description: 'Online intake is temporarily paused during peak Muhurtham hours. Join our priority WhatsApp waitlist.',
  });

  const { settings } = useSiteConfig();
  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';
  const waHref = `https://wa.me/${waNum}?text=${encodeURIComponent(
    'Namaste Mrs. Poonguzhali! I saw the peak Muhurtham waitlist notice and would like to check priority slot availability for my event.'
  )}`;

  return (
    <PublicLayout>
      <section className="py-14 md:py-24 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto bg-surface border border-antique-gold/60 rounded-lg p-7 sm:p-12 text-center flex flex-col items-center gap-5 shadow-xs">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gold-container text-on-gold-container border border-antique-gold/50 font-label text-label-sm uppercase tracking-widest">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">schedule</span>
            <span>Atelier Waitlist Mode</span>
          </span>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
            Peak Muhurtham Preparation in Progress
          </h1>
          <p className="font-body text-body-md text-on-surface-muted max-w-lg">
            {settings.maintenance_banner_text ||
              'Mrs. Poonguzhali is currently fulfilling scheduled bridal Muhurtham & pre-pleating orders. Online form intake is briefly paused to protect turnaround quality.'}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 w-full pt-2">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[46px] px-5 py-3 rounded bg-success text-on-success font-label text-label-lg hover:opacity-90 inline-flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chat</span>
              <span>WhatsApp Priority Enquiry</span>
            </a>
            <Link
              to="/track-booking"
              className="flex-1 min-h-[46px] px-5 py-3 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-lg hover:bg-gold-container/50 inline-flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">track_changes</span>
              <span>Track Existing Booking</span>
            </Link>
          </div>

          <Link to="/gallery" className="min-h-[44px] inline-flex items-center font-label text-label-md text-primary hover:underline pt-1">
            Browse Bridal Lookbook While You Wait →
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
