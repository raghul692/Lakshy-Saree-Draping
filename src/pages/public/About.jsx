import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import usePageMeta from '../../hooks/usePageMeta';
import { useSiteConfig } from '../../context/SiteConfigContext';

export default function About() {
  usePageMeta({
    title: 'About Mrs. Poonguzhali | Lakshy Saree Draping',
    description: 'Learn about Lakshy Saree Draping, founded by Mrs. Poonguzhali for bespoke saree pre-pleating and bridal draping.',
  });
  const { contentBlocks } = useSiteConfig();
  const aboutCopy = contentBlocks.about;
  return (
    <PublicLayout>
      <div className="py-12 md:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="inline-flex items-center gap-4 self-start rounded-lg bg-[#310A1F] px-4 py-3 border-2 border-antique-gold/60 shadow-sm">
                <img
                  src="/assets/logo/lakshy-logo-full.webp"
                  alt="Lakshy Saree Draping Official Crest"
                  width={232}
                  height={240}
                  className="h-16 sm:h-20 w-auto object-contain"
                />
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
