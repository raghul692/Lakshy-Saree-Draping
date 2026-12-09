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
