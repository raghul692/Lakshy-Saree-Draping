import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import usePageMeta from '../../hooks/usePageMeta';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { buildMapsSearchUrl } from '../../lib/validation';

export default function About() {
  usePageMeta({
    title: 'About Mrs. Poonguzhali | Lakshy Saree Draping',
    description: 'Learn about Lakshy Saree Draping, founded by Mrs. Poonguzhali for bespoke saree pre-pleating and bridal draping.',
  });
  const { contentBlocks, settings } = useSiteConfig();
  const aboutCopy = contentBlocks.about;
  const founderPhoto = aboutCopy.founder_photo_url || '/images/founder.webp';
  const founderName = aboutCopy.founder_name || 'Mrs. Poonguzhali';
  const founderRole = aboutCopy.founder_role || 'Founder & Master Saree Draping Artist';
  const founderQuote =
    aboutCopy.founder_quote ||
    'A bridal saree should never feel heavy or restrictive—when the pleats are calibrated to your posture, you carry heritage with effortless grace.';
  const founderBio =
    aboutCopy.founder_bio ||
    'With years of dedicated mastery in South Indian heirloom silks, Mrs. Poonguzhali founded Lakshy Saree Draping to bring calm, salon-grade precision to every Muhurtham morning. From pin-safe Kanjeevaram pre-pleating to bespoke on-site bridal draping, every fold is measured to flatter your silhouette and protect delicate gold zari.';
  const studioAddress =
    settings?.studio_address || 'No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100';
  const mapsUrl = buildMapsSearchUrl(studioAddress);
  return (
    <PublicLayout showMobileCta>
      <div className="py-12 md:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'About' }]} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="inline-flex items-center gap-3 self-start py-1">
                <img
                  src="/assets/logo/lakshy-logo-transparent.webp"
                  alt="Lakshy Saree Draping Crest"
                  width={56}
                  height={56}
                  className="h-12 sm:h-14 w-auto object-contain shrink-0"
                />
                <span className="flex flex-col">
                  <span className="font-display font-semibold tracking-[0.14em] text-primary text-[22px] leading-none">
                    LAKSHY
                  </span>
                  <span className="font-label font-semibold tracking-[0.2em] text-antique-gold-text text-[11px] leading-none mt-1">
                    SAREE DRAPING
                  </span>
                </span>
              </div>
              <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text">
                {aboutCopy.eyebrow}
              </p>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
                {aboutCopy.heading}
              </h1>
              <p className="font-body text-body-lg text-on-surface-muted max-w-[62ch] text-pretty">
                {aboutCopy.bio}
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-outline bg-surface-container">
                <img
                  src="/assets/images/about-silk-zari-folds.webp"
                  srcSet="/assets/images/about-silk-zari-folds-480w.webp 480w, /assets/images/about-silk-zari-folds-800w.webp 800w"
                  sizes="(max-width: 1023px) 92vw, 440px"
                  width={800}
                  height={597}
                  alt="Fine Indian silk saree fabric folds and zari detailing in boutique daylight"
                  className="w-full h-full object-cover"
                  decoding="async"
                />
              </div>
            </div>
          </div>

          {/* Meet the Founder Editorial Split Spotlight */}
          <section className="bg-surface border border-antique-gold/50 rounded-xl p-6 md:p-10 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="md:col-span-5 flex justify-center">
                <div className="relative w-full max-w-[340px]">
                  <div className="hidden sm:block absolute -inset-2.5 rounded-xl border border-antique-gold/45 pointer-events-none" />
                  <div className="aspect-[3/4] w-full rounded-lg overflow-hidden border-2 border-antique-gold bg-surface-container shadow-sm">
                    <img
                      src={founderPhoto}
                      alt={`${founderName} — ${founderRole} at Lakshy Saree Draping Studio`}
                      width={769}
                      height={1024}
                      className="w-full h-full object-cover object-top"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 flex flex-col gap-4">
                <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-on-primary font-label text-label-sm uppercase tracking-wider">
                  <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">auto_awesome</span>
                  <span>{founderRole}</span>
                </span>

                <div>
                  <p className="font-label text-label-sm uppercase tracking-[0.18em] text-antique-gold-text">
                    Meet the Founder
                  </p>
                  <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface mt-0.5">
                    {founderName}
                  </h2>
                </div>

                <blockquote className="border-l-2 border-antique-gold pl-4 py-1 font-display italic text-headline-sm md:text-headline-md text-primary text-pretty">
                  “{founderQuote}”
                </blockquote>

                <p className="font-body text-body-md text-on-surface-muted text-pretty">
                  {founderBio}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {[
                    'Kanjeevaram & Heirloom Pre-Pleating',
                    'Early-Morning Muhurtham Draping',
                    'Zari-Safe Concealed Micro-Pinning',
                    'Travel-Ready Box-Fold Preparation',
                  ].map((spec) => (
                    <div key={spec} className="flex items-center gap-2 font-body text-body-sm text-on-surface">
                      <span className="material-symbols-outlined text-antique-gold-text text-[18px] shrink-0" aria-hidden="true">
                        verified
                      </span>
                      <span>{spec}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-start gap-2 pt-2 border-t border-outline text-body-sm text-on-surface-muted">
                  <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0" aria-hidden="true">
                    location_on
                  </span>
                  <span>
                    <strong className="font-label text-on-surface">Pallikaranai Studio:</strong> {studioAddress}
                  </span>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Link
                    to="/services"
                    className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center gap-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors"
                  >
                    <span>Book Your Date →</span>
                  </Link>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-1.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-silk-warm transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">open_in_new</span>
                    <span>Studio Map</span>
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(aboutCopy.pillars || []).map((pillar) => (
              <article key={pillar.title} className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-2">
                <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">{pillar.icon || 'auto_awesome'}</span>
                <h2 className="font-headline text-headline-md text-on-surface">{pillar.title}</h2>
                <p className="font-body text-body-md text-on-surface-muted">{pillar.desc}</p>
              </article>
            ))}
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
