import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import BoutiqueImage from '../../components/common/BoutiqueImage';
import TiltCard from '../../components/motion/TiltCard';
import SareeCategoryGrid from '../../components/common/SareeCategoryGrid';
import usePageMeta from '../../hooks/usePageMeta';
import { useSiteConfig } from '../../context/SiteConfigContext';

const PriceEstimator = lazy(() => import('../../components/services/PriceEstimator'));
const TrousseauBuilder = lazy(() => import('../../components/services/TrousseauBuilder'));
const SlotAvailabilityPreview = lazy(() => import('../../components/booking/SlotAvailabilityPreview'));

export default function Services() {
  usePageMeta({
    title: 'Services & Price Estimator | Lakshy Saree Draping',
    description: 'Explore bespoke saree pre-pleating, bridal draping, and wedding guest draping packages with our interactive price estimator.',
  });
  const { contentBlocks, settings } = useSiteConfig();
  const svcCopy = contentBlocks.services;
  const prePleatRate = Number(settings.pre_pleating_rate ?? 350);
  const bridalRate = Number(settings.bridal_draping_rate ?? 3500);
  const guestRate = Number(settings.additional_drape_rate ?? 1200);
  const expressPpFee = Number(settings.express_pre_pleating_fee ?? 150);

  return (
    <PublicLayout showMobileCta>
      <section className="py-12 md:py-16 border-b border-outline bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-4">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Services' }]} />
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">{svcCopy.eyebrow}</p>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mb-4">
              {svcCopy.heading}
            </h1>
            <p className="font-body text-body-lg text-on-surface-muted max-w-2xl">
              {svcCopy.intro}
            </p>
          </div>
        </div>
      </section>

      {/* Compact Quick-Jump Saree Categories */}
      <SareeCategoryGrid compact />

      {/* Turnaround Tiers Comparison */}
      <section className="py-10 bg-silk-warm/60 border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-surface border border-outline rounded-lg p-6 flex items-start gap-4">
            <span className="material-symbols-outlined text-primary text-headline-md shrink-0" aria-hidden="true">schedule</span>
            <div>
              <span className="font-label text-label-sm uppercase text-antique-gold-text">Standard Turnaround</span>
              <h2 className="font-headline text-headline-md text-on-surface">24–48 Hours Pre-Pleating</h2>
              <p className="font-body text-body-sm text-on-surface-muted mt-1 tabular-nums">
                Ideal for planned weddings and travel trousseaus. Studio drop-off or customer-arranged Porter/courier. From ₹{prePleatRate.toLocaleString('en-IN')} / saree.
              </p>
            </div>
          </div>
          <div className="bg-plum-deep text-on-primary border border-antique-gold/50 rounded-lg p-6 flex items-start gap-4">
            <span className="material-symbols-outlined text-antique-gold text-headline-md shrink-0" aria-hidden="true">bolt</span>
            <div>
              <span className="font-label text-label-sm uppercase text-antique-gold">Priority Turnaround</span>
              <h2 className="font-headline text-headline-md text-gold-container">12-Hour / Same-Day Express</h2>
              <p className="font-body text-body-sm text-on-primary/80 mt-1 tabular-nums">
                Urgent last-minute pre-pleating subject to same-day slot availability (+₹{expressPpFee.toLocaleString('en-IN')} / saree priority care).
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
              <BoutiqueImage
                src="/assets/images/pre-pleating-box-folded.webp"
                srcSet="/assets/images/pre-pleating-box-folded-480w.webp 480w, /assets/images/pre-pleating-box-folded-800w.webp 800w"
                sizes="(max-width: 1023px) 92vw, 480px"
                width={800}
                height={597}
                alt="Neatly pre-pleated and box-folded traditional silk sarees"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                loading="lazy"
              />
            </div>
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div>
                <h2 className="font-headline text-headline-lg text-on-surface mb-2">
                  <Link to="/services/pre-pleating" className="min-h-[44px] inline-flex items-center hover:text-primary">Saree Pre-Pleating</Link>
                </h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  {svcCopy.prePleatingSummary}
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
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Studio drop-off/pickup or Porter/courier. From ₹{prePleatRate.toLocaleString('en-IN')} / saree (trousseau tiers below).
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
                  className="min-h-[44px] px-3 inline-flex items-center font-label text-label-md text-primary hover:underline"
                >
                  View Service Details
                </Link>
              </div>
            </div>
          </section>
          </TiltCard>

          {/* Service 2 */}
          <TiltCard className="rounded-lg">
          <section className="group bg-surface border border-outline rounded-lg p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center hover:border-antique-gold transition-colors duration-state-change">
            <div className="lg:col-span-5 aspect-[4/3] rounded overflow-hidden border border-outline bg-surface-container lg:order-2">
              <BoutiqueImage
                src="/assets/images/bridal-kanjeevaram-pallu.webp"
                srcSet="/assets/images/bridal-kanjeevaram-pallu-480w.webp 480w, /assets/images/bridal-kanjeevaram-pallu-800w.webp 800w"
                sizes="(max-width: 1023px) 92vw, 480px"
                width={800}
                height={597}
                alt="South Indian bridal Kanjeevaram silk saree pallu with antique gold zari"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                loading="lazy"
              />
            </div>
            <div className="lg:col-span-7 flex flex-col gap-5 lg:order-1">
              <div>
                <h2 className="font-headline text-headline-lg text-on-surface mb-2">
                  <Link to="/services/bridal-draping" className="min-h-[44px] inline-flex items-center hover:text-primary">Bridal Saree Draping</Link>
                </h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  {svcCopy.bridalSummary}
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
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Supports Engagement + Muhurtham sessions. From ₹{bridalRate.toLocaleString('en-IN')} / bridal session.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to="/booking/draping/step-1"
                  className="btn-sheen relative inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors duration-state-change"
                >
                  Book Bridal Draping
                </Link>
                <Link
                  to="/services/bridal-draping"
                  className="min-h-[44px] px-3 inline-flex items-center font-label text-label-md text-primary hover:underline"
                >
                  View Service Details
                </Link>
              </div>
            </div>
          </section>
          </TiltCard>

          {/* Service 3 */}
          <TiltCard className="rounded-lg">
          <section className="group bg-surface border border-outline rounded-lg p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center hover:border-antique-gold transition-colors duration-state-change">
            <div className="lg:col-span-5 aspect-[4/3] rounded overflow-hidden border border-outline bg-surface-container">
              <BoutiqueImage
                src="/assets/images/wedding-guest-silk-collection.webp"
                srcSet="/assets/images/wedding-guest-silk-collection-480w.webp 480w, /assets/images/wedding-guest-silk-collection-800w.webp 800w"
                sizes="(max-width: 1023px) 92vw, 480px"
                width={800}
                height={597}
                alt="Curated wedding silk sarees draped neatly in boutique lighting"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                loading="lazy"
              />
            </div>
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div>
                <h2 className="font-headline text-headline-lg text-on-surface mb-2">
                  <Link to="/services/wedding-event-draping" className="min-h-[44px] inline-flex items-center hover:text-primary">Event / Wedding Guest Draping</Link>
                </h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  {svcCopy.eventSummary}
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
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    From ₹{guestRate.toLocaleString('en-IN')} / additional guest drape. Custom group quotes confirmed on enquiry.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to="/booking/draping/step-1"
                  className="btn-sheen relative inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors duration-state-change"
                >
                  Book Wedding Guest Draping
                </Link>
                <Link
                  to="/services/wedding-event-draping"
                  className="min-h-[44px] px-3 inline-flex items-center font-label text-label-md text-primary hover:underline"
                >
                  View Service Details
                </Link>
              </div>
            </div>
          </section>
          </TiltCard>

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

          <Suspense fallback={<div className="h-48 rounded-lg bg-surface-container animate-pulse" />}>
            <PriceEstimator />
            <TrousseauBuilder />
            <SlotAvailabilityPreview />
          </Suspense>
        </div>
      </section>
    </PublicLayout>
  );
}
