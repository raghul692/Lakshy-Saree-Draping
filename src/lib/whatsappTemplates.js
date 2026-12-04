export const DEFAULT_WHATSAPP_TEMPLATES = {
  booking_confirmation:
    'Hello Lakshy Saree Draping, here is my booking request summary:\nRef: {ref}\nService: {service}\nRequested Date: {date}\nDetails: {details}',
  admin_status_update:
    'Hello {name}, regarding your Lakshy Saree Draping request {ref} ({status}). Studio contact: {phone}',
  appointment_reminder:
    'Namaste {name}, gentle reminder for your Lakshy Saree Draping appointment tomorrow ({date} {time}) — Ref: {ref}.',
  look_enquiry:
    'Namaste Mrs. Poonguzhali! I loved Look #{lookNumber}: "{lookTitle}" ({fabric} · Est. from ₹{price}) from your Lookbook Gallery and would like to enquire about availability.',
};

/**
 * Replaces {token} placeholders inside WhatsApp message templates cleanly.
 * Collapses duplicate newlines or stray spaces when optional tokens are empty.
 */
export function formatWaTemplate(template, vars = {}) {
  const raw = String(template || '');
  return raw
    .replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key) => {
      const val = vars[key];
      return val === undefined || val === null ? '' : String(val);
    })
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]+\)/g, ')')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function normalizeWaPhone(rawPhone, fallback = '918946092718') {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return fallback;
  return digits.length === 10 ? `91${digits}` : digits;
}

export function buildWaUrl(phone, text) {
  const cleanPhone = normalizeWaPhone(phone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(String(text || ''))}`;
}
