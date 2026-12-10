import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import BoutiqueImage from '../../components/common/BoutiqueImage';
import { BRIDAL_GUIDES } from '../../data/bridalGuides';
import usePageMeta from '../../hooks/usePageMeta';

const CATEGORIES = ['All', 'Pre-Pleating & Travel', 'Bridal Styling', 'Bride Prep', 'Silk Care'];

export default function GuidesHub() {
  usePageMeta({
    title: 'Bridal Saree Care & Styling Guides | Lakshy Saree Draping',
    description:
      'Practical South Indian bridal guides on Kanjeevaram pre-pleating, 9-yard Madisar draping, destination wedding packing, and zari silk care.',
  });

  const [category, setCategory] = useState('All');

  const filtered = useMemo(() => {
    if (category === 'All') return BRIDAL_GUIDES;
    return BRIDAL_GUIDES.filter((g) => g.category === category);
  }, [category]);

  return (
    <PublicLayout showMobileCta>
      <div className="py-12 md:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto flex flex-col gap-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Bridal Guides' }]} />

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-outline pb-6">
          <div className="max-w-2xl">
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">
              Atelier Journal &amp; Checklists
            </p>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
              Bridal Saree Care &amp; Styling Guides
            </h1>
            <p className="font-body text-body-md text-on-surface-muted mt-2">
              Curated preparation notes from Mrs. Poonguzhali for calm Muhurtham mornings and heirloom silk longevity.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`min-h-[44px] px-4 rounded-full font-label text-label-sm border transition-colors ${
                  active
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface border-outline-strong text-on-surface-muted hover:text-primary'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-surface border border-outline rounded-lg p-8 text-center flex flex-col items-center gap-3">
            <p className="font-headline text-headline-sm text-on-surface">No bridal guides in this category yet.</p>
            <button
              type="button"
              onClick={() => setCategory('All')}
              className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary"
            >
              Show All Guides
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((guide) => (
              <article
                key={guide.slug}
                className="group bg-surface border border-outline rounded-lg overflow-hidden flex flex-col hover:border-antique-gold transition-colors"
              >
                <Link to={`/guides/${guide.slug}`} className="aspect-[16/10] bg-surface-container overflow-hidden block">
                  <BoutiqueImage
                    src={guide.image}
                    alt={guide.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 text-[12px] font-label text-antique-gold-text">
                      <span>{guide.category}</span>
                      <span className="font-mono">{guide.readTime}</span>
                    </div>
                    <h2 className="font-headline text-headline-md text-on-surface group-hover:text-primary transition-colors">
                      <Link to={`/guides/${guide.slug}`}>{guide.title}</Link>
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">{guide.summary}</p>
                  </div>
                  <Link
                    to={`/guides/${guide.slug}`}
                    className="min-h-[44px] inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline self-start"
                  >
                    <span>Read Guide</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
