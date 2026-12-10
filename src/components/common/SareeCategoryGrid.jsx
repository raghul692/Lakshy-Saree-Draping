import React from 'react';
import { Link } from 'react-router-dom';

const CATEGORIES = [
  {
    title: 'Saree Pre-Pleating',
    subtitle: '24–48h · Box-Folded',
    icon: 'iron',
    to: '/services/pre-pleating',
  },
  {
    title: 'Bridal Muhurtham Draping',
    subtitle: 'On-Site · Early AM',
    icon: 'auto_awesome',
    to: '/services/bridal-draping',
  },
  {
    title: 'Wedding Guest & Group Draping',
    subtitle: 'Bridesmaids & Relatives',
    icon: 'people',
    to: '/services/wedding-event-draping',
  },
  {
    title: 'Family Functions',
    subtitle: 'Reception & Silk Looks',
    icon: 'redeem',
    to: '/gallery?category=Reception+%26+Tissue',
  },
  {
    title: 'Bulk Trousseau',
    subtitle: '5+ Sarees · Tiered Care',
    icon: 'inventory_2',
    to: '/booking/pre-pleating/step-1',
    spanMobile: true,
  },
];

/**
 * Compact clickable saree category frame links for Home and Services quick-jump.
 */
export default function SareeCategoryGrid({ compact = false }) {
  return (
    <section
      aria-label="Explore by Saree Category"
      className={
        compact
          ? 'bg-surface border-b border-outline py-6'
          : 'bg-surface border-b border-outline py-10 md:py-12'
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            {compact ? (
              <h2 className="font-label text-label-sm uppercase tracking-[0.18em] text-antique-gold-text">
                Explore by Saree Category
              </h2>
            ) : (
              <>
                <p className="font-label text-label-sm uppercase tracking-[0.18em] text-antique-gold-text">
                  Explore by Saree Category
                </p>
                <h2 className="font-display text-display-md-mobile md:text-headline-lg text-on-surface mt-0.5">
                  Choose Your Draping Style
                </h2>
              </>
            )}
          </div>
          <Link
            to="/gallery"
            className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline min-h-[44px]"
          >
            <span>Browse Lookbook</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.title}
              to={cat.to}
              className={`group rounded-lg border border-outline bg-surface hover:border-antique-gold hover:bg-silk-warm/40 p-3.5 flex flex-col justify-between gap-2.5 min-h-[108px] transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                cat.spanMobile ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="w-9 h-9 rounded-md bg-silk-warm border border-antique-gold/35 inline-flex items-center justify-center text-primary shrink-0 group-hover:bg-primary group-hover:text-on-primary transition-colors">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {cat.icon}
                  </span>
                </span>
                <span
                  className="material-symbols-outlined text-[16px] text-antique-gold-text group-hover:text-primary group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="font-title text-[13.5px] leading-snug font-semibold text-on-surface group-hover:text-primary line-clamp-2">
                  {cat.title}
                </h3>
                <p className="font-body text-[12px] text-on-surface-muted truncate mt-0.5">
                  {cat.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
