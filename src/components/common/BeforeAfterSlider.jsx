import React, { useState } from 'react';

export default function BeforeAfterSlider({
  beforeImg = '/assets/images/about-silk-zari-folds.webp',
  beforeSrcSet = '/assets/images/about-silk-zari-folds-480w.webp 480w, /assets/images/about-silk-zari-folds-800w.webp 800w',
  beforeAlt = 'Unpleated handwoven Kanjeevaram silk saree folds',
  beforeLabel = 'Unpleated Silk',
  afterImg = '/assets/images/pre-pleating-box-folded.webp',
  afterSrcSet = '/assets/images/pre-pleating-box-folded-480w.webp 480w, /assets/images/pre-pleating-box-folded-800w.webp 800w',
  afterAlt = 'Precision pre-pleated and box-folded silk sarees ready to wear',
  afterLabel = 'Pre-Pleated & Box-Folded',
}) {
  const [pos, setPos] = useState(52);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden border border-antique-gold/50 bg-surface-container select-none">
        {/* After (Base Layer) */}
        <img
          src={afterImg}
          srcSet={afterSrcSet}
          sizes="(max-width: 1023px) 92vw, 620px"
          width={800}
          height={597}
          alt={afterAlt}
          className="absolute inset-0 w-full h-full object-cover"
          loading="lazy"
          decoding="async"
        />

        {/* Before (Clipped Layer) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img
            src={beforeImg}
            srcSet={beforeSrcSet}
            sizes="(max-width: 1023px) 92vw, 620px"
            width={800}
            height={597}
            alt={beforeAlt}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </div>

        {/* Labels */}
        <span className="absolute top-3 left-3 max-w-[40%] truncate px-2 sm:px-2.5 py-1 rounded bg-plum-deep/90 text-on-primary font-label text-[11px] sm:text-label-sm tracking-wide pointer-events-none">
          {beforeLabel}
        </span>
        <span className="absolute top-3 right-3 max-w-[40%] truncate px-2 sm:px-2.5 py-1 rounded bg-surface/95 border border-antique-gold/60 text-primary font-label text-[11px] sm:text-label-sm tracking-wide pointer-events-none">
          {afterLabel}
        </span>

        {/* Divider Handle */}
        <div
          className="absolute inset-y-0 w-0.5 bg-surface pointer-events-none"
          style={{ left: `${pos}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-surface border-2 border-antique-gold text-primary flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">compare_arrows</span>
          </div>
        </div>

        {/* Accessible Range Overlay */}
        <input
          type="range"
          min="5"
          max="95"
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Compare unpleated silk vs pre-pleated ready-to-wear saree"
          aria-valuetext={`${pos}% ${beforeLabel}, ${100 - pos}% ${afterLabel}`}
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize touch-none"
        />
      </div>
      <div className="flex items-center justify-between font-body text-body-sm text-on-surface-muted px-1">
        <span>Drag slider to compare</span>
        <span className="font-mono text-antique-gold-text">{pos}% / {100 - pos}%</span>
      </div>
    </div>
  );
}
