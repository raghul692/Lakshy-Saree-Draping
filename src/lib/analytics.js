import { isSupabaseConfigured, publicRestRpc } from './supabaseClient';

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID;
let initialized = false;
let scriptInjected = false;
let lastTrackedPath = '';

const FIRST_PARTY_ALLOWED_EVENTS = new Set([
  'page_view',
  'service_view',
  'price_estimator_used',
  'bundle_builder_used',
  'booking_started',
  'booking_step_completed',
  'booking_submitted',
  'booking_failed',
  'whatsapp_cta_click',
  'review_submitted',
  'enquiry_submitted',
]);

export function getAnonymousSessionHash() {
  if (typeof window === 'undefined') return 'ssr_session';
  try {
    let sid = window.sessionStorage.getItem('lsd_anon_sid');
    if (!sid) {
      sid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem('lsd_anon_sid', sid);
    }
    const utcDay = new Date().toISOString().slice(0, 10);
    return `${utcDay}_${sid}`.slice(0, 64);
  } catch {
    return `anon_${Date.now().toString(36)}`;
  }
}

export function trackFirstPartyEvent(eventType, meta = {}, serviceSlug = '') {
  if (typeof window === 'undefined' || !isSupabaseConfigured) return;
  if (!FIRST_PARTY_ALLOWED_EVENTS.has(eventType)) return;
  const pathname = window.location.pathname || '/';
  if (pathname.startsWith('/admin')) return;

  let refDomain = '';
  try {
    if (document.referrer) {
      const refUrl = new URL(document.referrer);
      if (refUrl.hostname && refUrl.hostname !== window.location.hostname) {
        refDomain = refUrl.hostname.toLowerCase();
      }
    }
  } catch {
    refDomain = '';
  }

  const deviceType = window.innerWidth < 768 ? 'Mobile' : 'Desktop';
  const safeMeta = {};
  if (meta && typeof meta === 'object') {
    for (const k of ['step', 'mode', 'saree_count_bucket', 'occasion', 'tier', 'express', 'source', 'cta']) {
      if (meta[k] != null && String(meta[k]).trim() !== '') {
        safeMeta[k] = String(meta[k]).slice(0, 64);
      }
    }
  }

  publicRestRpc('track_public_event', {
    p_session_hash: getAnonymousSessionHash(),
    p_event_type: eventType,
    p_route_path: pathname,
    p_referrer_domain: refDomain,
    p_device_type: deviceType,
    p_service_slug: String(serviceSlug || '').slice(0, 80),
    p_meta: safeMeta,
  }).catch(() => {});
}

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
    window.setTimeout(loadGtagScript, 6500);
  };
  if (document.readyState === 'complete') {
    scheduleIdle();
  } else {
    window.addEventListener('load', scheduleIdle, { once: true });
  }
}

export function trackPageView(pagePath) {
  if (typeof window === 'undefined') return;
  const cleanPath = String(pagePath || '/').split('?')[0];
  if (!cleanPath.startsWith('/admin') && lastTrackedPath !== cleanPath) {
    lastTrackedPath = cleanPath;
    trackFirstPartyEvent('page_view');
  }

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
  if (FIRST_PARTY_ALLOWED_EVENTS.has(eventName)) {
    trackFirstPartyEvent(eventName, params, params.service_slug || '');
  }
  if (GA_ID && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  } else if (import.meta.env.DEV) {
    console.info(`[GA4 debug] ${eventName}`, params);
  }
}
