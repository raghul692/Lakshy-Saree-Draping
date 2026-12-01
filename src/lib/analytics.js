const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID;
let initialized = false;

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

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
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
