import React from 'react';

export default function FullScreenLoader({ isVisible = true, message = 'Lakshy Saree Draping' }) {
  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background/95 backdrop-blur-sm text-on-surface px-4 transition-opacity duration-300"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className="w-16 h-16"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="12" fill="#F8F5EF" />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="9"
          stroke="#B79A68"
          strokeWidth="1.5"
          className="animate-crest-draw"
        />
        <path
          d="M20 44C20 31 24 21 32 16C40 21 44 31 44 44"
          stroke="#632C43"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="animate-crest-draw"
        />
        <path
          d="M24 44C25.5 34 28.5 26 32 22C35.5 26 38.5 34 40 44"
          stroke="#B79A68"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="animate-crest-draw"
        />
        <circle cx="32" cy="14" r="2.2" fill="#B79A68" />
        <path
          d="M18 46.5H46"
          stroke="#632C43"
          strokeWidth="2"
          strokeLinecap="round"
          className="animate-crest-draw"
        />
      </svg>
      <p className="font-label text-label-md uppercase tracking-[0.22em] text-antique-gold-text">
        {message}
      </p>
      <span className="sr-only">Loading page...</span>
    </div>
  );
}
