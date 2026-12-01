import React, { useEffect, useRef, useState } from 'react';

export default function HeroParallax({ frameSlot, imageSlot, badgeSlot, className = '' }) {
  const wrapRef = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0, scrollY: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    let rafId = null;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        const sy = Math.min(40, window.scrollY * 0.06);
        setOffset((prev) => ({ ...prev, scrollY: sy }));
        rafId = null;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleMouseMove = (e) => {
    if (typeof window === 'undefined' || !wrapRef.current) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia?.('(pointer: coarse)').matches) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setOffset((prev) => ({ ...prev, x: nx * 14, y: ny * 14 }));
  };

  const handleMouseLeave = () => {
    setOffset((prev) => ({ ...prev, x: 0, y: 0 }));
  };

  return (
    <div
      ref={wrapRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full max-w-lg group ${className}`}
    >
      {frameSlot && (
        <div
          style={{
            transform: `translate3d(${(-offset.x * 0.6).toFixed(1)}px, ${(-offset.y * 0.6 - offset.scrollY * 0.35).toFixed(1)}px, 0)`,
            transition: 'transform 250ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {frameSlot}
        </div>
      )}
      <div
        style={{
          transform: `translate3d(${(offset.x * 0.25).toFixed(1)}px, ${(offset.y * 0.25).toFixed(1)}px, 0)`,
          transition: 'transform 250ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {imageSlot}
      </div>
      {badgeSlot && (
        <div
          style={{
            transform: `translate3d(${(offset.x * 0.85).toFixed(1)}px, ${(offset.y * 0.85 + offset.scrollY * 0.3).toFixed(1)}px, 0)`,
            transition: 'transform 250ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {badgeSlot}
        </div>
      )}
    </div>
  );
}
