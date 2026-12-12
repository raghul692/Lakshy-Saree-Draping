const DEFAULT_ALLOWED_ORIGINS = [
  'https://lakshysareedraping.vercel.app',
  'https://www.lakshysareedraping.vercel.app',
];

const LOCAL_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/i;

export function getAllowedOrigins(envValue?: string): string[] {
  const fromEnv = String(envValue || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...fromEnv]));
}

export function isOriginAllowed(origin: string | null, envOrigins?: string): boolean {
  if (!origin) return false;
  if (LOCAL_ORIGIN_RE.test(origin)) return true;
  const allowlist = getAllowedOrigins(envOrigins);
  return allowlist.includes(origin);
}

export function buildCorsHeaders(
  req: Request,
  extraAllowHeaders = '',
  envOrigins?: string
): Record<string, string> {
  const origin = req.headers.get('origin');
  const allowHeaders = [
    'authorization',
    'x-client-info',
    'apikey',
    'content-type',
    ...extraAllowHeaders
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  ].join(', ');

  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': allowHeaders,
    Vary: 'Origin',
  };

  if (origin && isOriginAllowed(origin, envOrigins)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

export function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  corsHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function safeErrorResponse(
  corsHeaders: Record<string, string>,
  status: number,
  error: string,
  code: string,
  requestId: string,
  extra: Record<string, unknown> = {}
): Response {
  return jsonResponse(
    {
      ok: false,
      error,
      code,
      requestId,
      ...extra,
    },
    status,
    corsHeaders
  );
}

export async function readTextWithLimit(
  req: Request,
  maxBytes: number
): Promise<{ ok: true; text: string } | { ok: false; status: number; code: string; error: string }> {
  const contentLength = Number(req.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      ok: false,
      status: 413,
      code: 'PAYLOAD_TOO_LARGE',
      error: 'Request payload exceeds maximum allowed size.',
    };
  }

  if (!req.body) {
    return { ok: true, text: '' };
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // ignore stream cancel errors
        }
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Request payload exceeds maximum allowed size.',
        };
      }
      chunks.push(value);
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder().decode(merged) };
}

export async function readJsonWithLimit(
  req: Request,
  maxBytes = 65536
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; code: string; error: string }
> {
  const rawRes = await readTextWithLimit(req, maxBytes);
  if (!rawRes.ok) return rawRes;
  if (!rawRes.text.trim()) {
    return { ok: false, status: 400, code: 'EMPTY_BODY', error: 'Request body is required.' };
  }
  try {
    const parsed = JSON.parse(rawRes.text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, code: 'INVALID_JSON', error: 'Expected a JSON object payload.' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, code: 'INVALID_JSON', error: 'Invalid JSON request payload.' };
  }
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isValidEmail(email: string): boolean {
  const clean = String(email || '').trim();
  if (!clean || clean.length > 160) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(clean);
}

export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function getIstDateString(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = parts.find((p) => p.type === 'year')?.value || '1970';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

export function formatIstTimestampLabel(now = new Date()): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(now);
}

export function sanitizeDetailsPayload(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const src = raw as Record<string, unknown>;
  const safe: Record<string, unknown> = {};

  const scalarAllowlist: Array<[string, number]> = [
    ['serviceShort', 100],
    ['turnaround', 64],
    ['handoverMethod', 80],
    ['handoverNotes', 600],
    ['foldStyle', 80],
    ['pleatWidth', 64],
    ['dropoffDate', 32],
    ['dropoffTime', 64],
    ['readyDate', 32],
    ['readyTime', 64],
    ['pickupSlot', 64],
    ['preferredTime', 64],
    ['muhurthamTime', 64],
    ['eventDate', 32],
    ['eventType', 120],
    ['venueName', 160],
    ['venueAddress', 300],
    ['venueArea', 120],
    ['venueInstr', 300],
    ['blouseFitNote', 240],
    ['notes', 800],
    ['address', 300],
    ['city', 100],
    ['pincode', 16],
    ['sareeFabric', 80],
    ['drapeStyle', 80],
  ];

  for (const [key, maxLen] of scalarAllowlist) {
    if (src[key] !== undefined && src[key] !== null) {
      const val = String(src[key]).trim();
      if (val) safe[key] = val.slice(0, maxLen);
    }
  }

  for (const numKey of ['qty', 'sareesCount'] as const) {
    if (src[numKey] !== undefined) {
      const n = Number(src[numKey]);
      if (Number.isFinite(n)) {
        safe[numKey] = Math.min(25, Math.max(1, Math.trunc(n)));
      }
    }
  }

  if (src.peopleCount !== undefined) {
    const n = Number(src.peopleCount);
    if (Number.isFinite(n)) {
      safe.peopleCount = Math.min(50, Math.max(1, Math.trunc(n)));
    }
  }

  for (const boolKey of ['mktConsent', 'heavyZari', 'madisar', 'boxFolding'] as const) {
    if (typeof src[boolKey] === 'boolean') {
      safe[boolKey] = src[boolKey];
    }
  }

  if (Array.isArray(src.fabrics)) {
    safe.fabrics = src.fabrics.slice(0, 25).map((item) => {
      const f = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
      return {
        fabric: String(f.fabric || 'Silk Saree').trim().slice(0, 80),
        colour: String(f.colour || '').trim().slice(0, 80),
        handling: String(f.handling || '').trim().slice(0, 240),
      };
    });
  }

  if (Array.isArray(src.extraSessions)) {
    safe.extraSessions = src.extraSessions.slice(0, 14).map((item) => {
      const es = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
      const dateStr = String(es.date || '').trim();
      return {
        name: String(es.name || 'Additional Event Session').trim().slice(0, 100),
        date: isValidCalendarDate(dateStr) ? dateStr : '',
        time: String(es.time || '').trim().slice(0, 64),
        venue: String(es.venue || '').trim().slice(0, 240),
      };
    });
  }

  return safe;
}

export function logStructuredError(
  fn: string,
  requestId: string,
  code: string,
  err: unknown
): void {
  const rawMsg = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  // Redact email addresses, long digit sequences (phones/tokens), and bearer secrets
  const redacted = rawMsg
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted-email]')
    .replace(/(sb_secret_|re_|whsec_|eyJ)[A-Za-z0-9._-]+/g, '[redacted-secret]')
    .replace(/\b\d{8,15}\b/g, '[redacted-digits]')
    .slice(0, 240);

  console.error(JSON.stringify({ fn, requestId, code, detail: redacted }));
}
