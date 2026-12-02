import React, { Suspense, lazy } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import ZariDivider from '../../components/common/ZariDivider';
import HeroParallax from '../../components/motion/HeroParallax';
import PulseBadge from '../../components/loaders/PulseBadge';
import useRevealOnScroll from '../../hooks/useRevealOnScroll';
import usePageMeta from '../../hooks/usePageMeta';
import JsonLd from '../../components/seo/JsonLd';

const BeforeAfterSlider = lazy(() => import('../../components/common/BeforeAfterSlider'));
const ReviewsSection = lazy(() => import('../../components/reviews/ReviewsSection'));

const JOURNEY_STEPS = [
  {
    num: '01',
    icon: 'inventory_2',
    title: 'Drop Saree',
    badge: 'Studio or Porter',
    desc: 'Hand over your Kanjeevaram, Banarasi, or heirloom silks with custom pleat notes.',
  },
  {
    num: '02',
    icon: 'iron',
    title: 'Steam & Precision Pleat',
    badge: 'Pin-Safe Care',
    desc: 'Gentle steam-setting and tailored shoulder-to-floor pleats matched to your silhouette.',
  },
  {
    num: '03',
    icon: 'redeem',
    title: 'Travel Box-Fold',
    badge: '24–48h Standard · 12h Express',
    desc: 'Crease-controlled box folding designed for effortless suitcase travel and storage.',
  },
  {
    num: '04',
    icon: 'auto_awesome',
    title: '3-Min Ready-to-Wear',
    badge: 'Event-Day Ease',
    desc: 'Step into crisp, balanced pleats in minutes—zero last-minute pinning stress.',
  },
];

const REVIEWS = [
  {
    tag: 'Muhurtham Bride',
    quote:
      '"Mrs. Poonguzhali arrived right on time for my 5:30 AM Muhurtham. My Kanjeevaram pleats stayed crisp and comfortable through the entire wedding ceremony."',
    name: 'Priyadharshini S.',
    meta: 'Chengalpattu',
  },
  {
    tag: 'Trousseau Pre-Pleating',
    quote:
      '"Got 6 trousseau silk sarees pre-pleated and box-folded before travelling. Wearing each saree took less than 3 minutes with zero crease marks."',
    name: 'Nandhini R.',
    meta: 'Kancheepuram',
  },
  {
    tag: 'Family & Reception',
    quote:
      '"Coordinated draping for 8 family members across our engagement and reception. Gentle pin-safe handling on delicate organza and heavy zari silks."',
    name: 'Subhashini K.',
    meta: 'Chennai',
  },
];

const FAQS = [
  {
    q: 'How do I book a service?',
    a: 'Choose either Saree Pre-Pleating or Bridal & Event Draping from our Services page, complete the service-specific request form, and submit. You will receive a unique booking reference immediately.',
    open: true,
  },
  {
    q: 'Is my booking confirmed immediately?',
    a: 'No. Submitting the form creates a booking request. Our team manually reviews date, time, and venue availability and contacts you directly to confirm.',
  },
  {
    q: 'How does saree pre-pleating work?',
    a: 'You specify your saree count, fabric details, drop-off date, and required ready date. Handover can be arranged via customer drop-off and collection or customer-arranged Porter / courier.',
  },
  {
    q: 'Can I request bridal draping for multiple wedding functions?',
    a: 'Yes. Our Bridal & Event Draping form lets you add multiple sessions—such as Engagement, Muhurtham, and Reception—with separate dates, timings, and venues.',
  },
  {
    q: 'How can I contact the business?',
    a: 'You can reach us directly via phone or WhatsApp on our Contact page, or share your booking summary on WhatsApp right after submitting a request.',
  },
];

export default function Home() {
  usePageMeta({
    title: 'Lakshy Saree Draping — Bespoke Pre-Pleating & Bridal Draping',
    description:
      'Bespoke saree pre-pleating, travel box-folding, and signature bridal & wedding draping by Mrs. Poonguzhali across Chengalpattu and Chennai.',
  });
  const navigate = useNavigate();
  const [journeyRef, journeyVisible] = useRevealOnScroll();
  const [sliderRef, sliderVisible] = useRevealOnScroll();
  const [galleryRef, galleryVisible] = useRevealOnScroll();

  return (
    <PublicLayout showMobileCta>
      <JsonLd />
      {/* Asymmetric Editorial Couture Hero */}
      <section className="relative overflow-hidden bg-surface border-b border-antique-gold/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="h-px w-8 bg-antique-gold" aria-hidden="true" />
                <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text">
                  Saree Drapist Mrs. Poonguzhali · Bespoke Atelier
                </p>
                <PulseBadge label="Muhurtham Slots Available" tone="gold" />
              </div>

              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance leading-[1.08]">
                Every Drape Tells a{' '}
                <em className="italic font-medium text-primary">Timeless</em> Story.
              </h1>

              <p className="font-body text-body-lg text-on-surface-muted max-w-prose text-pretty">
                Couture saree pre-pleating and serene on-site bridal &amp; wedding draping crafted for effortless poise on your most cherished mornings.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
                <Link
                  to="/booking/pre-pleating/step-1"
                  className="btn-sheen relative inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 rounded bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-secondary border border-antique-gold/30"
                >
                  <span>Request Pre-Pleating</span>
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
                </Link>
                <Link
                  to="/booking/draping/step-1"
                  className="btn-sheen relative inline-flex items-center justify-center min-h-[48px] px-7 py-3 rounded bg-surface border border-antique-gold text-primary font-label text-label-lg transition-colors duration-state-change hover:bg-silk-warm"
                >
                  Book Bridal &amp; Event Draping
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-5 mt-2 border-t border-outline">
                <div className="min-w-0">
                  <span className="font-mono text-body-md sm:text-title-md text-primary block">24–48h</span>
                  <span className="font-body text-[11px] sm:text-body-sm text-on-surface-muted leading-tight block">Standard Pleating</span>
                </div>
                <div className="min-w-0">
                  <span className="font-mono text-body-md sm:text-title-md text-primary block">12h</span>
                  <span className="font-body text-[11px] sm:text-body-sm text-on-surface-muted leading-tight block">Express Turnaround</span>
                </div>
                <div className="min-w-0">
                  <span className="font-mono text-body-md sm:text-title-md text-primary block">100%</span>
                  <span className="font-body text-[11px] sm:text-body-sm text-on-surface-muted leading-tight block">Pin-Safe Silk Care</span>
                </div>
              </div>
            </div>

            {/* Double-Framed Zari Editorial Portrait with 3D Depth Parallax */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <HeroParallax
                frameSlot={
                  <div className="absolute -inset-3 rounded-lg border border-antique-gold/45 pointer-events-none hidden sm:block" />
                }
                imageSlot={
                  <div className="relative aspect-[4/5] w-full rounded-lg overflow-hidden border border-antique-gold/60 bg-surface-container">
                    <img
                      src="/assets/images/hero-kanjeevaram-drape.webp"
                      alt="Deep plum and antique gold Kanjeevaram silk saree draped on a boutique form"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      decoding="async"
                    />
                  </div>
                }
                badgeSlot={
                  <div className="mt-3 sm:mt-0 sm:absolute sm:bottom-5 sm:-left-6 bg-surface/95 backdrop-blur-sm border border-antique-gold/60 rounded-lg px-4 py-3 flex items-center gap-3 shadow-sm">
                    <span className="material-symbols-outlined text-primary" aria-hidden="true">verified_user</span>
                    <div>
                      <p className="font-label text-label-md text-on-surface">Muhurtham-Ready Atelier</p>
                      <p className="font-body text-body-sm text-on-surface-muted">Personal availability verification</p>
                    </div>
                  </div>
                }
              />
            </div>
          </div>
        </div>
      </section>

      {/* Deep Plum Pin-Safe Guarantee Band */}
      <section className="bg-plum-deep text-on-primary border-b border-antique-gold/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col gap-2">
              <span className="font-label text-label-sm uppercase tracking-[0.2em] text-antique-gold">
                Heirloom Craftsmanship
              </span>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-gold-container">
                Pin-Safe Kanjeevaram &amp; Zari Protection Guarantee
              </h2>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
              {[
                ['verified', 'Zero-Damage Pressing', 'Controlled steam setting tailored to pure silk, tissue, and organza weaves.'],
                ['shield', 'Zari-Safe Pinning', 'Micro-pinning techniques that protect delicate gold zari borders from snags.'],
                ['straighten', 'Bespoke Sizing', 'Shoulder pallu width and waist pleats calibrated to your exact height.'],
              ].map(([icon, title, desc]) => (
                <div key={title} className="border-l border-antique-gold/40 pl-4 flex flex-col gap-1.5">
                  <span className="material-symbols-outlined text-antique-gold text-headline-md" aria-hidden="true">{icon}</span>
                  <h3 className="font-title text-title-md text-on-primary">{title}</h3>
                  <p className="font-body text-body-sm text-on-primary/75">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Two Dedicated Journeys (Warm Silk Band) */}
      <section id="services" className="bg-silk-warm/60 py-16 md:py-24 border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">Our Services</p>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                Two Dedicated Journeys for Your Occasion
              </h2>
            </div>
            <Link to="/services" className="font-label text-label-lg text-primary hover:underline inline-flex items-center gap-1.5">
              <span>Compare All Services</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            <article className="group bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col justify-between gap-6 h-full hover:border-antique-gold transition-all duration-state-change">
              <div className="flex flex-col gap-5">
                <div className="aspect-[16/10] rounded overflow-hidden border border-outline bg-surface-container">
                  <img
                    src="/assets/images/pre-pleating-box-folded.webp"
                    alt="Neatly pre-pleated and box-folded Indian silk sarees arranged for handover"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <header className="border-b border-outline pb-3 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-headline text-headline-md text-on-surface">
                      <Link to="/services/pre-pleating" className="hover:text-primary">Saree Pre-Pleating</Link>
                    </h3>
                    <p className="font-body text-body-sm text-antique-gold-text">Standard 24–48h · Express 12h</p>
                  </div>
                </header>
                <p className="font-body text-body-md text-on-surface-muted">
                  Crisp, ready-to-wear pleats and compact travel box-folding prepared ahead of your celebration—wear any silk saree in under 3 minutes.
                </p>
              </div>
              <footer className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <span className="font-label text-label-md text-on-surface-muted">Pricing: Contact for Quote</span>
                <Link
                  to="/booking/pre-pleating/step-1"
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors duration-state-change"
                >
                  Request Pre-Pleating
                </Link>
              </footer>
            </article>

            <article className="group bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col justify-between gap-6 h-full hover:border-antique-gold transition-all duration-state-change">
              <div className="flex flex-col gap-5">
                <div className="aspect-[16/10] rounded overflow-hidden border border-outline bg-surface-container">
                  <img
                    src="/assets/images/bridal-kanjeevaram-pallu.webp"
                    alt="South Indian bridal Kanjeevaram silk saree pallu with antique gold zari border"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <header className="border-b border-outline pb-3 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-headline text-headline-md text-on-surface">
                      <Link to="/services/bridal-draping" className="hover:text-primary">Bridal &amp; Event Draping</Link>
                    </h3>
                    <p className="font-body text-body-sm text-antique-gold-text">On-Site Muhurtham &amp; Reception</p>
                  </div>
                </header>
                <p className="font-body text-body-md text-on-surface-muted">
                  Calm, punctual on-site draping for brides, bridesmaids, and family functions—supporting multi-session wedding itineraries.
                </p>
              </div>
              <footer className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <span className="font-label text-label-md text-on-surface-muted">Pricing: Contact for Quote</span>
                <Link
                  to="/booking/draping/step-1"
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors duration-state-change"
                >
                  Book Draping
                </Link>
              </footer>
            </article>
          </div>
        </div>
      </section>

      {/* Visual 4-Stage Journey */}
      <section
        id="how-it-works"
        ref={journeyRef}
        className={`bg-surface py-16 md:py-24 border-b border-outline reveal-section ${journeyVisible ? 'is-visible' : ''}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">The Atelier Process</p>
            <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface mb-3">
              From Heirloom Silk to Effortless Drape
            </h2>
            <ZariDivider />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {JOURNEY_STEPS.map((s) => (
              <div key={s.num} className="bg-background border border-outline rounded-lg p-6 flex flex-col gap-3 hover:border-antique-gold transition-colors">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-title-md text-antique-gold-text">{s.num}</span>
                  <span className="material-symbols-outlined text-primary" aria-hidden="true">{s.icon}</span>
                </div>
                <h3 className="font-headline text-headline-md text-on-surface">{s.title}</h3>
                <span className="font-label text-label-sm text-antique-gold-text">{s.badge}</span>
                <p className="font-body text-body-sm text-on-surface-muted">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Before / After Transformation */}
      <section
        ref={sliderRef}
        className={`bg-silk-warm/40 py-16 md:py-24 border-b border-outline reveal-section ${sliderVisible ? 'is-visible' : ''}`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text">
              Precision Transformation
            </p>
            <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
              See the <em className="italic font-medium text-primary">Box-Folded</em> Difference
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Slide to compare raw folded Kanjeevaram silk against our precision pre-pleated and travel-ready box fold. Every pleat stays aligned for your ceremony.
            </p>
            <Link
              to="/booking/pre-pleating/step-1"
              className="self-start min-h-[44px] px-6 py-2.5 inline-flex items-center gap-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
            >
              <span>Schedule Pre-Pleating</span>
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>
          <div className="lg:col-span-7">
            <Suspense fallback={<div className="h-72 rounded-lg bg-surface-container animate-pulse" />}>
              <BeforeAfterSlider />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Staggered Lookbook Portfolio */}
      <section
        ref={galleryRef}
        className={`py-16 md:py-24 bg-surface reveal-section ${galleryVisible ? 'is-visible' : ''}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">Lookbook</p>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                Signature Bridal &amp; Silk Styling
              </h2>
            </div>
            <Link to="/gallery" className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:text-secondary">
              <span>Explore Full Gallery</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            <article
              onClick={() => navigate('/gallery/viewer?item=1')}
              className="md:col-span-5 group relative rounded-lg overflow-hidden border border-outline bg-surface-container cursor-pointer hover:border-antique-gold transition-colors"
            >
              <div className="aspect-[4/5] w-full overflow-hidden">
                <img
                  src="/assets/images/bridal-kanjeevaram-pallu.webp"
                  alt="Illustrative bridal Kanjeevaram silk saree preparation"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="p-5 bg-surface border-t border-outline">
                <span className="font-label text-label-sm uppercase text-antique-gold-text">Bridal Draping</span>
                <p className="font-headline text-headline-md text-on-surface">Kanjeevaram Muhurtham Pallu</p>
              </div>
            </article>

            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <article
                onClick={() => navigate('/gallery/viewer?item=0')}
                className="group rounded-lg overflow-hidden border border-outline bg-surface cursor-pointer hover:border-antique-gold transition-colors flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container">
                  <img
                    src="/assets/images/pre-pleating-box-folded.webp"
                    alt="Illustrative pre-pleated silk sarees arranged for handover"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="p-4 border-t border-outline">
                  <span className="font-label text-label-sm uppercase text-antique-gold-text">Pre-Pleating</span>
                  <p className="font-title text-title-md text-on-surface">Travel Box-Folded Silks</p>
                </div>
              </article>

              <article
                onClick={() => navigate('/gallery/viewer?item=2')}
                className="group rounded-lg overflow-hidden border border-outline bg-surface cursor-pointer hover:border-antique-gold transition-colors flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container">
                  <img
                    src="/assets/images/wedding-guest-silk-collection.webp"
                    alt="Wedding silk saree collection"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="p-4 border-t border-outline">
                  <span className="font-label text-label-sm uppercase text-antique-gold-text">Wedding Guest</span>
                  <p className="font-title text-title-md text-on-surface">Reception &amp; Guest Collection</p>
                </div>
              </article>

              <article
                onClick={() => navigate('/gallery/viewer?item=3')}
                className="sm:col-span-2 group rounded-lg overflow-hidden border border-outline bg-surface cursor-pointer hover:border-antique-gold transition-colors grid grid-cols-1 sm:grid-cols-12 items-center"
              >
                <div className="sm:col-span-6 aspect-[16/10] w-full overflow-hidden bg-surface-container">
                  <img
                    src="/assets/images/traditional-temple-drape.webp"
                    alt="Illustrative traditional South Indian silk saree pleated on boutique form"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="sm:col-span-6 p-5">
                  <span className="font-label text-label-sm uppercase text-antique-gold-text">Traditional Styling</span>
                  <p className="font-headline text-headline-md text-on-surface mt-1">Classic Temple Border Drape</p>
                  <p className="font-body text-body-sm text-on-surface-muted mt-1">
                    Balanced vertical pleats crafted for temple &amp; traditional ceremonies.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Client Reviews & Ratings */}
      <Suspense fallback={<div className="h-64" />}>
        <ReviewsSection />
      </Suspense>

      {/* FAQ Preview */}
      <section className="border-t border-outline bg-surface py-16 md:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">Questions</p>
            <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface">Frequently Asked Questions</h2>
          </div>

          <div className="divide-y divide-outline border-y border-outline">
            {FAQS.map((item) => (
              <details key={item.q} className="group py-4" open={item.open}>
                <summary className="flex items-center justify-between cursor-pointer list-none font-title text-title-md text-on-surface min-h-[44px]">
                  <span>{item.q}</span>
                  <span className="material-symbols-outlined text-primary transition-transform group-open:rotate-180" aria-hidden="true">
                    expand_more
                  </span>
                </summary>
                <p className="font-body text-body-md text-on-surface-muted pt-2">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
