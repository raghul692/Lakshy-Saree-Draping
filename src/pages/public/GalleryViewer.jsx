import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { GALLERY_ITEMS } from '../../data/galleryItems';

export default function GalleryViewer() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const touchStartX = useRef(null);
  const thumbRefs = useRef([]);

  const resolveInitialIndex = () => {
    const itemParam = parseInt(searchParams.get('item'), 10);
    if (!isNaN(itemParam) && itemParam >= 0 && itemParam < GALLERY_ITEMS.length) return itemParam;
    const idParam = parseInt(searchParams.get('id'), 10);
    if (!isNaN(idParam)) {
      const found = GALLERY_ITEMS.findIndex((g) => g.id === idParam);
      if (found >= 0) return found;
    }
    return 0;
  };

  const [idx, setIdx] = useState(resolveInitialIndex);

  useEffect(() => {
    setIdx(resolveInitialIndex());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const current = GALLERY_ITEMS[idx];
  const stepImage = (delta) => setIdx((prev) => (prev + delta + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);

  useEffect(() => {
    const activeThumb = thumbRefs.current[idx];
    if (activeThumb && typeof activeThumb.scrollIntoView === 'function') {
      activeThumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [idx]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft') stepImage(-1);
      else if (e.key === 'ArrowRight') stepImage(1);
      else if (e.key === 'Escape') navigate('/gallery');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    if (Math.abs(deltaX) > 45) {
      stepImage(deltaX < 0 ? 1 : -1);
    }
    touchStartX.current = null;
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-on-surface">
      <header className="sticky top-0 z-40 bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <Link
            to="/gallery"
            className="min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 font-label text-label-md sm:text-label-lg text-primary hover:text-secondary min-w-0"
          >
            <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">arrow_back</span>
            <span className="truncate">Back to Gallery</span>
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-body-sm sm:text-mono-md text-on-surface-muted px-2.5 sm:px-3 py-1 rounded bg-surface-container border border-outline">
              {idx + 1} / {GALLERY_ITEMS.length}
            </span>
            <Link
              to="/gallery"
              aria-label="Close image viewer"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container"
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 py-8 md:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 bg-surface border border-outline rounded-lg overflow-hidden">
              <div
                className="relative aspect-[4/3] sm:aspect-[16/11] bg-surface-container flex items-center justify-center overflow-hidden touch-pan-y"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <img src={current.image} alt={current.alt} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 border-t border-outline flex items-center justify-between gap-3 bg-surface">
                <button
                  type="button"
                  onClick={() => stepImage(-1)}
                  className="min-h-[44px] px-4 py-2 rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container inline-flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">chevron_left</span>
                  <span>Previous</span>
                </button>
                <span className="font-label text-label-sm text-on-surface-muted hidden sm:inline">
                  {current.fabric}
                </span>
                <button
                  type="button"
                  onClick={() => stepImage(1)}
                  className="min-h-[44px] px-4 py-2 rounded border border-outline-strong bg-surface text-primary font-label text-label-md hover:bg-surface-container inline-flex items-center gap-1.5"
                >
                  <span>Next</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">chevron_right</span>
                </button>
              </div>
            </div>

            <aside className="lg:col-span-4 bg-surface border border-outline rounded-lg p-6 flex flex-col gap-5">
              <div>
                <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text mb-1">
                  {current.category}
                </p>
                <h1 className="font-display text-headline-lg text-on-surface text-balance">{current.title}</h1>
                <span className="inline-block mt-2 px-3 py-1 rounded-full bg-silk-warm border border-antique-gold/50 font-label text-label-sm text-primary">
                  {current.fabric}
                </span>
              </div>

              <p className="font-body text-body-md text-on-surface-muted text-pretty">{current.caption}</p>

              <div className="bg-surface-container border border-outline rounded p-3.5 flex items-start gap-2.5">
                <span className="material-symbols-outlined text-antique-gold-text shrink-0" aria-hidden="true">info</span>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Curated drape reference #{current.id} of {GALLERY_ITEMS.length} — Lakshy Saree Draping Atelier.
                </p>
              </div>

              <div className="pt-3 border-t border-outline flex flex-col gap-3">
                <Link
                  to={current.serviceRoute}
                  className="min-h-[44px] w-full inline-flex items-center justify-center px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                >
                  Explore This Service
                </Link>
                <Link
                  to="/gallery"
                  className="min-h-[44px] w-full inline-flex items-center justify-center px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                >
                  Return to Gallery
                </Link>
              </div>
            </aside>
          </div>

          <section aria-label="Gallery thumbnails" className="bg-surface border border-outline rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-muted">
                All {GALLERY_ITEMS.length} Portfolio Looks
              </span>
              <span className="font-mono text-body-sm text-antique-gold-text">
                Use ← / → keys or swipe
              </span>
            </div>
            <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2 no-scrollbar">
              {GALLERY_ITEMS.map((it, i) => (
                <button
                  key={it.id}
                  ref={(el) => {
                    thumbRefs.current[i] = el;
                  }}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={
                    i === idx
                      ? 'min-h-[56px] w-44 shrink-0 text-left rounded border-2 border-primary overflow-hidden bg-silk-warm p-1.5 flex items-center gap-2.5'
                      : 'min-h-[56px] w-44 shrink-0 text-left rounded border border-outline overflow-hidden bg-surface p-1.5 flex items-center gap-2.5 hover:border-antique-gold'
                  }
                >
                  <img
                    src={it.image}
                    alt={`${it.title} thumbnail`}
                    className="w-12 h-12 rounded object-cover shrink-0"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] text-antique-gold-text block">#{it.id}</span>
                    <span className="font-label text-label-sm text-on-surface line-clamp-1">{it.title}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>

      <footer className="bg-surface-container border-t border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-body text-body-sm text-on-surface-muted">
          <p>© 2026 Lakshy Saree Draping · 8946092718</p>
          <div className="flex items-center gap-5">
            <Link to="/gallery" className="hover:text-primary">Gallery</Link>
            <Link to="/services" className="hover:text-primary">Services</Link>
            <Link to="/contact" className="hover:text-primary">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
