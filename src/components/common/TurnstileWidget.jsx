import React, { useEffect, useRef } from 'react';

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';

export default function TurnstileWidget({ onToken, honeypot, onHoneypotChange }) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!SITE_KEY || typeof window === 'undefined') return undefined;

    let cancelled = false;
    let existingScript = null;
    const renderWidget = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current !== null) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        theme: 'light',
        callback: (token) => onTokenRef.current?.(token),
        'expired-callback': () => onTokenRef.current?.(''),
        'error-callback': () => onTokenRef.current?.(''),
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      existingScript = document.querySelector('script[data-turnstile-script]');
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.setAttribute('data-turnstile-script', '1');
        script.addEventListener('load', renderWidget, { once: true });
        document.head.appendChild(script);
        existingScript = script;
      } else {
        existingScript.addEventListener('load', renderWidget, { once: true });
      }
    }

    return () => {
      cancelled = true;
      if (existingScript) {
        existingScript.removeEventListener('load', renderWidget);
      }
      if (widgetIdRef.current !== null && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
        widgetIdRef.current = null;
      }
    };
  }, []);

  return (
    <div className="flex flex-col gap-2">
      {/* Honeypot field: hidden from real users, catches automated bots */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="website_url_hp">Leave this field empty</label>
        <input
          id="website_url_hp"
          name="website_url_hp"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot || ''}
          onChange={(e) => onHoneypotChange?.(e.target.value)}
        />
      </div>

      {SITE_KEY ? (
        <div ref={containerRef} className="min-h-[65px]" />
      ) : (
        <div className="flex items-center gap-2 text-body-sm text-on-surface-muted font-body">
          <span className="material-symbols-outlined text-success text-title-md" aria-hidden="true">verified_user</span>
          <span>Protected by server-side rate-limiting &amp; spam verification</span>
        </div>
      )}
    </div>
  );
}
