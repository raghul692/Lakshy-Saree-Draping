import React from 'react';
import { Link, useParams } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import BoutiqueImage from '../../components/common/BoutiqueImage';
import { BRIDAL_GUIDES } from '../../data/bridalGuides';
import usePageMeta from '../../hooks/usePageMeta';

export default function GuideArticle() {
  const { slug } = useParams();
  const guide = BRIDAL_GUIDES.find((g) => g.slug === slug) || null;

  usePageMeta({
    title: guide ? `${guide.title} | Lakshy Saree Draping` : 'Bridal Guide Not Found | Lakshy Saree Draping',
    description: guide ? guide.summary : 'Explore curated South Indian bridal saree care and styling guides.',
  });

  if (!guide) {
    return (
      <PublicLayout showMobileCta>
        <div className="py-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto flex flex-col gap-6">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Bridal Guides', to: '/guides' }, { label: 'Not Found' }]} />
          <div className="bg-surface border border-outline rounded-lg p-8 text-center flex flex-col items-center gap-4">
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
              We Could Not Find That Guide
            </h1>
            <p className="font-body text-body-md text-on-surface-muted max-w-md">
              This bridal guide link may have been updated. Browse all care and Muhurtham guides below.
            </p>
            <Link
              to="/guides"
              className="min-h-[44px] px-6 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary"
            >
              Browse All Bridal Guides
            </Link>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout showMobileCta>
      <div className="py-12 md:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto flex flex-col gap-8">
        <Breadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: 'Bridal Guides', to: '/guides' },
            { label: guide.title },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sticky Table of Contents */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
            <div>
              <span className="font-label text-[11px] uppercase tracking-[0.18em] text-antique-gold-text block">
                In This Guide · {guide.readTime}
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface mt-1">{guide.category}</h2>
            </div>
            <nav aria-label="Guide sections" className="flex flex-col gap-1">
              {guide.sections.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="min-h-[44px] inline-flex items-center font-body text-body-sm text-on-surface-muted hover:text-primary transition-colors"
                >
                  {sec.heading}
                </a>
              ))}
            </nav>
            <div className="pt-3 border-t border-outline flex flex-col gap-2">
              <Link
                to="/booking/pre-pleating/step-1"
                className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md inline-flex items-center justify-center hover:bg-secondary"
              >
                Book Pre-Pleating
              </Link>
              <Link
                to="/booking/draping/step-1"
                className="min-h-[44px] px-4 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-md inline-flex items-center justify-center hover:bg-gold-container/50"
              >
                Book Bridal Draping
              </Link>
            </div>
          </aside>

          {/* Article Body */}
          <article className="lg:col-span-8 bg-surface border border-antique-gold/45 rounded-lg overflow-hidden shadow-xs">
            <div className="aspect-[16/9] bg-surface-container">
              <BoutiqueImage src={guide.image} alt={guide.title} loading="eager" className="w-full h-full object-cover" />
            </div>
            <div className="p-6 md:p-10 flex flex-col gap-6">
              <div className="border-b border-outline pb-4">
                <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold-text">
                  {guide.category} · {guide.readTime}
                </span>
                <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface mt-1">
                  {guide.title}
                </h1>
                <p className="font-body text-body-md text-on-surface-muted mt-2">{guide.summary}</p>
              </div>

              {guide.sections.map((sec) => (
                <section key={sec.id} id={sec.id} className="scroll-mt-24 flex flex-col gap-2">
                  <h2 className="font-headline text-headline-md text-on-surface">{sec.heading}</h2>
                  <p className="font-body text-body-md text-on-surface-muted leading-relaxed">{sec.body}</p>
                </section>
              ))}

              <div className="pt-4 border-t border-outline flex items-center justify-between gap-3">
                <Link to="/guides" className="min-h-[44px] inline-flex items-center font-label text-label-md text-primary hover:underline">
                  ← All Bridal Guides
                </Link>
                <Link to="/services" className="min-h-[44px] inline-flex items-center font-label text-label-md text-primary hover:underline">
                  Compare Services →
                </Link>
              </div>
            </div>
          </article>
        </div>
      </div>
    </PublicLayout>
  );
}
