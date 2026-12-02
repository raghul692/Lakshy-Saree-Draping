import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import BackButton from '../../components/common/BackButton';
import usePageMeta from '../../hooks/usePageMeta';

export default function About() {
  usePageMeta({
    title: 'About Mrs. Poonguzhali | Lakshy Saree Draping',
    description: 'Learn about Lakshy Saree Draping, founded by Mrs. Poonguzhali for bespoke saree pre-pleating and bridal draping.',
  });
  return (
    <PublicLayout>
      <div className="py-12 md:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
          <BackButton fallbackTo="/" label="Back" className="self-start -mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="inline-flex items-center gap-4 self-start rounded-lg bg-[#310A1F] px-4 py-3 border-2 border-antique-gold/60 shadow-sm">
                <img
                  src="/assets/logo/lakshy-logo-full.png"
                  alt="Lakshy Saree Draping Official Crest"
                  className="h-16 sm:h-20 w-auto object-contain"
                />
              </div>
              <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text">
                About Lakshy Saree Draping
              </p>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
                Crafted with Respect for Tradition &amp; Poise
              </h1>
              <p className="font-body text-body-lg text-on-surface-muted">
                Founded by Saree Drapist Mrs. Poonguzhali, Lakshy Saree Draping offers dedicated saree pre-pleating and on-site bridal &amp; event draping services designed to help you wear cherished sarees comfortably and effortlessly.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-outline bg-surface-container">
                <img
                  src="/assets/images/about-silk-zari-folds.webp"
                  alt="Fine Indian silk saree fabric folds and zari detailing in boutique daylight"
                  className="w-full h-full object-cover"
                  decoding="async"
                />
              </div>
              <p className="font-body text-body-sm text-on-surface-muted mt-2 text-right">
                Illustrative studio photography — replaceable with owner photo.
              </p>
            </div>
          </div>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-2">
              <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">straighten</span>
              <h2 className="font-headline text-headline-md text-on-surface">Precision Pleating</h2>
              <p className="font-body text-body-md text-on-surface-muted">
                Every saree is measured, pleated, and folded to suit your silhouette and fabric weight—from crisp Kanjeevaram to delicate organza.
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-2">
              <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">schedule</span>
              <h2 className="font-headline text-headline-md text-on-surface">Personal Availability Review</h2>
              <p className="font-body text-body-md text-on-surface-muted">
                We intentionally use a request-based booking model so every Muhurtham, venue, and turnaround schedule is personally verified before confirmation.
              </p>
            </article>
            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-2">
              <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">handshake</span>
              <h2 className="font-headline text-headline-md text-on-surface">Direct Owner Care</h2>
              <p className="font-body text-body-md text-on-surface-muted">
                From your initial enquiry to final handover or venue arrival, you coordinate directly with Lakshy Saree Draping.
              </p>
            </article>
          </section>

          <section className="bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">Ready to Plan Your Occasion?</h2>
              <p className="font-body text-body-md text-on-surface-muted">
                Explore our Pre-Pleating or Bridal &amp; Event Draping services to submit a booking request.
              </p>
            </div>
            <Link
              to="/services"
              className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary shrink-0"
            >
              Explore Services
            </Link>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
