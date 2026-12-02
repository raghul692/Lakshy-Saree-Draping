import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import BackButton from '../../components/common/BackButton';
import TiltCard from '../../components/motion/TiltCard';
import PullToRefresh from '../../components/motion/PullToRefresh';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import useInfiniteScroll from '../../hooks/useInfiniteScroll';
import useSimulatedHydration from '../../hooks/useSimulatedHydration';
import { GALLERY_CATEGORIES, GALLERY_ITEMS } from '../../data/galleryItems';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import usePageMeta from '../../hooks/usePageMeta';

export default function Gallery() {
  usePageMeta({
    title: '50+ Saree Styling Gallery | Lakshy Saree Draping',
    description: 'Browse curated Kanjeevaram, Banarasi, organza, and bridal saree draping transformations.',
  });
  const [showingGrid, setShowingGrid] = useState(true);
  const [activeCat, setActiveCat] = useState('All');
  const [cmsItems, setCmsItems] = useState([]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('gallery_items')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error && Array.isArray(data) && data.length > 0) {
          setCmsItems(
            data.map((r, idx) => ({
              id: `cms-${r.id}`,
              category: r.category || 'Bridal Draping',
              title: r.title,
              fabric: r.fabric || 'Pure Silk',
              caption: r.caption || '',
              image: r.image_url,
              serviceRoute: r.service_route || '/services/bridal-draping',
              viewerIndex: idx,
              alt: r.title,
              aspect: r.aspect || 'aspect-[4/5]',
            }))
          );
        }
      });
  }, []);

  const allItems = cmsItems.length > 0 ? [...cmsItems, ...GALLERY_ITEMS] : GALLERY_ITEMS;

  const filtered =
    activeCat === 'All'
      ? allItems
      : allItems.filter((item) => item.category === activeCat);

  const isHydrating = useSimulatedHydration([activeCat], 220);
  const { visibleCount, isLoadingMore, hasMore, sentinelRef, reset } = useInfiniteScroll({
    totalCount: filtered.length,
    batchSize: 9,
    delayMs: 260,
  });

  const handleCatChange = (cat) => {
    setActiveCat(cat);
    reset();
  };

  const shownCount = Math.min(visibleCount, filtered.length);

  return (
    <PublicLayout>
      <PullToRefresh onRefresh={reset} toastMessage="Lookbook gallery refreshed">
        <div className="py-12 md:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <BackButton fallbackTo="/" label="Back to Home" className="mb-3" />
                <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">
                  Lookbook · {GALLERY_ITEMS.length} Curated Drapes
                </p>
                <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mb-2">
                  Saree Styling <em className="italic font-medium text-primary">Gallery</em>
                </h1>
                <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
                  Curated examples of saree pre-pleating, bridal preparation, and traditional South Indian draping.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
                <span className="px-3.5 py-2 rounded-full bg-silk-warm border border-antique-gold/50 font-label text-label-sm text-primary">
                  Showing {shownCount} of {filtered.length} Curated Drapes
                </span>
                <button
                  type="button"
                  onClick={() => setShowingGrid((v) => !v)}
                  className="min-h-[44px] px-4 py-2 rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container"
                >
                  {showingGrid ? 'Preview Empty State' : 'Show Gallery'}
                </button>
              </div>
            </div>

            <div
              className="flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar"
              role="tablist"
              aria-label="Gallery categories"
            >
              {GALLERY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCatChange(cat)}
                  className={
                    activeCat === cat
                      ? 'min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md whitespace-nowrap'
                      : 'min-h-[44px] px-4 py-2 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-md whitespace-nowrap hover:border-antique-gold'
                  }
                >
                  {cat}
                </button>
              ))}
            </div>

            {!showingGrid ? (
              <div className="bg-surface border border-outline rounded-lg p-10 text-center flex flex-col items-center gap-4">
                <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">
                  photo_library
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">Portfolio Photos Coming Soon</h2>
                <p className="font-body text-body-md text-on-surface-muted max-w-md">
                  Customer-approved saree draping and pre-pleating photos will appear here once uploaded by Lakshy Saree Draping.
                </p>
                <Link
                  to="/services"
                  className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg"
                >
                  Book a Service
                </Link>
              </div>
            ) : isHydrating ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                <SkeletonLoader variant="card" count={6} className="md:col-span-4" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-6 items-stretch">
                  {filtered.slice(0, visibleCount).map((item) => (
                    <TiltCard
                      key={item.id}
                      className={`${activeCat === 'All' ? item.span : 'sm:col-span-1 md:col-span-4'} rounded-lg flex flex-col`}
                    >
                      <article className="group h-full bg-surface border border-outline rounded-lg overflow-hidden flex flex-col hover:border-antique-gold transition-all duration-state-change">
                        <Link
                          to={`/gallery/viewer?item=${item.viewerIndex}`}
                          className={`${activeCat === 'All' ? item.aspect : 'aspect-[4/3]'} relative bg-surface-container overflow-hidden block`}
                        >
                          <img
                            src={item.image}
                            alt={item.alt}
                            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                            loading="lazy"
                            decoding="async"
                          />
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-surface/90 backdrop-blur-sm border border-antique-gold/40 font-label text-[11px] text-primary">
                            {item.fabric}
                          </span>
                        </Link>
                        <div className="p-5 border-t border-outline flex items-center justify-between gap-3 flex-1">
                          <div className="min-w-0">
                            <span className="font-label text-label-sm uppercase text-antique-gold-text block">
                              {item.category}
                            </span>
                            <h2 className="font-headline text-headline-md text-on-surface truncate">{item.title}</h2>
                            <p className="font-body text-body-sm text-on-surface-muted line-clamp-2">{item.caption}</p>
                          </div>
                          <Link
                            to={`/gallery/viewer?item=${item.viewerIndex}`}
                            className="min-h-[40px] px-3.5 inline-flex items-center gap-1 rounded border border-antique-gold/60 text-primary font-label text-label-sm hover:bg-silk-warm shrink-0"
                          >
                            <span>View</span>
                            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">open_in_full</span>
                          </Link>
                        </div>
                      </article>
                    </TiltCard>
                  ))}
                </div>

                {hasMore && (
                  <div ref={sentinelRef} className="py-6 flex items-center justify-center gap-2" aria-live="polite">
                    {isLoadingMore ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-antique-gold animate-bounce" />
                        <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '120ms' }} />
                        <span className="w-2 h-2 rounded-full bg-antique-gold animate-bounce" style={{ animationDelay: '240ms' }} />
                        <span className="font-label text-label-sm text-on-surface-muted ml-1">
                          Loading more drapes ({shownCount}/{filtered.length})...
                        </span>
                      </>
                    ) : (
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Scroll for more curated drapes ({shownCount} of {filtered.length})
                      </span>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </PullToRefresh>
    </PublicLayout>
  );
}
