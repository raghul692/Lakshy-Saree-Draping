import React from 'react';

export default function LoadingButton({
  loading = false,
  loadingText = 'Processing...',
  variant = 'primary',
  className = '',
  disabled = false,
  children,
  ...rest
}) {
  const variantClasses =
    variant === 'secondary'
      ? 'bg-surface border border-antique-gold text-primary hover:bg-silk-warm'
      : variant === 'gold'
      ? 'bg-antique-gold text-plum-deep hover:opacity-95'
      : 'bg-primary text-on-primary hover:bg-secondary border border-antique-gold/30';

  return (
    <button
      disabled={disabled || loading}
      aria-busy={loading}
      className={`btn-sheen relative inline-grid place-items-center min-h-[44px] px-6 py-2.5 rounded font-label text-label-lg transition-all duration-state-change active:scale-[0.97] disabled:opacity-75 disabled:cursor-not-allowed ${variantClasses} ${className}`}
      {...rest}
    >
      <span className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 ${loading ? 'invisible' : 'visible'}`}>
        {children}
      </span>
      {loading && (
        <span className="col-start-1 row-start-1 inline-flex items-center justify-center gap-2">
          <span
            className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0"
            aria-hidden="true"
          />
          <span>{loadingText}</span>
        </span>
      )}
    </button>
  );
}
