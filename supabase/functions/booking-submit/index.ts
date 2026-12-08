import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function jsonRes(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonRes({ ok: false, error: 'Method not allowed' }, 405);
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return jsonRes({ ok: false, error: 'Invalid JSON payload' }, 400);
    }

    // 1. Honeypot check (bots fill hidden website/company fields)
    if (String(body.honeypot || '').trim() !== '') {
      return jsonRes({ ok: false, error: 'Spam detected' }, 400);
    }

    const name = String(body.name || '').trim();
    const cc = String(body.cc || '+91').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const service = String(body.service || 'Saree Service').trim();
    const serviceMode = String(body.serviceMode || (service.toLowerCase().includes('drap') ? 'draping' : 'pre-pleating')).trim();
    const date = String(body.date || '').trim();
    const time = String(body.time || '').trim();
    const qtyLabel = String(body.qtyLabel || '').trim();
    const extra = String(body.extra || '').trim();
    const contactMethod = String(body.contactMethod || 'WhatsApp').trim();
    const turnstileToken = String(body.turnstileToken || '').trim();

    if (name.length < 2 || name.length > 120) {
      return jsonRes({ ok: false, error: 'Please enter a valid customer name.' }, 400);
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      return jsonRes({ ok: false, error: 'Please enter a valid phone number.' }, 400);
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return jsonRes({ ok: false, error: 'Please select a valid date (YYYY-MM-DD).' }, 400);
    }

    // 2. Optional Cloudflare Turnstile verification (enforced when TURNSTILE_SECRET_KEY is configured)
    const turnstileSecret = Deno.env.get('TURNSTILE_SECRET_KEY') || '';
    if (turnstileSecret) {
      if (!turnstileToken) {
        return jsonRes({ ok: false, error: 'Please complete the human verification check.' }, 400);
      }
      const verifyForm = new URLSearchParams();
      verifyForm.append('secret', turnstileSecret);
      verifyForm.append('response', turnstileToken);
      const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '';
      if (clientIp) verifyForm.append('remoteip', clientIp);

      const tsRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: verifyForm,
      });
      const tsJson = await tsRes.json().catch(() => ({ success: false }));
      if (!tsJson?.success) {
        return jsonRes({ ok: false, error: 'Verification failed. Please retry.' }, 403);
      }
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonRes({ ok: false, error: 'Server configuration incomplete.' }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 3. Rate limiting: max 5 bookings per IP in 15 minutes
    const rawIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const ipHash = await sha256Hex(rawIp);
    const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();

    const { count: recentCount } = await admin
      .from('booking_rate_limits')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', fifteenMinAgo);

    if ((recentCount ?? 0) >= 5) {
      return jsonRes(
        { ok: false, error: 'Too many booking requests from this network. Please try again in 15 minutes or contact us on WhatsApp.' },
        429
      );
    }

    // 4. Check blocked_dates
    const { data: blockedRow } = await admin
      .from('blocked_dates')
      .select('block_date, reason')
      .eq('block_date', date)
      .maybeSingle();

    if (blockedRow) {
      return jsonRes(
        { ok: false, error: `Selected date (${date}) is unavailable${blockedRow.reason ? `: ${blockedRow.reason}` : ''}. Please pick another date.` },
        409
      );
    }

    // 5. Generate unique reference & insert
    let ref = String(body.ref || '').trim();
    if (!/^LSD-\d{4}-\d{4}$/.test(ref)) {
      const rand = Math.floor(110 + Math.random() * 8890);
      ref = `LSD-2026-${String(rand).padStart(4, '0')}`;
    }

    const now = new Date();
    const submittedAt =
      String(body.submittedAt || '').trim() ||
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;

    const timeline = [
      {
        title: 'Request Submitted',
        desc: 'Submitted online · Verified & logged',
        time: submittedAt,
      },
    ];

    const { data: inserted, error: insertErr } = await admin
      .from('bookings')
      .insert([
        {
          ref,
          service,
          service_mode: serviceMode,
          name,
          cc,
          phone,
          email,
          contact_method: contactMethod,
          date,
          time,
          qty_label: qtyLabel,
          extra,
          submitted_at: submittedAt,
          status: 'New',
          payment_status: 'Unpaid',
          archived: false,
          timeline,
          source: 'website',
          details: body.details || {},
        },
      ])
      .select()
      .single();

    if (insertErr || !inserted) {
      return jsonRes({ ok: false, error: insertErr?.message || 'Could not save booking.' }, 500);
    }

    // Log rate-limit hit
    await admin.from('booking_rate_limits').insert([{ ip_hash: ipHash, phone_digits: phoneDigits.slice(-10) }]);

    // Trigger booking-notify asynchronously
    fetch(`${supabaseUrl}/functions/v1/booking-notify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        type: 'new_booking',
        ref: inserted.ref,
        name,
        email,
        phone: `${cc} ${phone}`.trim(),
        service,
        date,
        extra: extra || qtyLabel,
      }),
    }).catch(() => {});

    return jsonRes({ ok: true, ref: inserted.ref, submittedAt });
  } catch (err) {
    return jsonRes({ ok: false, error: err instanceof Error ? err.message : 'Unexpected server error' }, 500);
  }
});
