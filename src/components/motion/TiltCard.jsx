import React, { useRef, useState } from 'react';

export default function TiltCard({ maxTilt = 6, sheen = true, className = '', children, ...rest }) {
  const cardRef = useRef(null);
  const [style, setStyle] = useState({
    transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) translate3d(0,0,0)',
  });
  const [sheenPos, setSheenPos] = useState({ x: 50, y: 50, opacity: 0 });

  const isReducedOrTouch = () => {
    if (typeof window === 'undefined') return true;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    return reduced || coarse;
  };

  const handleMouseMove = (e) => {
    if (isReducedOrTouch() || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * maxTilt * 2;
    const rotateX = (0.5 - py) * maxTilt * 2;
    setStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -2px, 0)`,
    });
    if (sheen) {
      setSheenPos({ x: Math.round(px * 100), y: Math.round(py * 100), opacity: 1 });
    }
  };

  const handleMouseLeave = () => {
    setStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) translate3d(0,0,0)',
    });
    setSheenPos((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ ...style, transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}
      className={`relative will-change-transform ${className}`}
      {...rest}
    >
      {children}
      {sheen && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: sheenPos.opacity,
            background: `radial-gradient(circle at ${sheenPos.x}% ${sheenPos.y}%, rgba(183, 154, 104, 0.18), transparent 62%)`,
          }}
        />
      )}
    </div>
  );
}
