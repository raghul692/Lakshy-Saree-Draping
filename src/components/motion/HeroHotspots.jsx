import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const HOTSPOTS = [
  {
    id: 'micro-pinning',
    label: 'Zero-Damage Micro-Pinning',
    detail: 'Concealed micro-pins protect delicate pure-silk & gold zari borders from snags.',
    ctaLabel: 'Book This Style →',
    to: '/booking/draping/step-1',
    posClass: 'top-[26%] left-[58%]',
    alignClass: 'right-0 sm:left-1/2 sm:-translate-x-1/2',
  },
  {
    id: 'six-pleat',
    label: 'Calibrated 6-Pleat Fold',
    detail: 'Balanced shoulder pallu width steam-set to your exact height and posture.',
    ctaLabel: 'Book This Style →',
    to: '/booking/pre-pleating/step-1',
    posClass: 'top-[49%] left-[42%]',
    alignClass: 'left-0 sm:left-1/2 sm:-translate-x-1/2',
  },
  {
    id: 'waist-contour',
    label: 'Waist & Pallu Contour',
    detail: 'Movement-proof, crisp waist pleats tailored for 12+ hour Muhurtham ceremonies.',
    ctaLabel: 'Book This Style →',
    to: '/booking/draping/step-1',
    posClass: 'top-[71%] left-[54%]',
    alignClass: 'right-0 sm:left-1/2 sm:-translate-x-1/2',
  },
];

export default function HeroHotspots() {
  const [activeId, setActiveId] = useState(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!activeId) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveId(null);
    };
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setActiveId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDocClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDocClick);
    };
  }, [activeId]);

  return (
    <div ref={wrapRef} className="absolute inset-0 z-20 pointer-events-none">
      {HOTSPOTS.map((spot) => {
        const isOpen = activeId === spot.id;
        return (
          <div
            key={spot.id}
            onMouseLeave={() => {
              if (window.matchMedia?.('(pointer: fine)').matches && isOpen) setActiveId(null);
            }}
            className={`absolute ${spot.posClass} -translate-x-1/2 -translate-y-1/2 pointer-events-auto`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-label={spot.label}
              onClick={() => setActiveId((prev) => (prev === spot.id ? null : spot.id))}
              onMouseEnter={() => {
                if (window.matchMedia?.('(pointer: fine)').matches) setActiveId(spot.id);
              }}
              className="group/pin relative min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-antique-gold"
            >
              <span
                aria-hidden="true"
                className="absolute inset-1 rounded-full bg-antique-gold/45 animate-ping motion-reduce:animate-none"
              />
              <span
                aria-hidden="true"
                className={`relative w-3.5 h-3.5 rounded-full border-2 border-surface shadow-sm transition-transform duration-200 ${
                  isOpen ? 'bg-primary scale-125' : 'bg-antique-gold group-hover/pin:scale-110'
                }`}
              />
            </button>

            {isOpen && (
              <div
                role="region"
                aria-label={spot.label}
                className={`absolute bottom-full mb-2.5 ${spot.alignClass} w-56 sm:w-64 rounded-lg bg-surface/95 backdrop-blur-md border border-antique-gold/70 p-3.5 shadow-lg text-left z-30`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="font-label text-label-sm uppercase tracking-wider text-primary font-semibold">
                    {spot.label}
                  </p>
                  <button
                    type="button"
                    aria-label="Close hotspot detail"
                    onClick={() => setActiveId(null)}
                    className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 inline-flex items-center justify-center text-on-surface-muted hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                  </button>
                </div>
                <p className="font-body text-[12px] text-on-surface-muted leading-snug mb-2.5">
                  {spot.detail}
                </p>
                <Link
                  to={spot.to}
                  className="inline-flex items-center gap-1 min-h-[44px] font-label text-[12px] text-primary hover:text-secondary font-semibold underline underline-offset-2"
                >
                  {spot.ctaLabel}
                </Link>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
