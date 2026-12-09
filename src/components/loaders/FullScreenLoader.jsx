import React from 'react';

export default function FullScreenLoader({ isVisible = true, message = 'Lakshy Saree Draping' }) {
  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background/95 backdrop-blur-sm text-on-surface px-4 transition-opacity duration-300"
    >
      <div className="relative flex items-center justify-center w-20 h-20 rounded-full border border-antique-gold/60 bg-[#310A1F] p-2.5 shadow-sm">
        <span
          aria-hidden="true"
          className="absolute -inset-1.5 rounded-full border border-antique-gold/30 animate-pulse motion-reduce:animate-none"
        />
        <img
          src="/assets/logo/lakshy-logo-mark.webp"
          alt=""
          className="w-full h-full object-contain rounded-full"
        />
      </div>
      <p className="font-label text-label-md uppercase tracking-[0.22em] text-antique-gold-text">
        {message}
      </p>
      <span className="sr-only">Loading page...</span>
    </div>
  );
}
