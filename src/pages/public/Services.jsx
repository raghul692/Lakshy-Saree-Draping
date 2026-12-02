import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import BackButton from '../../components/common/BackButton';
import TiltCard from '../../components/motion/TiltCard';
import PriceEstimator from '../../components/services/PriceEstimator';
import usePageMeta from '../../hooks/usePageMeta';

export default function Services() {
  usePageMeta({
    title: 'Services & Price Estimator | Lakshy Saree Draping',
    description: 'Explore bespoke saree pre-pleating, bridal draping, and wedding guest draping packages with our interactive price estimator.',
  });
  return (
    <PublicLayout>
      <section className="py-12 md:py-20 border-b border-outline bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <BackButton fallbackTo="/" label="Back" className="mb-4" />
          <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">Services Catalog</p>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mb-4">
            Tailored Saree Preparation &amp; <em className="italic font-medium text-primary">Couture</em> Draping
          </h1>
          <p className="font-body text-body-lg text-on-surface-muted max-w-2xl">
            Every booking is request-based. Select the service tailored to your occasion to submit your details—pricing and slot availability are confirmed directly by the business owner.
          </p>
        </div>
      </section>

      {/* Turnaround Tiers Comparison */}
      <section className="py-10 bg-silk-warm/60 border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-surface border border-outline rounded-lg p-6 flex items-start gap-4">
            <span className="material-symbols-outlined text-primary text-headline-md shrink-0" aria-hidden="true">schedule</span>
            <div>
              <span className="font-label text-label-sm uppercase text-antique-gold-text">Standard Turnaround</span>
              <h2 className="font-headline text-headline-md text-on-surface">24–48 Hours Pre-Pleating</h2>
              <p className="font-body text-body-sm text-on-surface-muted mt-1">
                Ideal for planned weddings and travel trousseaus. Studio drop-off or customer-arranged Porter/courier. Pricing: Contact for Quote.
              </p>
            </div>
          </div>
          <div className="bg-plum-deep text-on-primary border border-antique-gold/50 rounded-lg p-6 flex items-start gap-4">
            <span className="material-symbols-outlined text-antique-gold text-headline-md shrink-0" aria-hidden="true">bolt</span>
            <div>
              <span className="font-label text-label-sm uppercase text-antique-gold">Priority Turnaround</span>
              <h2 className="font-headline text-headline-md text-gold-container">12-Hour / Same-Day Express</h2>
              <p className="font-body text-body-sm text-on-primary/80 mt-1">
                Urgent last-minute pre-pleating subject to same-day slot availability (express surcharge applies). Pricing: Contact for Quote.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
          {/* Service 1 */}
          <TiltCard className="rounded-lg">
          <section className="group bg-surface border border-outline rounded-lg p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center hover:border-antique-gold transition-colors duration-state-change">
            <div className="lg:col-span-5 aspect-[4/3] rounded overflow-hidden border border-outline bg-surface-container">
              <img
                src="/assets/images/pre-pleating-box-folded.webp"
                alt="Neatly pre-pleated and box-folded traditional silk sarees"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div>
                <h2 className="font-headline text-headline-lg text-on-surface mb-2">
                  <Link to="/services/pre-pleating" className="hover:text-primary">Saree Pre-Pleating</Link>
                </h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  Professional pleating and preparation to make your saree ready for your special occasion. Standard (24–48 hours) and Express (same-day / 12-hour with surcharge) turnaround options.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-silk-warm/50 border border-outline rounded p-4">
                <div>
                  <h3 className="font-label text-label-md uppercase text-on-surface mb-1">What It Involves</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Custom pleat width, neat pallu folding, and careful box-folding for travel or event-day wear.
                  </p>
                </div>
                <div>
                  <h3 className="font-label text-label-md uppercase text-on-surface mb-1">Handover &amp; Pricing</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Studio drop-off/pickup or Porter/courier. Pricing: Contact for Quote.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to="/booking/pre-pleating/step-1"
                  className="btn-sheen relative inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors duration-state-change"
                >
                  Request Pre-Pleating
                </Link>
                <Link
                  to="/services/pre-pleating"
                  className="font-label text-label-md text-primary hover:underline"
                >
                  View Service Details
                </Link>
              </div>
            </div>
          </section>
          </TiltCard>

          {/* Service 2 */}
          <section className="group bg-surface border border-outline rounded-lg p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center hover:border-antique-gold transition-colors duration-state-change">
            <div className="lg:col-span-5 aspect-[4/3] rounded overflow-hidden border border-outline bg-surface-container lg:order-2">
              <img
                src="/assets/images/bridal-kanjeevaram-pallu.webp"
                alt="South Indian bridal Kanjeevaram silk saree pallu with antique gold zari"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="lg:col-span-7 flex flex-col gap-5 lg:order-1">
              <div>
                <h2 className="font-headline text-headline-lg text-on-surface mb-2">
                  <Link to="/services/bridal-draping" className="hover:text-primary">Bridal Saree Draping</Link>
                </h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  Dedicated on-site bridal saree draping for Muhurtham, wedding ceremonies, and bridal portraits. Early-morning Muhurtham appointments available by arrangement.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-silk-warm/50 border border-outline rounded p-4">
                <div>
                  <h3 className="font-label text-label-md uppercase text-on-surface mb-1">What It Involves</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    On-site venue arrival timed to your Muhurtham, tailored bridal pleats, and pin-safe zari protection.
                  </p>
                </div>
                <div>
                  <h3 className="font-label text-label-md uppercase text-on-surface mb-1">Sessions &amp; Pricing</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Supports multiple sessions (e.g., Engagement + Muhurtham). Pricing: Contact for Quote.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to="/booking/draping/step-1"
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors duration-state-change"
                >
                  Book Bridal Draping
                </Link>
                <Link
                  to="/services/bridal-draping"
                  className="font-label text-label-md text-primary hover:underline"
                >
                  View Service Details
                </Link>
              </div>
            </div>
          </section>

          {/* Service 3 */}
          <section className="group bg-surface border border-outline rounded-lg p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center hover:border-antique-gold transition-colors duration-state-change">
            <div className="lg:col-span-5 aspect-[4/3] rounded overflow-hidden border border-outline bg-surface-container">
              <img
                src="/assets/images/wedding-guest-silk-collection.webp"
                alt="Curated wedding silk sarees draped neatly in boutique lighting"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div>
                <h2 className="font-headline text-headline-lg text-on-surface mb-2">
                  <Link to="/services/wedding-event-draping" className="hover:text-primary">Event / Wedding Guest Draping</Link>
                </h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  On-site saree draping for bridesmaids, wedding guests, and reception ceremonies so everyone steps out with neat, comfortable pleats.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-silk-warm/50 border border-outline rounded p-4">
                <div>
                  <h3 className="font-label text-label-md uppercase text-on-surface mb-1">What It Involves</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Group or individual draping at your wedding venue, tailored to each guest's saree fabric.
                  </p>
                </div>
                <div>
                  <h3 className="font-label text-label-md uppercase text-on-surface mb-1">Booking &amp; Pricing</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Share estimated headcount and venue details. Custom group quotes confirmed on enquiry.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to="/booking/draping/step-1"
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors duration-state-change"
                >
                  Book Wedding Guest Draping
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container transition-colors duration-state-change"
                >
                  Request Custom Quote
                </Link>
              </div>
            </div>
          </section>

          {/* Additional Approved Services */}
          <section aria-label="Additional Approved Services" className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col justify-between gap-4 hover:border-antique-gold transition-all duration-state-change hover:-translate-y-0.5">
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm uppercase tracking-wider text-antique-gold-text">Bridal &amp; Event Journey</span>
                <h2 className="font-headline text-headline-md text-on-surface">Family Function Draping</h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  Thoughtful saree styling for engagements, receptions, naming ceremonies, and family celebrations.
                </p>
              </div>
              <div className="pt-3 border-t border-outline flex flex-col gap-2">
                <Link to="/booking/draping/step-1" className="min-h-[44px] inline-flex items-center justify-center px-5 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary">
                  Book Family Draping
                </Link>
              </div>
            </article>

            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col justify-between gap-4 hover:border-antique-gold transition-all duration-state-change hover:-translate-y-0.5">
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm uppercase tracking-wider text-antique-gold-text">Pre-Pleating Journey</span>
                <h2 className="font-headline text-headline-md text-on-surface">Bulk Saree Pre-Pleating</h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  Multi-saree pre-pleating for bridal trousseaus and family weddings. Group quantity terms and quotes are confirmed directly upon enquiry.
                </p>
              </div>
              <div className="pt-3 border-t border-outline flex flex-col gap-2">
                <Link to="/booking/pre-pleating/step-1" className="min-h-[44px] inline-flex items-center justify-center px-5 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary">
                  Request Bulk Pre-Pleating
                </Link>
              </div>
            </article>

            <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col justify-between gap-4 hover:border-antique-gold transition-all duration-state-change hover:-translate-y-0.5">
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm uppercase tracking-wider text-antique-gold-text">Optional Add-On Service</span>
                <h2 className="font-headline text-headline-md text-on-surface">Saree Box Folding</h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  Compact, crease-controlled box folding for suitcase travel and bridal trousseau storage. Available as an add-on with any pre-pleating request.
                </p>
              </div>
              <div className="pt-3 border-t border-outline flex flex-col gap-2">
                <Link to="/contact" className="min-h-[44px] inline-flex items-center justify-center px-5 py-2 rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container">
                  Enquire for Box Folding
                </Link>
              </div>
            </article>
          </section>

          <PriceEstimator />
        </div>
      </section>
    </PublicLayout>
  );
}
