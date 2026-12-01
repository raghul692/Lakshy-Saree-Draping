import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function BackButton({
  fallbackTo = '/',
  label = 'Back',
  className = '',
  alwaysUseFallback = false,
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (!alwaysUseFallback && window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className={`inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary active:scale-[0.98] transition-all duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded ${className}`}
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
      <span>{label}</span>
    </button>
  );
}
