const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let clientPromise = null;
let cachedClient = null;

/**
 * Lazily loads `@supabase/supabase-js` on demand so anonymous public visitors
 * never pay the ~230 KB SDK parse/download cost during initial LCP.
 */
export async function getSupabase() {
  if (!isSupabaseConfigured) return null;
  if (cachedClient) return cachedClient;
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) => {
      cachedClient = createClient(supabaseUrl, supabaseAnonKey);
      return cachedClient;
    });
  }
  return clientPromise;
}

/**
 * Synchronous check for a stored Supabase Auth session token in localStorage.
 */
export function hasStoredSupabaseSession() {
  if (typeof window === 'undefined' || !isSupabaseConfigured) return false;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
        const raw = window.localStorage.getItem(k);
        if (raw && raw.includes('access_token')) return true;
      }
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

/**
 * Lightweight PostgREST GET helper for anonymous public reads on initial page load.
 */
export async function publicRestSelect(table, queryString = 'select=*') {
  if (!isSupabaseConfigured) return { data: null, error: null };
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/${table}?${queryString}`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return { data: null, error: new Error(`HTTP ${res.status}`) };
    const data = await res.json();
    return { data, error: null };
  } catch (err) {
    return { data: null, error: err };
  }
}

/**
 * Lightweight PostgREST RPC helper for anonymous public telemetry without loading `@supabase/supabase-js`.
 */
export async function publicRestRpc(fnName, params = {}) {
  if (!isSupabaseConfigured) return { data: null, error: null };
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/${fnName}`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(params || {}),
    });
    if (!res.ok) return { data: null, error: new Error(`HTTP ${res.status}`) };
    const data = await res.json().catch(() => null);
    return { data, error: null };
  } catch (err) {
    return { data: null, error: err };
  }
}
