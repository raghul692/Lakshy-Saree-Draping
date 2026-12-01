import React from 'react';

export default function SkeletonLoader({ variant = 'card', count = 1, className = '' }) {
  const items = Array.from({ length: count });

  if (variant === 'kpi') {
    return (
      <>
        {items.map((_, idx) => (
          <div
            key={idx}
            aria-hidden="true"
            className={`bg-surface border border-outline rounded-lg p-4 flex flex-col gap-2 ${className}`}
          >
            <div className="h-3 w-16 rounded skeleton-shimmer" />
            <div className="h-8 w-12 rounded skeleton-shimmer" />
            <div className="h-3 w-24 rounded skeleton-shimmer" />
          </div>
        ))}
      </>
    );
  }

  if (variant === 'row') {
    return (
      <div aria-hidden="true" className={`flex flex-col gap-3 ${className}`}>
        {items.map((_, idx) => (
          <div key={idx} className="bg-surface border border-outline rounded-lg p-4 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-2 flex-1">
              <div className="h-4 w-32 rounded skeleton-shimmer" />
              <div className="h-3 w-48 max-w-full rounded skeleton-shimmer" />
            </div>
            <div className="h-6 w-20 rounded-full skeleton-shimmer shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      {items.map((_, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className={`bg-surface border border-outline rounded-lg overflow-hidden flex flex-col ${className}`}
        >
          <div className="aspect-[4/3] w-full skeleton-shimmer" />
          <div className="p-5 flex flex-col gap-2.5">
            <div className="h-3 w-24 rounded skeleton-shimmer" />
            <div className="h-5 w-3/4 rounded skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded skeleton-shimmer" />
          </div>
        </div>
      ))}
    </>
  );
}
