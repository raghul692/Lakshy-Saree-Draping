import React, { useEffect, useRef, useState } from 'react';
import BoutiqueImage from '../common/BoutiqueImage';
import ZariDivider from '../common/ZariDivider';

const STAGE_MEDIA = [
  {
    src: '/assets/images/about-silk-zari-folds.webp',
    alt: 'Raw handwoven Kanjeevaram silk saree folds ready for inspection',
    timeMins: 45,
    timeTag: '45 min struggle',
  },
  {
    src: '/assets/images/bridal-pallu-pleat-closeup.webp',
    alt: 'Precision steam-set bridal pallu pleats with zero-damage zari care',
    timeMins: 22,
    timeTag: 'Steam & micro-pleat',
  },
  {
    src: '/assets/images/pre-pleating-box-folded.webp',
    alt: 'Compact travel box-folded silk sarees ready for suitcase transport',
    timeMins: 10,
    timeTag: 'Travel box-folded',
  },
  {
    src: '/assets/images/hero-kanjeevaram-drape.webp',
    alt: 'Effortless 3-minute ready-to-wear Kanjeevaram bridal drape',
    timeMins: 3,
    timeTag: '3 min ready-to-wear',
  },
];

export default function JourneyScrollytelling({ steps = [] }) {
  const sectionRef = useRef(null);
  const pinRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !sectionRef.current) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    let mm = null;
    let cancelled = false;

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !sectionRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        mm = gsap.matchMedia();
        mm.add('(min-width: 768px)', () => {
          const cards = sectionRef.current.querySelectorAll('[data-journey-step]');
          if (!cards.length || !pinRef.current) return;

          ScrollTrigger.create({
            trigger: sectionRef.current,
            start: 'top 96px',
            end: 'bottom bottom',
            pin: pinRef.current,
            pinSpacing: false,
          });

          cards.forEach((card, idx) => {
            ScrollTrigger.create({
              trigger: card,
              start: 'top center',
              end: 'bottom center',
              onEnter: () => setActiveIndex(idx),
              onEnterBack: () => setActiveIndex(idx),
            });
          });
        });
      }
    ).catch(() => {});

    return () => {
      cancelled = true;
      if (mm) mm.revert();
    };
  }, [steps.length]);

  const activeMedia = STAGE_MEDIA[activeIndex] || STAGE_MEDIA[0];
  const progressPct = Math.round(((activeIndex + 1) / Math.max(1, steps.length || 4)) * 100);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="bg-surface py-16 md:py-24 border-b border-outline"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">
            The Atelier Process
          </p>
          <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface mb-3">
            From Heirloom Silk to Effortless Drape
          </h2>
          <ZariDivider />
        </div>

        {/* Desktop: Pinned Scrollytelling | Mobile (<768px): Clean Stacked Cards */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Visual Stage (Pinned on md+) */}
          <div ref={pinRef} className="hidden md:flex md:col-span-6 flex-col gap-4">
            <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden border border-antique-gold/60 bg-surface-container shadow-sm">
              {STAGE_MEDIA.map((media, idx) => (
                <div
                  key={media.src}
                  className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                    idx === activeIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
                  }`}
                >
                  <BoutiqueImage
                    src={media.src}
                    alt={media.alt}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              ))}

              {/* Animated 45 min -> 3 min Draping-Time Meter */}
              <div className="absolute bottom-3 left-3 right-3 z-20 bg-plum-deep/90 backdrop-blur-sm border border-antique-gold/50 rounded-md px-4 py-3 text-on-primary flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-label text-[11px] uppercase tracking-[0.16em] text-antique-gold">
                    Draping Time Transformation
                  </span>
                  <span className="font-mono text-title-md text-gold-container tabular-nums">
                    45 min → {activeMedia.timeMins} min
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-antique-gold to-gold-container transition-all duration-500 ease-out"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-body text-on-primary/80">
                  <span>Stage 0{activeIndex + 1} of 0{steps.length || 4}</span>
                  <span>{activeMedia.timeTag}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Compact Visual + Draping-Time Meter (<768px) */}
          <div className="md:hidden flex flex-col gap-3">
            <div className="relative aspect-[16/10] w-full rounded-lg overflow-hidden border border-antique-gold/50 bg-surface-container">
              <BoutiqueImage
                src={activeMedia.src}
                alt={activeMedia.alt}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-plum-deep/90 backdrop-blur-xs border border-antique-gold/50 rounded-md px-3 py-2 text-on-primary flex items-center justify-between gap-2">
                <span className="font-label text-[10px] uppercase tracking-[0.14em] text-antique-gold">
                  Stage 0{activeIndex + 1} · {activeMedia.timeTag}
                </span>
                <span className="font-mono text-body-sm text-gold-container tabular-nums font-semibold">
                  45 min → {activeMedia.timeMins} min
                </span>
              </div>
            </div>
          </div>

          {/* Right Stage Cards */}
          <div className="md:col-span-6 flex flex-col gap-5 md:gap-8">
            {(steps || []).map((s, idx) => {
              const isActive = idx === activeIndex;
              const stageMedia = STAGE_MEDIA[idx] || STAGE_MEDIA[0];
              return (
                <button
                  key={s.num}
                  type="button"
                  data-journey-step={idx}
                  aria-pressed={isActive}
                  onClick={() => setActiveIndex(idx)}
                  className={`w-full text-left rounded-lg border p-6 flex flex-col gap-3 transition-all duration-300 cursor-pointer md:min-h-[180px] justify-center ${
                    isActive
                      ? 'bg-silk-warm/50 border-antique-gold shadow-sm'
                      : 'bg-background border-outline-strong hover:border-antique-gold/60'
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-2">
                    <span className="font-mono text-title-md text-antique-gold-text">{s.num}</span>
                    <span className="md:hidden font-mono text-[11px] text-primary bg-surface px-2 py-0.5 rounded-full border border-antique-gold/40 tabular-nums">
                      {stageMedia.timeTag}
                    </span>
                    <span className="material-symbols-outlined text-primary" aria-hidden="true">
                      {s.icon}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-md text-on-surface">{s.title}</h3>
                  <span className="font-label text-label-sm text-antique-gold-text">{s.badge}</span>
                  <p className="font-body text-body-sm text-on-surface-muted">{s.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
