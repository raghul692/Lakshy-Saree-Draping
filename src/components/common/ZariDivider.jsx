import React from 'react';

export default function ZariDivider({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-4 py-2 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 max-w-[120px] bg-antique-gold/40" />
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-antique-gold shrink-0">
        <path d="M10 1L13.5 10L10 19L6.5 10L10 1Z" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="10" cy="10" r="1.8" fill="currentColor" />
      </svg>
      <span className="h-px flex-1 max-w-[120px] bg-antique-gold/40" />
    </div>
  );
}
