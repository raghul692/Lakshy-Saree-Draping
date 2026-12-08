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

function parseTimeToPgTime(label: string, fallback = '06:00:00'): string {
  const s = String(label || '').trim();
  const match = s.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return fallback;
  let hh = Number(match[1]);
  const mm = Number(match[2]);
  const mer = (match[3] || '').toUpperCase();
  if (mer === 'PM' && hh < 12) hh += 12;
  if (mer === 'AM' && hh === 12) hh = 0;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return fallback;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
}

function addHoursPgTime(pgTime: string, hours = 3): string {
  const [hStr, mStr] = pgTime.split(':');
  const totalMins = Math.min(23 * 60 + 59, Number(hStr || 6) * 60 + Number(mStr || 0) + hours * 60);
  const hh = Math.floor(totalMins / 60);
  const mm = totalMins % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
}

function slotMatchesBlock(timeLabel: string, blockedSlot: string): boolean {
  if (blockedSlot === 'ALL_DAY') return true;
  const pgTime = parseTimeToPgTime(timeLabel, '');
  if (!pgTime) return false;
  const hh = Number(pgTime.split(':')[0]);
  if (blockedSlot.includes('Morning') && hh < 12) return true;
  if (blockedSlot.includes('Afternoon') && hh >= 12 && hh < 17) return true;
  if (blockedSlot.includes('Evening') && hh >= 17) return true;
  return false;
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

    // 1. Honeypot check
    if (String(body.honeypot || '').trim() !== '') {
      return jsonRes({ ok: false, error: 'Spam detected' }, 400);
    }

    const name = String(body.name || '').trim();
    const cc = String(body.cc || '+91').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const service = String(body.service || 'Saree Service').trim();
    const serviceMode = String(
      body.serviceMode || (service.toLowerCase().includes('drap') ? 'draping' : 'pre-pleating')
    ).trim();
    const date = String(body.date || '').trim();
    const time = String(body.time || '').trim();
    const qtyLabel = String(body.qtyLabel || '').trim();
    const extra = String(body.extra || '').trim();
    const contactMethod = String(body.contactMethod || 'WhatsApp').trim();
    const turnstileToken = String(body.turnstileToken || '').trim();
    const idempotencyKey = String(body.idempotencyKey || '').trim().slice(0, 128);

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

    // 2. Optional Cloudflare Turnstile verification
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

    // 3. Idempotency check (prevents duplicate submissions on double-click / slow network)
    if (idempotencyKey) {
      const { data: existingByIdem } = await admin
        .from('bookings')
        .select('ref, submitted_at')
        .eq('idempotency_key', idempotencyKey)
        .maybeSingle();

      if (existingByIdem) {
        return jsonRes({
          ok: true,
          ref: existingByIdem.ref,
          submittedAt: existingByIdem.submitted_at,
          deduplicated: true,
        });
      }
    }

    // 4. Check site_settings pause & daily_max_bookings
    const { data: settingsRow } = await admin
      .from('site_settings')
      .select('daily_max_bookings, pause_new_bookings')
      .eq('id', 1)
      .maybeSingle();

    if (settingsRow?.pause_new_bookings) {
      return jsonRes(
        { ok: false, error: 'Online booking intake is temporarily paused. Please reach us directly on WhatsApp.' },
        503
      );
    }

    // 5. Rate limiting: max 5 bookings per IP in 15 minutes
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
        {
          ok: false,
          error: 'Too many booking requests from this network. Please try again in 15 minutes or contact us on WhatsApp.',
        },
        429
      );
    }

    // 6. Check multi-row blocked_dates & daily_max_bookings capacity
    const { data: blockedRows } = await admin
      .from('blocked_dates')
      .select('block_date, time_slot, max_capacity, reason')
      .eq('block_date', date);

    let maxCap = settingsRow?.daily_max_bookings ?? 3;
    for (const bd of blockedRows || []) {
      if (typeof bd.max_capacity === 'number' && bd.max_capacity > 0) {
        maxCap = bd.max_capacity;
      }
      if (slotMatchesBlock(time, bd.time_slot || 'ALL_DAY')) {
        return jsonRes(
          {
            ok: false,
            error: `Selected date/slot (${date}${time ? ` · ${time}` : ''}) is unavailable${bd.reason ? `: ${bd.reason}` : ''}. Please pick another slot.`,
          },
          409
        );
      }
    }

    const { count: bookedOnDateCount } = await admin
      .from('bookings')
      .select('id', { count: 'exact', head: true })
      .eq('date', date)
      .eq('archived', false)
      .not('status', 'in', '("Cancelled","Rejected")');

    if ((bookedOnDateCount ?? 0) >= maxCap) {
      return jsonRes(
        {
          ok: false,
          error: `Selected date (${date}) has reached full booking capacity (${maxCap}/${maxCap}). Please choose another date or WhatsApp us for urgent Muhurtham requests.`,
        },
        409
      );
    }

    // 7. Generate unique reference server-side with collision retry
    const yr = new Date().getFullYear();
    let inserted: Record<string, unknown> | null = null;
    let lastInsertErr: string | null = null;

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

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const randBytes = crypto.getRandomValues(new Uint32Array(1))[0];
      const candidateRef = `LSD-${yr}-${String(1000 + (randBytes % 8999))}`;
      const { data: ins, error: insErr } = await admin
        .from('bookings')
        .insert([
          {
            ref: candidateRef,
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
            idempotency_key: idempotencyKey || null,
            details: body.details || {},
          },
        ])
        .select()
        .single();

      if (!insErr && ins) {
        inserted = ins;
        break;
      }
      lastInsertErr = insErr?.message || 'Insert failed';
      if (!String(lastInsertErr).toLowerCase().includes('ref')) {
        break;
      }
    }

    if (!inserted) {
      return jsonRes({ ok: false, error: lastInsertErr || 'Could not save booking.' }, 500);
    }

    const bookingId = String(inserted.id);
    const bookingRef = String(inserted.ref);
    const details = (body.details && typeof body.details === 'object' ? body.details : {}) as Record<string, unknown>;

    // 8. Create initial booking_sessions (draping) or expected booking_saree_items (pre-pleating)
    if (serviceMode === 'draping') {
      const startPg = parseTimeToPgTime(time || String(details.preferredTime || ''), '06:00:00');
      const endPg = addHoursPgTime(startPg, 3);
      const muhurthamPg = details.muhurthamTime ? parseTimeToPgTime(String(details.muhurthamTime), '') : null;
      const peopleCount = Math.max(1, Number(details.peopleCount || 1) || 1);
      const venueName = String(details.venueName || '').trim();
      const venueAddress = [details.venueAddress, details.venueArea, details.venueInstr]
        .map((v) => String(v || '').trim())
        .filter(Boolean)
        .join(' · ');

      const sessionsToInsert: Record<string, unknown>[] = [
        {
          booking_id: bookingId,
          booking_ref: bookingRef,
          session_label: String(details.eventType || 'Primary Event Session'),
          session_date: date,
          start_time: startPg,
          end_time: endPg,
          muhurtham_time: muhurthamPg || null,
          people_count: peopleCount,
          venue_name: venueName,
          venue_address: venueAddress,
          prep_notes: String(details.notes || '').trim(),
          session_status: 'Scheduled',
        },
      ];

      if (Array.isArray(details.extraSessions)) {
        for (const extraSess of details.extraSessions) {
          if (!extraSess || typeof extraSess !== 'object') continue;
          const es = extraSess as Record<string, unknown>;
          const esDate = String(es.date || '').trim();
          const validDate = /^\d{4}-\d{2}-\d{2}$/.test(esDate) ? esDate : date;
          const esStart = parseTimeToPgTime(String(es.time || ''), '17:00:00');
          sessionsToInsert.push({
            booking_id: bookingId,
            booking_ref: bookingRef,
            session_label: String(es.name || 'Additional Event Session').trim(),
            session_date: validDate,
            start_time: esStart,
            end_time: addHoursPgTime(esStart, 3),
            people_count: peopleCount,
            venue_name: String(es.venue || '').trim(),
            venue_address: String(es.venue || '').trim(),
            session_status: 'Scheduled',
          });
        }
      }

      await admin.from('booking_sessions').insert(sessionsToInsert);
    } else {
      const rawFabrics = Array.isArray(details.fabrics) ? details.fabrics : [];
      const qtyNum = Math.min(25, Math.max(1, Number(details.qty || 1) || 1));
      const isExpress = String(details.turnaround || extra || '').toLowerCase().includes('express');
      const itemsToInsert: Record<string, unknown>[] = [];

      if (rawFabrics.length > 0) {
        for (const f of rawFabrics.slice(0, 25)) {
          if (!f || typeof f !== 'object') continue;
          const fab = f as Record<string, unknown>;
          itemsToInsert.push({
            booking_id: bookingId,
            booking_ref: bookingRef,
            saree_type: String(fab.fabric || 'Silk Saree').trim(),
            colour_identifier: String(fab.colour || '').trim(),
            customer_instructions: String(fab.handling || '').trim(),
            pleat_width: String(details.pleatWidth || '').trim(),
            box_folding: true,
            is_express: isExpress,
            work_state: 'Expected',
          });
        }
      }

      while (itemsToInsert.length < qtyNum && itemsToInsert.length < 25) {
        itemsToInsert.push({
          booking_id: bookingId,
          booking_ref: bookingRef,
          saree_type: 'Silk Saree',
          pleat_width: String(details.pleatWidth || '').trim(),
          customer_instructions: String(details.notes || '').trim(),
          box_folding: true,
          is_express: isExpress,
          work_state: 'Expected',
        });
      }

      if (itemsToInsert.length > 0) {
        await admin.from('booking_saree_items').insert(itemsToInsert);
      }
    }

    // 9. Log rate-limit hit
    await admin.from('booking_rate_limits').insert([{ ip_hash: ipHash, phone_digits: phoneDigits.slice(-10) }]);

    // 10. Trigger booking-notify outbox asynchronously with idempotencyKey
    fetch(`${supabaseUrl}/functions/v1/booking-notify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        type: 'new_booking',
        ref: bookingRef,
        name,
        email,
        phone: `${cc} ${phone}`.trim(),
        service,
        date,
        extra: extra || qtyLabel,
        idempotencyKey: `new_booking_${bookingRef}`,
      }),
    }).catch(() => {});

    return jsonRes({ ok: true, ref: bookingRef, submittedAt });
  } catch (err) {
    return jsonRes({ ok: false, error: err instanceof Error ? err.message : 'Unexpected server error' }, 500);
  }
});
