import React, { useEffect, useState } from 'react';

export default function NetworkStatusBanner({ mode = 'public' }) {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-warning-container text-on-warning-container border-b border-warning/50 px-4 py-2 text-center font-body text-body-sm flex items-center justify-center gap-2"
    >
      <span className="material-symbols-outlined text-warning text-[18px] shrink-0" aria-hidden="true">
        cloud_off
      </span>
      <span>
        {mode === 'admin'
          ? 'You are offline — avoid saving status or payment updates until your connection resumes.'
          : 'Weak or offline signal detected — your booking draft is safely saved on this device.'}
      </span>
    </div>
  );
}
