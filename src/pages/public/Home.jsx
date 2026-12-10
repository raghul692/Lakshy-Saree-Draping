import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import ZariDivider from '../../components/common/ZariDivider';
import BoutiqueImage from '../../components/common/BoutiqueImage';
import SareeCategoryGrid from '../../components/common/SareeCategoryGrid';
import HeroParallax from '../../components/motion/HeroParallax';
import HeroHotspots from '../../components/motion/HeroHotspots';
import PulseBadge from '../../components/loaders/PulseBadge';
import useRevealOnScroll from '../../hooks/useRevealOnScroll';
import usePageMeta from '../../hooks/usePageMeta';
import JsonLd from '../../components/seo/JsonLd';
import { useSiteConfig } from '../../context/SiteConfigContext';

const BeforeAfterSlider = lazy(() => import('../../components/common/BeforeAfterSlider'));
const ReviewsSection = lazy(() => import('../../components/reviews/ReviewsSection'));
const JourneyScrollytelling = lazy(() => import('../../components/motion/JourneyScrollytelling'));
const SilkWaveCanvas = lazy(() => import('../../components/motion/SilkWaveCanvas'));

export default function Home() {
  usePageMeta({
    title: 'Lakshy Saree Draping — Bespoke Pre-Pleating & Bridal Draping',
    description:
      'Bespoke saree pre-pleating, travel box-folding, and signature bridal & wedding draping by Mrs. Poonguzhali across Chengalpattu and Chennai.',
  });
  const { contentBlocks, faqs, settings } = useSiteConfig();
  const heroCopy = contentBlocks.hero;
  const guaranteeCopy = contentBlocks.guarantee;
  const aboutCopy = contentBlocks.about;
  const journeySteps = contentBlocks.journey;
  const prePleatRate = Number(settings.pre_pleating_rate ?? 350);
  const bridalRate = Number(settings.bridal_draping_rate ?? 3500);
  const homeFaqs = (faqs || []).filter((f) => f.is_published !== false).slice(0, 5);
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
                  {heroCopy.eyebrow}
                </p>
                <PulseBadge label={heroCopy.badge} tone="gold" />
              </div>

              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance leading-[1.08]">
                {heroCopy.headline}{' '}
                <em className="italic font-medium text-primary">{heroCopy.headlineAccent}</em>{' '}
                {heroCopy.headlineSuffix}
              </h1>

              <p className="font-body text-body-lg text-on-surface-muted max-w-[62ch] text-pretty">
                {heroCopy.subheadline}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
                <Link
                  to="/booking/pre-pleating/step-1"
                  className="btn-sheen relative inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 rounded bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-secondary border border-antique-gold/30"
                >
                  <span>{heroCopy.primaryCta}</span>
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
                </Link>
                <Link
                  to="/booking/draping/step-1"
                  className="btn-sheen relative inline-flex items-center justify-center min-h-[48px] px-7 py-3 rounded bg-surface border border-antique-gold text-primary font-label text-label-lg transition-colors duration-state-change hover:bg-silk-warm"
                >
                  {heroCopy.secondaryCta}
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-5 mt-2 border-t border-outline">
                <div className="min-w-0">
                  <span className="font-mono text-body-md sm:text-title-md text-primary block">{heroCopy.stat1Value}</span>
                  <span className="font-body text-[11px] sm:text-body-sm text-on-surface-muted leading-tight block">{heroCopy.stat1Label}</span>
                </div>
                <div className="min-w-0">
                  <span className="font-mono text-body-md sm:text-title-md text-primary block">{heroCopy.stat2Value}</span>
                  <span className="font-body text-[11px] sm:text-body-sm text-on-surface-muted leading-tight block">{heroCopy.stat2Label}</span>
                </div>
                <div className="min-w-0">
                  <span className="font-mono text-body-md sm:text-title-md text-primary block">{heroCopy.stat3Value}</span>
                  <span className="font-body text-[11px] sm:text-body-sm text-on-surface-muted leading-tight block">{heroCopy.stat3Label}</span>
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
                    <picture className="block w-full h-full">
                      <source
                        type="image/avif"
                        srcSet="/assets/images/bridal-kanjeevaram-pallu-480w.avif 480w, /assets/images/bridal-kanjeevaram-pallu-800w.avif 800w"
                        sizes="(max-width: 1023px) 92vw, 512px"
                      />
                      <source
                        type="image/webp"
                        srcSet="/assets/images/bridal-kanjeevaram-pallu-480w.webp 480w, /assets/images/bridal-kanjeevaram-pallu-800w.webp 800w"
                        sizes="(max-width: 1023px) 92vw, 512px"
                      />
                      <img
                        src="/assets/images/bridal-kanjeevaram-pallu.webp"
                        srcSet="/assets/images/bridal-kanjeevaram-pallu-480w.webp 480w, /assets/images/bridal-kanjeevaram-pallu-800w.webp 800w"
                        sizes="(max-width: 1023px) 92vw, 512px"
                        alt="Vibrant bright red and antique gold Kanjeevaram bridal silk saree draped with precision pleats"
                        width={800}
                        height={597}
                        loading="eager"
                        fetchPriority="high"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        decoding="sync"
                      />
                    </picture>
                    <HeroHotspots />
                  </div>
                }
                badgeSlot={
                  <div className="mt-3 sm:mt-0 sm:absolute sm:bottom-5 sm:-left-6 bg-surface/95 backdrop-blur-sm border border-antique-gold/60 rounded-lg px-4 py-3 flex items-center gap-3 shadow-sm">
                    <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">verified_user</span>
                    <div>
                      <p className="font-label text-label-md text-on-surface">{heroCopy.badgeTitle}</p>
                      <p className="font-body text-body-sm text-on-surface-muted">{heroCopy.badgeSubtitle}</p>
                    </div>
                  </div>
                }
              />
            </div>
          </div>
        </div>
      </section>

      {/* Deep Plum Pin-Safe Guarantee Band with Procedural 3D Silk & Zari Wave */}
      <section className="relative overflow-hidden bg-plum-deep text-on-primary border-b border-antique-gold/40">
        <Suspense fallback={null}>
          <SilkWaveCanvas />
        </Suspense>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col gap-2">
              <span className="font-label text-label-sm uppercase tracking-[0.2em] text-antique-gold">
                {guaranteeCopy.eyebrow}
              </span>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-gold-container">
                {guaranteeCopy.heading}
              </h2>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
              {(guaranteeCopy.pillars || []).map((pillar) => (
                <div key={pillar.title} className="border-l border-antique-gold/40 pl-4 flex flex-col gap-1.5">
                  <span className="material-symbols-outlined text-antique-gold text-headline-md" aria-hidden="true">{pillar.icon || 'verified'}</span>
                  <h3 className="font-title text-title-md text-on-primary">{pillar.title}</h3>
                  <p className="font-body text-body-sm text-on-primary/75">{pillar.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Compact Founder's Craftsmanship Note Strip */}
      <section className="bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-lg border border-antique-gold/45 bg-silk-warm/50 px-5 py-4">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={aboutCopy?.founder_photo_url || '/images/founder.webp'}
                alt={aboutCopy?.founder_name || 'Mrs. Poonguzhali'}
                width={80}
                height={80}
                loading="lazy"
                decoding="async"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover object-top border-2 border-antique-gold shrink-0"
              />
              <div className="min-w-0">
                <p className="font-label text-[11px] uppercase tracking-[0.18em] text-antique-gold-text">
                  Founder&apos;s Craftsmanship Note · {aboutCopy?.founder_name || 'Mrs. Poonguzhali'}
                </p>
                <p className="font-body text-body-md text-on-surface italic mt-0.5 text-pretty">
                  “{aboutCopy?.founder_quote || 'A bridal saree should never feel heavy or restrictive—when the pleats are calibrated to your posture, you carry heritage with effortless grace.'}”
                </p>
              </div>
            </div>
            <Link
              to="/about"
              className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center rounded border border-antique-gold bg-surface text-primary font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors shrink-0"
            >
              Read Full Story →
            </Link>
          </div>
        </div>
      </section>

      {/* Compact Saree Category Frame Links */}
      <SareeCategoryGrid />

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
            <Link to="/services" className="min-h-[44px] inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline">
              <span>Compare All Services</span>
              <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            <article className="group bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col justify-between gap-6 h-full hover:border-antique-gold transition-all duration-state-change">
              <div className="flex flex-col gap-5">
                <div className="aspect-[16/10] rounded overflow-hidden border border-outline bg-surface-container">
                  <BoutiqueImage
                    src="/assets/images/pre-pleating-box-folded.webp"
                    srcSet="/assets/images/pre-pleating-box-folded-480w.webp 480w, /assets/images/pre-pleating-box-folded-800w.webp 800w"
                    sizes="(max-width: 767px) 92vw, 560px"
                    width={800}
                    height={597}
                    alt="Neatly pre-pleated and box-folded Indian silk sarees arranged for handover"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <header className="border-b border-outline pb-3 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-headline text-headline-md text-on-surface">
                      <Link to="/services/pre-pleating" className="inline-flex items-center min-h-[44px] hover:text-primary">Saree Pre-Pleating</Link>
                    </h3>
                    <p className="font-body text-body-sm text-antique-gold-text">Standard 24–48h · Express 12h</p>
                  </div>
                </header>
                <p className="font-body text-body-md text-on-surface-muted">
                  Crisp, ready-to-wear pleats and compact travel box-folding prepared ahead of your celebration—wear any silk saree in under 3 minutes.
                </p>
              </div>
              <footer className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                  From ₹{prePleatRate.toLocaleString('en-IN')} / saree · Quote on review
                </span>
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
                  <BoutiqueImage
                    src="/assets/images/hero-kanjeevaram-drape.webp"
                    srcSet="/assets/images/hero-kanjeevaram-drape-480w.webp 480w, /assets/images/hero-kanjeevaram-drape-600w.webp 600w, /assets/images/hero-kanjeevaram-drape-800w.webp 800w"
                    sizes="(max-width: 767px) 92vw, 560px"
                    width={800}
                    height={597}
                    alt="Deep plum and antique gold Kanjeevaram silk saree draped for bridal & event occasions"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <header className="border-b border-outline pb-3 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-headline text-headline-md text-on-surface">
                      <Link to="/services/bridal-draping" className="inline-flex items-center min-h-[44px] hover:text-primary">Bridal &amp; Event Draping</Link>
                    </h3>
                    <p className="font-body text-body-sm text-antique-gold-text">On-Site Muhurtham &amp; Reception</p>
                  </div>
                </header>
                <p className="font-body text-body-md text-on-surface-muted">
                  Calm, punctual on-site draping for brides, bridesmaids, and family functions—supporting multi-session wedding itineraries.
                </p>
              </div>
              <footer className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                  From ₹{bridalRate.toLocaleString('en-IN')} / session · Quote on review
                </span>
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

      {/* Visual 4-Stage Journey — Desktop Pinned Scrollytelling + Mobile Stacked */}
      <Suspense fallback={<div className="h-96 bg-surface border-b border-outline" />}>
        <JourneyScrollytelling steps={journeySteps} />
      </Suspense>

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
            <Link to="/gallery" className="min-h-[44px] inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:text-secondary">
              <span>Explore Full Gallery</span>
              <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            <Link
              to="/gallery/viewer?look=look-2"
              className="md:col-span-5 group relative rounded-lg overflow-hidden border border-outline bg-surface-container hover:border-antique-gold transition-colors block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="aspect-[4/5] w-full overflow-hidden">
                <BoutiqueImage
                  src="/assets/images/bridal-kanjeevaram-pallu.webp"
                  srcSet="/assets/images/bridal-kanjeevaram-pallu-480w.webp 480w, /assets/images/bridal-kanjeevaram-pallu-800w.webp 800w"
                  sizes="(max-width: 767px) 92vw, 500px"
                  width={800}
                  height={597}
                  alt="Illustrative bridal Kanjeevaram silk saree preparation"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="p-5 bg-surface border-t border-outline">
                <span className="font-label text-label-sm uppercase text-antique-gold-text">Bridal Draping</span>
                <h3 className="font-headline text-headline-md text-on-surface">Kanjeevaram Muhurtham Pallu</h3>
              </div>
            </Link>

            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Link
                to="/gallery/viewer?look=look-1"
                className="group rounded-lg overflow-hidden border border-outline bg-surface hover:border-antique-gold transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container">
                  <BoutiqueImage
                    src="/assets/images/pre-pleating-box-folded.webp"
                    srcSet="/assets/images/pre-pleating-box-folded-480w.webp 480w, /assets/images/pre-pleating-box-folded-800w.webp 800w"
                    sizes="(max-width: 767px) 92vw, 360px"
                    width={800}
                    height={597}
                    alt="Illustrative pre-pleated silk sarees arranged for handover"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="p-4 border-t border-outline">
                  <span className="font-label text-label-sm uppercase text-antique-gold-text">Pre-Pleating</span>
                  <h3 className="font-title text-title-md text-on-surface">Travel Box-Folded Silks</h3>
                </div>
              </Link>

              <Link
                to="/gallery/viewer?look=look-3"
                className="group rounded-lg overflow-hidden border border-outline bg-surface hover:border-antique-gold transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container">
                  <BoutiqueImage
                    src="/assets/images/wedding-guest-silk-collection.webp"
                    srcSet="/assets/images/wedding-guest-silk-collection-480w.webp 480w, /assets/images/wedding-guest-silk-collection-800w.webp 800w"
                    sizes="(max-width: 767px) 92vw, 360px"
                    width={800}
                    height={597}
                    alt="Wedding silk saree collection"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="p-4 border-t border-outline">
                  <span className="font-label text-label-sm uppercase text-antique-gold-text">Wedding Guest</span>
                  <h3 className="font-title text-title-md text-on-surface">Reception &amp; Guest Collection</h3>
                </div>
              </Link>

              <Link
                to="/gallery/viewer?look=look-4"
                className="sm:col-span-2 group rounded-lg overflow-hidden border border-outline bg-surface hover:border-antique-gold transition-colors grid grid-cols-1 sm:grid-cols-12 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="sm:col-span-6 aspect-[16/10] w-full overflow-hidden bg-surface-container">
                  <BoutiqueImage
                    src="/assets/images/traditional-temple-drape.webp"
                    srcSet="/assets/images/traditional-temple-drape-480w.webp 480w, /assets/images/traditional-temple-drape-800w.webp 800w"
                    sizes="(max-width: 767px) 92vw, 360px"
                    width={800}
                    height={597}
                    alt="Illustrative traditional South Indian silk saree pleated on boutique form"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="sm:col-span-6 p-5">
                  <span className="font-label text-label-sm uppercase text-antique-gold-text">Traditional Styling</span>
                  <h3 className="font-headline text-headline-md text-on-surface mt-1">Classic Temple Border Drape</h3>
                  <p className="font-body text-body-sm text-on-surface-muted mt-1">
                    Balanced vertical pleats crafted for temple &amp; traditional ceremonies.
                  </p>
                </div>
              </Link>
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
            {homeFaqs.map((item, idx) => (
              <details key={item.id || item.question} className="group py-4" open={idx === 0}>
                <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-title text-title-md text-on-surface min-h-[44px]">
                  <span className="min-w-0 flex-1">{item.question}</span>
                  <span className="material-symbols-outlined text-primary shrink-0 transition-transform group-open:rotate-180" aria-hidden="true">
                    expand_more
                  </span>
                </summary>
                <p className="font-body text-body-md text-on-surface-muted pt-2">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
