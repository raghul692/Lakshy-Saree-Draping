import React from 'react';

export default function PulseBadge({ label, tone = 'gold', className = '' }) {
  const styles =
    tone === 'success'
      ? { wrap: 'bg-success-container text-on-success-container border-success/40', dot: 'bg-success' }
      : tone === 'primary'
      ? { wrap: 'bg-primary-container text-on-primary-container border-primary/30', dot: 'bg-primary' }
      : { wrap: 'bg-gold-container text-on-gold-container border-antique-gold/60', dot: 'bg-antique-gold' };

  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border font-label text-label-sm ${styles.wrap} ${className}`}
    >
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        <span className={`animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full opacity-75 ${styles.dot}`} />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${styles.dot}`} />
      </span>
      <span>{label}</span>
    </span>
  );
}
