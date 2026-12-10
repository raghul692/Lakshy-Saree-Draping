/**
 * Shared validation, IST timezone, and URL/route sanitization utilities
 * for Lakshy Saree Draping storefront, booking wizards, and admin UI.
 */

export function getTodayIST(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    // Fallback offset (+05:30 IST) if Intl timezone table is unavailable
    const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
    return new Date(istMs).toISOString().split('T')[0];
  }
}

export function safeDecodeURIComponent(value) {
  try {
    return decodeURIComponent(String(value ?? ''));
  } catch {
    return null;
  }
}

export function sanitizeHttpUrl(rawUrl) {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeInternalRoute(rawRoute, fallback = '/services') {
  const trimmed = String(rawRoute ?? '').trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /^\/[\\/]/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export function isValidBookingPhone(rawPhone) {
  const digits = String(rawPhone ?? '').replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export function isValidEmail(rawEmail, { required = false } = {}) {
  const trimmed = String(rawEmail ?? '').trim();
  if (!trimmed) return !required;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidSareeQty(rawQty, max = 25) {
  const str = String(rawQty ?? '').trim();
  if (!/^\d+$/.test(str)) return false;
  const num = Number(str);
  return Number.isInteger(num) && num >= 1 && num <= max;
}

export function focusFieldById(id) {
  if (typeof document === 'undefined' || !id) return;
  const el = document.getElementById(id);
  if (el && typeof el.focus === 'function') {
    el.focus({ preventScroll: false });
  }
}

export function parseInrAmount(rawVal) {
  if (typeof rawVal === 'number' && Number.isFinite(rawVal)) return Math.round(rawVal);
  const cleaned = String(rawVal ?? '').replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.round(num) : 0;
}

export function formatDisplayDateIST(rawDate, fallback = 'To be confirmed') {
  const str = String(rawDate ?? '').trim();
  if (!str) return fallback;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  try {
    const dt = isoMatch
      ? new Date(Date.UTC(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 6, 30, 0))
      : new Date(str);
    if (Number.isNaN(dt.getTime())) return str;
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(dt);
  } catch {
    return str;
  }
}

export function formatDisplayTime(rawTime) {
  const str = String(rawTime ?? '').trim();
  if (!str) return '';
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(str);
  if (!m) return str;
  const h = Number(m[1]);
  const mins = m[2];
  if (h < 0 || h > 23) return str;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hr12 = h % 12 === 0 ? 12 : h % 12;
  return `${hr12}:${mins} ${suffix}`;
}

export function buildMapsSearchUrl(
  address,
  fallback = 'No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai 600100'
) {
  const q = String(address || '').trim() || fallback;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
