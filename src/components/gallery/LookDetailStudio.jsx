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
}) {
  const navigate = useNavigate();
  const { savePrePleatingDraft, saveDrapingDraft } = useBooking();
  const { settings, contentBlocks } = useSiteConfig();
  const { isSaved, toggleSave } = useShortlist();

  const [zoomed, setZoomed] = useState(false);
  const touchStartX = useRef(null);
  const thumbRefs = useRef([]);

  const total = looks.length;
  const safeIdx = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const current = looks[safeIdx];

  const stepImage = (delta) => {
    setZoomed(false);
    if (total > 0) onSelectIndex((safeIdx + delta + total) % total);
  };

  useEffect(() => {
    setZoomed(false);
    const el = thumbRefs.current[safeIdx];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [safeIdx]);

  useEffect(() => {
    const onKeyDown = (e) => {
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

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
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
            className="relative aspect-[3/4] max-h-[68dvh] w-full mx-auto bg-surface-container rounded-lg overflow-hidden border border-antique-gold/35 select-none touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <BoutiqueImage
              src={current.image}
              alt={current.alt || current.title}
              loading="eager"
              className={`w-full h-full object-cover object-top transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-[50%_28%] ${
                zoomed ? 'scale-[1.65] cursor-zoom-out' : 'scale-100 cursor-zoom-in'
              }`}
              onClick={() => setZoomed((z) => !z)}
            />

            {/* Top Controls: Counter + Zoom */}
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
              <span className="px-2.5 py-1 rounded-full bg-plum-deep/85 text-on-primary font-mono text-[11px] tabular-nums backdrop-blur-xs">
                {safeIdx + 1} / {total}
              </span>
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Zoom out image' : 'Zoom in to inspect pleats'}
                className="pointer-events-auto min-w-[40px] min-h-[40px] px-3 rounded-full bg-surface/90 border border-antique-gold/50 text-primary font-label text-[12px] inline-flex items-center gap-1 shadow-xs hover:bg-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {zoomed ? 'zoom_out' : 'zoom_in'}
                </span>
                <span className="hidden sm:inline">{zoomed ? 'Reset' : 'Zoom'}</span>
              </button>
            </div>

            {/* Prev / Next Chevrons */}
            <button
              type="button"
              onClick={() => stepImage(-1)}
              aria-label="Previous saree look"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-surface/90 border border-antique-gold/40 text-primary flex items-center justify-center shadow-sm hover:bg-surface"
            >
              <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={() => stepImage(1)}
              aria-label="Next saree look"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-surface/90 border border-antique-gold/40 text-primary flex items-center justify-center shadow-sm hover:bg-surface"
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
            <h2 id={headingId} className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
              {current.title}
            </h2>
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
