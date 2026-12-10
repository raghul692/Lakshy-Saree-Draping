import React, { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import PullToRefresh from '../../components/motion/PullToRefresh';
import BoutiqueImage from '../../components/common/BoutiqueImage';
import BeforeAfterSlider from '../../components/common/BeforeAfterSlider';
import ModalDialog from '../../components/common/ModalDialog';
import LookDetailStudio from '../../components/gallery/LookDetailStudio';
import ShortlistDrawer from '../../components/gallery/ShortlistDrawer';
import PriceEstimator from '../../components/services/PriceEstimator';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import usePortfolioLookbook, {
  LOOKBOOK_COLLECTIONS,
  matchesCollection,
} from '../../hooks/usePortfolioLookbook';
import { useShortlist } from '../../context/ShortlistContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import usePageMeta from '../../hooks/usePageMeta';
import { trackEvent } from '../../lib/analytics';

const SERVICE_FILTERS = [
  { id: 'all', label: 'All Services' },
  { id: 'pre-pleating', label: 'Pre-Pleating' },
  { id: 'draping', label: 'On-Site Bridal Draping' },
];

export default function Gallery() {
  usePageMeta({
    title: 'Luxury Saree Lookbook & Draping Gallery | Lakshy Saree Draping',
    description:
      'Browse curated Kanjeevaram bridal draping and saree pre-pleating styles with transparent pricing, bridal shortlist wishlist, and direct Book-the-Look scheduling.',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const { looks, loading: loadingLooks, reloadLookbook } = usePortfolioLookbook();
  const { savedCount, isSaved, toggleSave, importKeys } = useShortlist();
  const { settings } = useSiteConfig();

  const initialCategory = useMemo(() => {
    const param = searchParams.get('category');
    return param && LOOKBOOK_COLLECTIONS.includes(param) ? param : 'All Looks';
  }, [searchParams]);

  const [activeCollection, setActiveCollection] = useState(initialCategory);
  const [serviceFilter, setServiceFilter] = useState('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [sharedKeysBanner, setSharedKeysBanner] = useState([]);

  React.useEffect(() => {
    setActiveCollection(initialCategory);
  }, [initialCategory]);

  const selectCollection = (col) => {
    setActiveCollection(col);
    const next = new URLSearchParams(searchParams);
    if (!col || col === 'All Looks') next.delete('category');
    else next.set('category', col);
    setSearchParams(next, { replace: true });
  };

  React.useEffect(() => {
    const raw = searchParams.get('shortlist');
    if (!raw || !looks.length) return;
    const keys = raw.split(',').map((k) => k.trim()).filter(Boolean);
    const valid = keys.filter((k) => looks.some((l) => l.lookKey === k));
    if (valid.length) {
      setSharedKeysBanner(valid);
    }
  }, [searchParams, looks]);

  const lookParam = searchParams.get('look');
  const quickViewIndex = useMemo(() => {
    if (!lookParam || looks.length === 0) return -1;
    const exact = looks.findIndex((l) => l.lookKey === lookParam || String(l.id) === lookParam);
    if (exact >= 0) return exact;
    const legacyMatch = /^look-(\d+)$/i.exec(lookParam);
    if (legacyMatch) {
      const idx = Number(legacyMatch[1]) - 1;
      if (idx >= 0 && idx < looks.length) return idx;
    }
    return -1;
  }, [looks, lookParam]);
  const quickViewOpen = quickViewIndex >= 0;

  // Collection counts across entire lookbook
  const collectionCounts = useMemo(() => {
    const counts = {};
    LOOKBOOK_COLLECTIONS.forEach((col) => {
      counts[col] = looks.filter((item) => matchesCollection(item, col)).length;
    });
    return counts;
  }, [looks]);

  const filtered = useMemo(() => {
    return looks.filter((item) => {
      if (!matchesCollection(item, activeCollection)) return false;
      if (serviceFilter !== 'all' && item.serviceMode !== serviceFilter) return false;
      if (savedOnly && !isSaved(item.lookKey)) return false;
      return true;
    });
  }, [looks, activeCollection, serviceFilter, savedOnly, isSaved]);

  const shownItems = filtered;
  const firstBatch = shownItems.slice(0, 8);
  const remainingBatch = shownItems.slice(8);

  const openQuickView = (item) => {
    const next = new URLSearchParams(searchParams);
    next.set('look', item.lookKey);
    setSearchParams(next, { replace: false });
    trackEvent('gallery_quick_view_open', { look_key: item.lookKey, title: item.title });
  };

  const closeQuickView = () => {
    if (!searchParams.has('look')) return;
    const next = new URLSearchParams(searchParams);
    next.delete('look');
    setSearchParams(next, { replace: true });
  };

  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';

  const renderLookCard = (item, idx = 99) => {
    const saved = isSaved(item.lookKey);
    return (
      <article
        key={item.lookKey}
        className="group bg-surface border border-outline rounded-lg overflow-hidden flex flex-col hover:border-antique-gold transition-[border-color,box-shadow,transform] duration-state-change hover:-translate-y-0.5 hover:shadow-md"
      >
        {/* Portrait Stage */}
        <div className="relative aspect-[3/4] bg-surface-container overflow-hidden">
          <button
            type="button"
            onClick={() => openQuickView(item)}
            aria-label={`Inspect ${item.title}`}
            className="block w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <BoutiqueImage
              src={item.image}
              srcSet={item.srcSet}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              width={480}
              height={640}
              alt={item.alt || item.title}
              loading={idx < 8 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : undefined}
              decoding={idx === 0 ? 'sync' : 'async'}
              className="w-full h-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
            />
          </button>

          {/* Subtle Top-Left Service Tag */}
          <span className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-surface/90 backdrop-blur-xs border border-antique-gold/40 font-label text-[10px] sm:text-[11px] text-primary">
            {item.serviceMode === 'pre-pleating' ? 'Pre-Pleat' : 'Bridal Drape'}
          </span>

          {/* Top-Right Save to Shortlist Button */}
          <button
            type="button"
            aria-pressed={saved}
            aria-label={saved ? `Remove ${item.title} from shortlist` : `Save ${item.title} to shortlist`}
            onClick={(e) => {
              e.stopPropagation();
              toggleSave(item.lookKey, item.title);
            }}
            className={`absolute top-1 right-1 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center backdrop-blur-xs border transition-transform active:scale-90 ${
              saved
                ? 'bg-primary text-on-primary border-primary shadow-sm'
                : 'bg-surface/85 text-primary border-antique-gold/40 hover:bg-surface'
            }`}
          >
            <span
              className="material-symbols-outlined text-[19px]"
              style={{ fontVariationSettings: saved ? "'FILL' 1" : "'FILL' 0" }}
              aria-hidden="true"
            >
              bookmark
            </span>
          </button>
        </div>

        {/* Card Info */}
        <button
          type="button"
          onClick={() => openQuickView(item)}
          className="p-3 sm:p-4 border-t border-outline flex-1 flex flex-col justify-between gap-2 text-left"
        >
          <div className="min-w-0">
            <span className="font-label text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-antique-gold-text block truncate">
              {item.fabric}
            </span>
            <h2 className="font-headline text-[16px] sm:text-[19px] leading-snug text-on-surface line-clamp-2 mt-0.5 group-hover:text-primary transition-colors">
              {item.title}
            </h2>
          </div>

          <div className="pt-2 border-t border-outline/70 flex items-center justify-between gap-1.5">
            <span className="font-mono text-[12px] sm:text-[13px] font-semibold text-on-surface tabular-nums">
              From ₹{item.startingPrice.toLocaleString('en-IN')}
            </span>
            <span className="font-label text-[11px] sm:text-label-sm text-primary inline-flex items-center gap-0.5 shrink-0">
              <span className="hidden sm:inline">View &amp; Book</span>
              <span className="sm:hidden">Book</span>
              <span className="material-symbols-outlined text-[15px] transition-transform group-hover:translate-x-0.5" aria-hidden="true">
                arrow_forward
              </span>
            </span>
          </div>
        </button>
      </article>
    );
  };

  return (
    <PublicLayout showMobileCta>
      <PullToRefresh onRefresh={reloadLookbook} toastMessage="Lookbook refreshed">
        {/* Compact Editorial Header — keeps first row of saree cards visible right above fold */}
        <section className="pt-5 pb-5 sm:pt-7 sm:pb-6 bg-surface border-b border-outline">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Lookbook' }]} />
              <button
                type="button"
                onClick={() => setShortlistOpen(true)}
                className="min-h-[44px] px-4 rounded-full border border-antique-gold bg-silk-warm text-primary font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-gold-container/60 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: savedCount > 0 ? "'FILL' 1" : "'FILL' 0" }} aria-hidden="true">
                  bookmark
                </span>
                <span className="tabular-nums">Saved Looks ({savedCount})</span>
              </button>
            </div>

            {sharedKeysBanner.length > 0 && (
              <div className="bg-gold-container/70 border border-antique-gold rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-primary" aria-hidden="true">auto_awesome</span>
                  <p className="font-body text-body-sm text-on-gold-container">
                    <strong>Shared Bridal Shortlist ({sharedKeysBanner.length} look{sharedKeysBanner.length === 1 ? '' : 's'}):</strong> Save these curated styles to your shortlist to compare or book.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      importKeys(sharedKeysBanner);
                      setSavedOnly(true);
                      setShortlistOpen(true);
                      setSharedKeysBanner([]);
                    }}
                    className="min-h-[44px] px-3.5 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary"
                  >
                    Open Shared Shortlist
                  </button>
                  <button
                    type="button"
                    onClick={() => setSharedKeysBanner([])}
                    aria-label="Dismiss shared shortlist banner"
                    className="min-w-[44px] min-h-[44px] rounded flex items-center justify-center text-on-gold-container hover:bg-surface/50"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-2">
              <div>
                <p className="font-label text-[11px] uppercase tracking-[0.22em] text-antique-gold-text mb-1 tabular-nums">
                  Couture Lookbook · {looks.length} Curated Styles
                </p>
                <h1 className="font-display text-display-md-mobile md:text-display-lg text-on-surface">
                  Saree Styling <em className="italic font-medium text-primary">Lookbook</em>
                </h1>
              </div>
              <p className="font-body text-body-sm sm:text-body-md text-on-surface-muted max-w-md">
                Tap any saree to inspect pleat precision, view starting rates, or book that exact drape style directly.
              </p>
            </div>
          </div>
        </section>

        {/* Sticky Discovery Bar */}
        <div className="sticky top-16 lg:top-20 z-30 bg-surface/95 backdrop-blur-md border-b border-antique-gold/30 shadow-2xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col gap-2">
            {/* Collection Tabs with Counts */}
            <div
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
              role="tablist"
              aria-label="Saree collections"
            >
              {LOOKBOOK_COLLECTIONS.map((col, colIdx) => {
                const active = activeCollection === col;
                return (
                  <button
                    key={col}
                    type="button"
                    role="tab"
                    tabIndex={active ? 0 : -1}
                    aria-selected={active}
                    onClick={() => selectCollection(col)}
                    onKeyDown={(e) => {
                      const tabs = e.currentTarget.parentElement?.querySelectorAll('[role="tab"]');
                      if (!tabs || tabs.length === 0) return;
                      let nextIdx = null;
                      if (e.key === 'ArrowRight') nextIdx = (colIdx + 1) % LOOKBOOK_COLLECTIONS.length;
                      else if (e.key === 'ArrowLeft') nextIdx = (colIdx - 1 + LOOKBOOK_COLLECTIONS.length) % LOOKBOOK_COLLECTIONS.length;
                      else if (e.key === 'Home') nextIdx = 0;
                      else if (e.key === 'End') nextIdx = LOOKBOOK_COLLECTIONS.length - 1;
                      if (nextIdx !== null) {
                        e.preventDefault();
                        selectCollection(LOOKBOOK_COLLECTIONS[nextIdx]);
                        tabs[nextIdx]?.focus();
                      }
                    }}
                    className={`min-h-[44px] px-3.5 rounded-full font-label text-[12px] sm:text-label-sm whitespace-nowrap transition-colors tabular-nums ${
                      active
                        ? 'bg-primary text-on-primary shadow-2xs'
                        : 'bg-surface-container-low border border-outline-strong text-on-surface-muted hover:border-antique-gold hover:text-primary'
                    }`}
                  >
                    {col} ({collectionCounts[col] || 0})
                  </button>
                );
              })}
            </div>

            {/* Service Filter + Saved Toggle + Live Count */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
                {SERVICE_FILTERS.map((sf) => {
                  const active = serviceFilter === sf.id;
                  return (
                    <button
                      key={sf.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setServiceFilter(sf.id)}
                      className={`shrink-0 min-h-[44px] px-3.5 rounded font-label text-[11px] sm:text-[12px] border transition-colors ${
                        active
                          ? 'bg-silk-warm border-antique-gold text-primary font-semibold'
                          : 'bg-surface border-outline-strong text-on-surface-muted hover:text-on-surface'
                      }`}
                    >
                      {sf.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={savedOnly}
                  onClick={() => setSavedOnly((v) => !v)}
                  className={`shrink-0 min-h-[44px] px-3.5 rounded font-label text-[11px] sm:text-[12px] border inline-flex items-center gap-1 transition-colors tabular-nums ${
                    savedOnly
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface border-outline-strong text-on-surface-muted hover:text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">bookmark</span>
                  <span>Shortlist ({savedCount})</span>
                </button>
              </div>
              <span aria-live="polite" className="font-mono text-[11px] sm:text-[12px] text-on-surface-muted tabular-nums">
                Showing {shownItems.length} of {filtered.length} looks
              </span>
            </div>
          </div>
        </div>

        {/* Lookbook Main Stage */}
        <div className="py-8 md:py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
            {loadingLooks && looks.length === 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                <SkeletonLoader variant="portrait" count={8} />
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-surface border border-outline rounded-lg p-10 text-center flex flex-col items-center gap-4">
                <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">
                  auto_awesome
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {savedOnly ? 'Your Bridal Shortlist Is Empty' : 'No Looks Match These Filters'}
                </h2>
                <p className="font-body text-body-md text-on-surface-muted max-w-md">
                  {savedOnly
                    ? 'Tap the bookmark icon on any saree look to build your shortlist for wedding or pre-pleating comparison.'
                    : 'Reset your collection or service filter to explore all curated sarees.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    selectCollection('All Looks');
                    setServiceFilter('all');
                    setSavedOnly(false);
                  }}
                  className="min-h-[44px] px-6 rounded bg-primary text-on-primary font-label text-label-md"
                >
                  Show All Curated Looks
                </button>
              </div>
            ) : (
              <>
                {/* First 8 Portrait Cards */}
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                  {firstBatch.map((item, idx) => renderLookCard(item, idx))}
                </div>

                {/* Mid-Scroll Editorial Before & After Transformation Callout */}
                {filtered.length >= 6 && (
                  <section
                    aria-label="Pre-pleating precision comparison"
                    className="bg-surface border border-antique-gold/50 rounded-xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-xs"
                  >
                    <div className="lg:col-span-5 flex flex-col gap-3">
                      <span className="font-label text-label-sm uppercase tracking-[0.2em] text-antique-gold-text">
                        Workshop Craftsmanship
                      </span>
                      <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                        From Heirloom Loom to <em className="italic text-primary">3-Minute</em> Drape
                      </h2>
                      <p className="font-body text-body-sm sm:text-body-md text-on-surface-muted">
                        See how Mrs. Poonguzhali transforms heavy Kanjeevaram &amp; Banarasi silks into wrinkle-resistant, travel-ready box folds without harming metallic zari.
                      </p>
                      <div className="flex flex-wrap gap-3 pt-1">
                        <Link
                          to="/booking/pre-pleating/step-1"
                          className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md inline-flex items-center gap-1.5 hover:bg-secondary"
                        >
                          <span>Book Saree Pre-Pleating</span>
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                        </Link>
                      </div>
                    </div>
                    <div className="lg:col-span-7">
                      <BeforeAfterSlider />
                    </div>
                  </section>
                )}

                {/* Remaining Portrait Cards */}
                {remainingBatch.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                    {remainingBatch.map((item, idx) => renderLookCard(item, idx + 8))}
                  </div>
                )}
              </>
            )}

            {/* Bottom Conversion Anchors (Zero Dead-Ends) */}
            <PriceEstimator />

            <section className="bg-plum-deep text-on-primary border border-antique-gold/50 rounded-xl p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex flex-col gap-2 max-w-xl">
                <span className="font-label text-label-sm uppercase tracking-[0.2em] text-antique-gold">
                  Custom Trousseau Consultation
                </span>
                <h2 className="font-display text-display-md-mobile md:text-display-md text-gold-container">
                  Planning Multiple Wedding Looks or Family Draping?
                </h2>
                <p className="font-body text-body-sm sm:text-body-md text-on-primary/80">
                  Share your saved shortlist directly with Mrs. Poonguzhali for coordinated group pricing and early Muhurtham slot blocking.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setShortlistOpen(true)}
                  className="min-h-[44px] px-5 rounded bg-gold-container text-on-gold-container font-label text-label-md inline-flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">bookmark</span>
                  <span className="tabular-nums">Review Shortlist ({savedCount})</span>
                </button>
                <a
                  href={`https://wa.me/${waNum}?text=${encodeURIComponent('Hello Mrs. Poonguzhali, I would like a bridal consultation after browsing the Saree Lookbook.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-5 rounded bg-success text-on-success font-label text-label-md inline-flex items-center gap-1.5 hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </section>
          </div>
        </div>
      </PullToRefresh>

      {/* Split-Screen "Book This Exact Style" Quick-View Modal */}
      <ModalDialog
        open={quickViewOpen}
        onClose={closeQuickView}
        titleId="quick-view-look-title"
        maxWidthClass="max-w-5xl"
      >
        <div className="flex items-center justify-between border-b border-outline pb-2.5">
          <span className="font-label text-[11px] uppercase tracking-[0.2em] text-antique-gold-text">
            Quick View · Book The Look
          </span>
          <button
            type="button"
            onClick={closeQuickView}
            aria-label="Close quick view"
            className="min-w-[44px] min-h-[44px] rounded border border-outline-strong flex items-center justify-center text-on-surface-muted hover:text-primary"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>

        <LookDetailStudio
          looks={looks}
          activeIndex={Math.max(0, quickViewIndex)}
          onSelectIndex={(nextIdx) => {
            const target = looks[nextIdx];
            if (target) {
              const next = new URLSearchParams(searchParams);
              next.set('look', target.lookKey);
              setSearchParams(next, { replace: true });
            }
          }}
          onClose={closeQuickView}
          headingId="quick-view-look-title"
        />
      </ModalDialog>

      {/* Bridal Shortlist Compare & Book Drawer */}
      <ShortlistDrawer
        open={shortlistOpen}
        onClose={() => setShortlistOpen(false)}
        looks={looks}
        onInspectLook={openQuickView}
      />
    </PublicLayout>
  );
}
