const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID;
let initialized = false;
let scriptInjected = false;

function loadGtagScript() {
  if (typeof window === 'undefined' || scriptInjected || !GA_ID) return;
  scriptInjected = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
}

export function initGA() {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  if (!GA_ID) {
    if (import.meta.env.DEV) {
      console.info('[GA4 debug] VITE_GA_MEASUREMENT_ID not set — logging events to console.');
    }
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { send_page_view: false });

  // Defer third-party GTM script until first interaction or post-load idle window so LCP/TBT stay fast
  const trigger = () => {
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((ev) =>
      window.removeEventListener(ev, trigger)
    );
    loadGtagScript();
  };
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((ev) =>
    window.addEventListener(ev, trigger, { once: true, passive: true })
  );

  const scheduleIdle = () => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => loadGtagScript(), { timeout: 3500 });
    } else {
      window.setTimeout(loadGtagScript, 2500);
    }
  };
  if (document.readyState === 'complete') {
    scheduleIdle();
  } else {
    window.addEventListener('load', scheduleIdle, { once: true });
  }
}

export function trackPageView(pagePath) {
  if (typeof window === 'undefined') return;
  if (GA_ID && typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: pagePath,
      page_title: document.title,
    });
  } else if (import.meta.env.DEV) {
    console.info('[GA4 debug] page_view', { page_path: pagePath });
  }
}

export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined') return;
  if (GA_ID && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  } else if (import.meta.env.DEV) {
    console.info(`[GA4 debug] ${eventName}`, params);
  }
}
