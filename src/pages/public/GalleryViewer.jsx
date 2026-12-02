import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import LookDetailStudio from '../../components/gallery/LookDetailStudio';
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
  const { looks } = usePortfolioLookbook();

  const resolveIndex = () => {
    const lookParam = searchParams.get('look');
    if (lookParam) {
      const found = looks.findIndex((g) => g.lookKey === lookParam || String(g.id) === lookParam);
      if (found >= 0) return found;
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
      if (e.key === 'Escape') navigate('/gallery');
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
    <PublicLayout>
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
              className="font-label text-label-sm text-primary hover:underline"
            >
              All {looks.length} Looks
            </Link>
          </div>

          <LookDetailStudio
            looks={looks}
            activeIndex={idx}
            onSelectIndex={handleSelect}
            headingId="standalone-look-title"
          />
        </div>
      </div>
    </PublicLayout>
  );
}
