import React from 'react';

const PARTICLES = [
  { tx: '-64px', ty: '-54px', rot: '-120deg', color: '#B79A68', size: 7, delay: '0ms' },
  { tx: '68px', ty: '-58px', rot: '130deg', color: '#632C43', size: 6, delay: '40ms' },
  { tx: '-88px', ty: '-18px', rot: '-90deg', color: '#FFEED8', size: 6, delay: '80ms' },
  { tx: '88px', ty: '-22px', rot: '95deg', color: '#B79A68', size: 7, delay: '60ms' },
  { tx: '-42px', ty: '-82px', rot: '-160deg', color: '#632C43', size: 5, delay: '20ms' },
  { tx: '44px', ty: '-84px', rot: '150deg', color: '#B79A68', size: 6, delay: '70ms' },
  { tx: '-20px', ty: '-92px', rot: '-70deg', color: '#FFEED8', size: 5, delay: '50ms' },
  { tx: '22px', ty: '-90px', rot: '80deg', color: '#632C43', size: 5, delay: '90ms' },
  { tx: '-74px', ty: '24px', rot: '-110deg', color: '#B79A68', size: 5, delay: '100ms' },
  { tx: '76px', ty: '22px', rot: '115deg', color: '#FFEED8', size: 6, delay: '110ms' },
  { tx: '-48px', ty: '42px', rot: '-140deg', color: '#632C43', size: 5, delay: '80ms' },
  { tx: '48px', ty: '42px', rot: '140deg', color: '#B79A68', size: 5, delay: '90ms' },
];

export default function ZariConfetti({ active = true }) {
  if (!active) return null;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  return (
    <div className="relative inline-flex items-center justify-center">
      {!reducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="absolute rounded-sm animate-zari-burst"
              style={{
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                '--tx': p.tx,
                '--ty': p.ty,
                '--rot': p.rot,
                animationDelay: p.delay,
              }}
            />
          ))}
        </div>
      )}
      <div className="relative w-16 h-16 rounded-full bg-success-container border border-success/40 text-success flex items-center justify-center shadow-sm">
        <svg viewBox="0 0 36 36" className="w-9 h-9" fill="none" aria-hidden="true">
          <path
            d="M8 18.5L15 25.5L28 11.5"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-check-draw"
          />
        </svg>
      </div>
    </div>
  );
}
