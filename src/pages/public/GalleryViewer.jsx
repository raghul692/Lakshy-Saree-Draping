import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import LookDetailStudio from '../../components/gallery/LookDetailStudio';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import usePortfolioLookbook from '../../hooks/usePortfolioLookbook';
import usePageMeta from '../../hooks/usePageMeta';

export default function GalleryViewer() {
  usePageMeta({
    title: 'Inspect & Book Saree Style | Lakshy Saree Draping',
    description:
      'Inspect high-resolution silk pleating details, view live pricing, and book your exact saree drape style.',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { looks, loading } = usePortfolioLookbook();

  const resolveIndex = () => {
    const lookParam = searchParams.get('look');
    if (lookParam && looks.length > 0) {
      const found = looks.findIndex((g) => g.lookKey === lookParam || String(g.id) === lookParam);
      if (found >= 0) return found;
      const legacyMatch = /^look-(\d+)$/i.exec(lookParam);
      if (legacyMatch) {
        const legacyIdx = Number(legacyMatch[1]) - 1;
        if (legacyIdx >= 0 && legacyIdx < looks.length) return legacyIdx;
      }
    }
    const itemParam = parseInt(searchParams.get('item'), 10);
    if (!Number.isNaN(itemParam) && itemParam >= 0 && itemParam < looks.length) return itemParam;
    const idParam = parseInt(searchParams.get('id'), 10);
    if (!Number.isNaN(idParam)) {
      const found = looks.findIndex((g) => g.id === idParam);
      if (found >= 0) return found;
    }
    return 0;
  };

  const [idx, setIdx] = useState(resolveIndex);

  useEffect(() => {
    setIdx(resolveIndex());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, looks.length]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      const tag = String(e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      navigate('/gallery');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const handleSelect = (nextIdx) => {
    setIdx(nextIdx);
    const target = looks[nextIdx];
    if (target) {
      setSearchParams({ look: target.lookKey }, { replace: true });
    }
  };

  return (
    <PublicLayout showMobileCta>
      <div className="py-6 md:py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
            <Breadcrumb
              items={[
                { label: 'Home', to: '/' },
                { label: 'Lookbook', to: '/gallery' },
                { label: looks[idx]?.title || 'Inspect Style' },
              ]}
            />
            <Link
              to="/gallery"
              className="min-h-[44px] px-2 inline-flex items-center font-label text-label-sm text-primary hover:underline"
            >
              All {looks.length} Looks
            </Link>
          </div>

          {loading && looks.length === 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                <SkeletonLoader variant="portrait" count={1} />
              </div>
              <div className="lg:col-span-5 bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
                <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                  Loading Curated Saree Style...
                </h1>
                <SkeletonLoader variant="row" count={3} />
              </div>
            </div>
          ) : looks.length === 0 ? (
            <div className="bg-surface border border-outline rounded-lg p-10 text-center flex flex-col items-center gap-4">
              <h1 className="font-headline text-headline-md text-on-surface">Lookbook Style Unavailable</h1>
              <p className="font-body text-body-md text-on-surface-muted max-w-md">
                We could not find any published saree styles right now. Return to the full Lookbook to explore available styles.
              </p>
              <Link
                to="/gallery"
                className="min-h-[44px] px-6 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary"
              >
                Browse Lookbook
              </Link>
            </div>
          ) : (
            <LookDetailStudio
              looks={looks}
              activeIndex={idx}
              onSelectIndex={handleSelect}
              headingId="standalone-look-title"
              titleAs="h1"
            />
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
