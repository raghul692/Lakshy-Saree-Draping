import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import usePageMeta from '../../hooks/usePageMeta';
import { useSiteConfig } from '../../context/SiteConfigContext';

const QUICK_ROUTES = [
  { label: 'Gallery Lookbook', desc: 'Explore Kanjeevaram & bridal draping styles', to: '/gallery', icon: 'photo_library', keywords: 'gallery lookbook photos saree bridal' },
  { label: 'Track Booking', desc: 'Check live preparation & Muhurtham status', to: '/track-booking', icon: 'track_changes', keywords: 'track status reference lsd booking' },
  { label: 'Book Pre-Pleating', desc: '24–48 hr standard or 12 hr express pleating', to: '/booking/pre-pleating/step-1', icon: 'iron', keywords: 'book pre-pleating fold travel' },
  { label: 'Book Bridal Draping', desc: 'On-site Muhurtham, reception & family draping', to: '/booking/draping/step-1', icon: 'auto_awesome', keywords: 'book bridal draping muhurtham wedding' },
  { label: 'Bridal Guides', desc: 'Packing, Madisar vs Nivi & silk care checklists', to: '/guides', icon: 'menu_book', keywords: 'guides blog care packing madisar' },
  { label: 'Partner & MUA Kit', desc: 'Logo assets & referral tools for wedding pros', to: '/partners', icon: 'handshake', keywords: 'partners mua brand logo' },
];

export default function NotFound() {
  usePageMeta({
    title: 'Page Not Found | Lakshy Saree Draping',
    description: 'The requested page could not be found. Browse our saree lookbook, track your booking, or schedule your draping slot.',
  });

  const { settings } = useSiteConfig();
  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_ROUTES.slice(0, 4);
    return QUICK_ROUTES.filter(
      (r) =>
        r.label.toLowerCase().includes(q) ||
        r.desc.toLowerCase().includes(q) ||
        r.keywords.includes(q)
    );
  }, [query]);

  return (
    <PublicLayout>
      <section className="py-12 md:py-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto bg-surface border border-antique-gold/50 rounded-lg p-6 sm:p-10 flex flex-col gap-6 shadow-xs">
          <div className="text-center flex flex-col items-center gap-3">
            <span className="font-mono text-label-sm uppercase tracking-widest text-antique-gold-text px-3 py-1 rounded bg-silk-warm border border-antique-gold/40">
              Error 404
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
              We Could Not Find That Page
            </h1>
            <p className="font-body text-body-md text-on-surface-muted max-w-xl">
              The link may have moved or expired. Use quick recovery search below or jump straight to our studio services.
            </p>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="sr-only">Search studio pages</span>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3.5 text-on-surface-muted text-[20px]" aria-hidden="true">
                search
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search e.g., gallery, track booking, bridal, guides..."
                className="w-full min-h-[44px] pl-11 pr-4 rounded bg-surface-container-low border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
          </label>

          {matches.length === 0 ? (
            <div className="rounded-lg border border-outline bg-surface-container-low p-6 text-center flex flex-col items-center gap-3">
              <p className="font-body text-body-md text-on-surface-muted">
                No studio pages matched &quot;{query}&quot;.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-surface-container"
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {matches.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="rounded-lg border border-outline bg-surface-container-low p-4 flex items-start gap-3 hover:border-antique-gold hover:bg-silk-warm/40 transition-colors"
                >
                  <span className="material-symbols-outlined text-primary text-headline-sm shrink-0 mt-0.5" aria-hidden="true">
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="font-title text-title-md text-on-surface">{item.label}</p>
                    <p className="font-body text-body-sm text-on-surface-muted">{item.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-outline flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="min-h-[44px] px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary inline-flex items-center justify-center"
            >
              Return Home
            </Link>
            <a
              href={`https://wa.me/${waNum}?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20need%20help%20finding%20a%20service.`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 py-2.5 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-lg hover:bg-gold-container/50 inline-flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
              <span>WhatsApp Support</span>
            </a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
