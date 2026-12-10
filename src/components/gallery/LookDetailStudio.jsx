import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import BoutiqueImage from '../common/BoutiqueImage';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useShortlist } from '../../context/ShortlistContext';
import { buildBookingDraftForLook } from '../../hooks/usePortfolioLookbook';
import { trackEvent } from '../../lib/analytics';
import { buildWaUrl, DEFAULT_WHATSAPP_TEMPLATES, formatWaTemplate } from '../../lib/whatsappTemplates';

export default function LookDetailStudio({
  looks,
  activeIndex,
  onSelectIndex,
  onClose = null,
  headingId = 'look-studio-title',
  titleAs = 'h2',
}) {
  const navigate = useNavigate();
  const { savePrePleatingDraft, saveDrapingDraft } = useBooking();
  const { settings, contentBlocks } = useSiteConfig();
  const { isSaved, toggleSave } = useShortlist();

  const [zoomed, setZoomed] = useState(false);
  const [loupeEnabled, setLoupeEnabled] = useState(false);
  const [loupePos, setLoupePos] = useState({ active: false, x: 50, y: 50 });
  const stageRef = useRef(null);
  const touchStartX = useRef(null);
  const thumbRefs = useRef([]);

  const total = looks.length;
  const safeIdx = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const current = looks[safeIdx];

  const stepImage = (delta) => {
    setZoomed(false);
    setLoupePos((p) => ({ ...p, active: false }));
    if (total > 0) onSelectIndex((safeIdx + delta + total) % total);
  };

  useEffect(() => {
    setZoomed(false);
    setLoupePos((p) => ({ ...p, active: false }));
    const el = thumbRefs.current[safeIdx];
    if (el && typeof el.scrollIntoView === 'function') {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [safeIdx]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = String(e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      if (e.key === 'ArrowLeft') stepImage(-1);
      else if (e.key === 'ArrowRight') stepImage(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeIdx, total]);

  if (!current) return null;

  const saved = isSaved(current.lookKey);
  const lookMessage = formatWaTemplate(
    contentBlocks.whatsapp_templates?.look_enquiry || DEFAULT_WHATSAPP_TEMPLATES.look_enquiry,
    {
      lookNumber: current.displayNumber,
      lookTitle: current.title,
      fabric: current.fabric,
      price: Number(current.startingPrice || 0).toLocaleString('en-IN'),
      service: current.serviceBadge,
    }
  );
  const waHref = buildWaUrl(settings.studio_whatsapp, lookMessage);

  const handleBookLook = () => {
    const draft = buildBookingDraftForLook(current);
    if (draft.mode === 'pre-pleating') {
      savePrePleatingDraft(draft.patch);
    } else {
      saveDrapingDraft(draft.patch);
    }
    trackEvent('gallery_book_look_click', {
      look_key: current.lookKey,
      service_mode: draft.mode,
    });
    if (onClose) onClose();
    navigate(draft.route);
  };

  const updateLoupeCoords = (clientX, clientY) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((clientX - rect.left) / Math.max(1, rect.width)) * 100));
    const y = Math.min(100, Math.max(0, ((clientY - rect.top) / Math.max(1, rect.height)) * 100));
    setLoupePos({ active: true, x, y });
  };

  const handleTouchStart = (e) => {
    if (loupeEnabled && e.touches[0]) {
      updateLoupeCoords(e.touches[0].clientX, e.touches[0].clientY);
      return;
    }
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchMove = (e) => {
    if (loupeEnabled && e.touches[0]) {
      updateLoupeCoords(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchEnd = (e) => {
    if (loupeEnabled) {
      setLoupePos((p) => ({ ...p, active: false }));
      return;
    }
    if (touchStartX.current === null) return;
    const deltaX = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    if (Math.abs(deltaX) > 45) stepImage(deltaX < 0 ? 1 : -1);
    touchStartX.current = null;
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Visual Stage */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div
            ref={stageRef}
            className={`relative aspect-[3/4] max-h-[68dvh] w-full mx-auto bg-surface-container rounded-lg overflow-hidden border border-antique-gold/35 select-none ${
              loupeEnabled ? 'touch-none cursor-crosshair' : 'touch-pan-y'
            }`}
            onMouseMove={(e) => {
              if (loupeEnabled) updateLoupeCoords(e.clientX, e.clientY);
            }}
            onMouseLeave={() => {
              if (loupeEnabled) setLoupePos((p) => ({ ...p, active: false }));
            }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <BoutiqueImage
              src={current.image}
              alt={current.alt || current.title}
              loading="eager"
              className={`w-full h-full object-cover object-top transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-[50%_28%] ${
                zoomed ? 'scale-[1.65] cursor-zoom-out' : loupeEnabled ? 'scale-100 cursor-crosshair' : 'scale-100 cursor-zoom-in'
              }`}
              onClick={() => {
                if (!loupeEnabled) setZoomed((z) => !z);
              }}
            />

            {/* Antique-Gold Rimmed Magnifier Loupe (2.2x) */}
            {loupeEnabled && loupePos.active && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-20 w-36 h-36 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-antique-gold shadow-xl ring-2 ring-surface/80 bg-no-repeat"
                style={{
                  left: `${loupePos.x}%`,
                  top: `${loupePos.y}%`,
                  backgroundImage: `url("${current.image}")`,
                  backgroundSize: '220% 220%',
                  backgroundPosition: `${loupePos.x}% ${loupePos.y}%`,
                }}
              />
            )}

            {/* Top Controls: Counter + Loupe + Zoom */}
            <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between pointer-events-none">
              <span className="px-2.5 py-1 rounded-full bg-plum-deep/85 text-on-primary font-mono text-[11px] tabular-nums backdrop-blur-xs">
                {safeIdx + 1} / {total}
              </span>
              <div className="flex items-center gap-2 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => {
                    setLoupeEnabled((v) => !v);
                    setZoomed(false);
                    setLoupePos((p) => ({ ...p, active: false }));
                  }}
                  aria-pressed={loupeEnabled}
                  aria-label={loupeEnabled ? 'Disable 2.2x magnifier loupe' : 'Enable 2.2x magnifier loupe'}
                  className={`min-w-[44px] min-h-[44px] px-3 rounded-full border font-label text-[12px] inline-flex items-center gap-1 shadow-xs transition-colors ${
                    loupeEnabled
                      ? 'bg-primary text-on-primary border-antique-gold'
                      : 'bg-surface/90 border-antique-gold/50 text-primary hover:bg-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">search</span>
                  <span className="hidden sm:inline">{loupeEnabled ? 'Loupe On' : 'Loupe 2.2×'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoupeEnabled(false);
                    setZoomed((z) => !z);
                  }}
                  aria-pressed={zoomed}
                  aria-label={zoomed ? 'Zoom out image' : 'Zoom in to inspect pleats'}
                  className="min-w-[44px] min-h-[44px] px-3 rounded-full bg-surface/90 border border-antique-gold/50 text-primary font-label text-[12px] inline-flex items-center gap-1 shadow-xs hover:bg-surface"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {zoomed ? 'zoom_out' : 'zoom_in'}
                  </span>
                  <span className="hidden sm:inline">{zoomed ? 'Reset' : 'Zoom'}</span>
                </button>
              </div>
            </div>

            {/* Prev / Next Chevrons */}
            <button
              type="button"
              onClick={() => stepImage(-1)}
              aria-label="Previous saree look"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-surface/90 border border-antique-gold/40 text-primary flex items-center justify-center shadow-sm hover:bg-surface"
            >
              <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={() => stepImage(1)}
              aria-label="Next saree look"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-surface/90 border border-antique-gold/40 text-primary flex items-center justify-center shadow-sm hover:bg-surface"
            >
              <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
            </button>
          </div>

          {/* Filmstrip Thumbnails */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {looks.map((it, i) => (
              <button
                key={it.lookKey}
                ref={(el) => {
                  thumbRefs.current[i] = el;
                }}
                type="button"
                aria-current={i === safeIdx ? 'true' : undefined}
                onClick={() => onSelectIndex(i)}
                aria-label={`View ${it.title}`}
                className={`shrink-0 w-14 h-[74px] rounded overflow-hidden border transition-all ${
                  i === safeIdx
                    ? 'border-2 border-primary ring-1 ring-antique-gold'
                    : 'border-outline opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={it.image}
                  alt=""
                  className="w-full h-full object-cover object-top"
                  loading="lazy"
                  decoding="async"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right E-Commerce Style & Booking Panel */}
        <aside className="lg:col-span-5 flex flex-col gap-5 bg-surface border border-outline rounded-lg p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-silk-warm border border-antique-gold/50 font-label text-[11px] uppercase tracking-wider text-primary">
              {current.serviceBadge}
            </span>
            <span className="font-mono text-[12px] text-antique-gold-text tabular-nums">
              Look #{current.displayNumber}
            </span>
          </div>

          <div>
            <p className="font-label text-label-sm uppercase tracking-[0.16em] text-antique-gold-text mb-1">
              {current.fabric}
            </p>
            {React.createElement(
              titleAs,
              {
                id: headingId,
                className: 'font-display text-display-md-mobile md:text-display-md text-on-surface text-balance',
              },
              current.title
            )}
          </div>

          <p className="font-body text-body-md text-on-surface-muted text-pretty">
            {current.caption}
          </p>

          {/* Draping & Fit Breakdown */}
          <div className="bg-surface-container-low border border-outline rounded-md p-4 flex flex-col gap-2">
            <span className="font-label text-label-sm uppercase tracking-wider text-on-surface">
              Draping &amp; Finish Specifications
            </span>
            <ul className="flex flex-col gap-1.5 text-body-sm text-on-surface-muted">
              {current.fitSpecs.map((spec) => (
                <li key={spec} className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-[16px] text-antique-gold-text shrink-0 mt-0.5" aria-hidden="true">
                    check_circle
                  </span>
                  <span>{spec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Live Starting Price Card */}
          <div className="rounded-md bg-plum-deep text-on-primary p-4 border border-antique-gold/40 flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-label text-label-sm uppercase tracking-wider text-antique-gold">
                Starting Rate
              </span>
              <span className="font-display text-headline-lg text-gold-container tabular-nums">
                From ₹{current.startingPrice.toLocaleString('en-IN')}{' '}
                <span className="font-body text-[12px] text-on-primary/80 font-normal">
                  / {current.priceUnit}
                </span>
              </span>
            </div>
            <p className="font-body text-[12px] text-on-primary/80 tabular-nums">
              Save {settings.discount_tier_5_pct ?? 10}% on 5+ sarees · {settings.discount_tier_10_pct ?? 15}% on 10+ sarees.
            </p>
          </div>

          {/* Primary Conversion CTAs */}
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleBookLook}
              className="btn-sheen min-h-[48px] w-full px-5 py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary inline-flex items-center justify-center gap-2 transition-colors duration-state-change"
            >
              <span>Book This Exact Style</span>
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_forward</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={saved}
                onClick={() => toggleSave(current.lookKey, current.title)}
                className={`min-h-[44px] px-3 rounded border font-label text-label-sm inline-flex items-center justify-center gap-1.5 transition-colors ${
                  saved
                    ? 'bg-silk-warm border-antique-gold text-primary'
                    : 'bg-surface border-outline-strong text-on-surface hover:border-antique-gold'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  style={{ fontVariationSettings: saved ? "'FILL' 1" : "'FILL' 0" }}
                  aria-hidden="true"
                >
                  bookmark
                </span>
                <span>{saved ? 'Saved' : 'Save Look'}</span>
              </button>

              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_cta_click', { source_page: 'gallery_look_detail' })}
                className="min-h-[44px] px-3 rounded border border-success/50 bg-success-container text-on-success-container font-label text-label-sm inline-flex items-center justify-center gap-1.5 hover:opacity-90"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
                <span>Ask WhatsApp</span>
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
