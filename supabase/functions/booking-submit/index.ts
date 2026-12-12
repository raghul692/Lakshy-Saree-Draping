import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  buildCorsHeaders,
  fetchWithTimeout,
  formatIstTimestampLabel,
  getIstDateString,
  isValidCalendarDate,
  isValidEmail,
  jsonResponse,
  logStructuredError,
  readJsonWithLimit,
  safeErrorResponse,
  sanitizeDetailsPayload,
  sha256Hex,
} from '../_shared/security.ts';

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
  const startMins = Number(hStr || 6) * 60 + Number(mStr || 0);
  const totalMins = Math.min(23 * 60 + 59, Math.max(startMins + 15, startMins + hours * 60));
  const hh = Math.floor(totalMins / 60);
  const mm = totalMins % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
}

serve(async (req) => {
  const requestId = crypto.randomUUID();
  const corsHeaders = buildCorsHeaders(req, '', Deno.env.get('ALLOWED_ORIGINS'));

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return safeErrorResponse(corsHeaders, 405, 'Method not allowed', 'METHOD_NOT_ALLOWED', requestId);
  }

  try {
    const parsed = await readJsonWithLimit(req, 65536);
    if (!parsed.ok) {
      return safeErrorResponse(corsHeaders, parsed.status, parsed.error, parsed.code, requestId);
    }
    const body = parsed.data;

    // 1. Honeypot check
    if (String(body.honeypot || '').trim() !== '') {
      return safeErrorResponse(corsHeaders, 400, 'Submission could not be accepted.', 'SPAM_REJECTED', requestId);
    }

    const name = String(body.name || '').trim().slice(0, 120);
    const cc = String(body.cc || '+91').trim().slice(0, 12);
    const phone = String(body.phone || '').trim().slice(0, 32);
    const email = String(body.email || '').trim().slice(0, 160);
    const service = String(body.service || 'Saree Service').trim().slice(0, 160);
    const rawServiceMode = body.serviceMode !== undefined ? String(body.serviceMode).trim().toLowerCase() : '';
    const serviceMode =
      rawServiceMode || (service.toLowerCase().includes('drap') ? 'draping' : 'pre-pleating');
    const date = String(body.date || '').trim();
    const time = String(body.time || '').trim().slice(0, 80);
    const qtyLabel = String(body.qtyLabel || '').trim().slice(0, 120);
    const extra = String(body.extra || '').trim().slice(0, 500);
    const contactMethod = String(body.contactMethod || 'WhatsApp').trim().slice(0, 40);
    const turnstileToken = String(body.turnstileToken || '').trim();
    const idempotencyKey = String(body.idempotencyKey || '').trim().slice(0, 120);

    // 2. Equivalence Partitioning & Boundary-Value Input Validation
    if (name.length < 2 || name.length > 120) {
      return safeErrorResponse(corsHeaders, 400, 'Please enter a valid customer name (2–120 characters).', 'INVALID_NAME', requestId);
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      return safeErrorResponse(corsHeaders, 400, 'Please enter a valid phone number (8–15 digits).', 'INVALID_PHONE', requestId);
    }
    if (email && !isValidEmail(email)) {
      return safeErrorResponse(corsHeaders, 400, 'Please enter a valid email address.', 'INVALID_EMAIL', requestId);
    }
    if (!['pre-pleating', 'draping'].includes(serviceMode)) {
      return safeErrorResponse(corsHeaders, 400, 'Unsupported service mode selected.', 'INVALID_MODE', requestId);
    }
    if (!isValidCalendarDate(date)) {
      return safeErrorResponse(corsHeaders, 400, 'Please select a valid calendar date (YYYY-MM-DD).', 'INVALID_DATE', requestId);
    }
    const istToday = getIstDateString();
    if (date < istToday) {
      return safeErrorResponse(corsHeaders, 400, 'Please select today or an upcoming IST date.', 'PAST_DATE_NOT_ALLOWED', requestId);
    }

    const rawDetails = body.details && typeof body.details === 'object' && !Array.isArray(body.details)
      ? (body.details as Record<string, unknown>)
      : {};

    if (Array.isArray(rawDetails.fabrics) && rawDetails.fabrics.length > 25) {
      return safeErrorResponse(
        corsHeaders,
        400,
        'A single online booking accepts at most 25 saree items.',
        'ITEM_LIMIT_EXCEEDED',
        requestId
      );
    }

    const rawQty = Number(rawDetails.qty ?? rawDetails.sareesCount ?? 1);
    if (Number.isFinite(rawQty) && (rawQty < 1 || rawQty > 25)) {
      return safeErrorResponse(
        corsHeaders,
        400,
        'Saree quantity must be between 1 and 25.',
        'INVALID_QTY',
        requestId
      );
    }

    const sanitizedDetails = sanitizeDetailsPayload(rawDetails);

    // 3. Fail-Closed Cloudflare Turnstile Verification when configured
    const turnstileSecret = Deno.env.get('TURNSTILE_SECRET_KEY') || '';
    if (turnstileSecret) {
      if (!turnstileToken) {
        return safeErrorResponse(corsHeaders, 400, 'Please complete the human verification check.', 'TURNSTILE_REQUIRED', requestId);
      }
      const verifyForm = new URLSearchParams();
      verifyForm.append('secret', turnstileSecret);
      verifyForm.append('response', turnstileToken);
      const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '';
      if (clientIp) verifyForm.append('remoteip', clientIp);

      let tsJson: Record<string, unknown> = { success: false };
      try {
        const tsRes = await fetchWithTimeout(
          'https://challenges.cloudflare.com/turnstile/v0/siteverify',
          { method: 'POST', body: verifyForm },
          8000
        );
        if (tsRes.ok) {
          tsJson = await tsRes.json().catch(() => ({ success: false }));
        }
      } catch (err) {
        logStructuredError('booking-submit', requestId, 'TURNSTILE_TIMEOUT', err);
        return safeErrorResponse(corsHeaders, 503, 'Human verification service timed out. Please retry.', 'TURNSTILE_UNAVAILABLE', requestId);
      }

      if (!tsJson?.success) {
        return safeErrorResponse(corsHeaders, 403, 'Human verification failed. Please retry.', 'TURNSTILE_FAILED', requestId);
      }
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceRoleKey) {
      return safeErrorResponse(corsHeaders, 500, 'Booking service is temporarily misconfigured.', 'SERVER_CONFIG_ERROR', requestId);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const rawIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const ipHash = await sha256Hex(`${rawIp}:booking_submit`);
    const submittedAt = formatIstTimestampLabel();

    const timeline = [
      {
        at: submittedAt,
        actor: 'Customer',
        action: 'Request Submitted',
        detail: `${service} · ${extra || qtyLabel || 'Website Request'}`,
      },
    ];

    // 4. Prepare child session/saree payloads for single-transaction atomic insert
    const sessionsPayload: Record<string, unknown>[] = [];
    const sareeItemsPayload: Record<string, unknown>[] = [];

    if (serviceMode === 'draping') {
      const startPg = parseTimeToPgTime(time || String(sanitizedDetails.preferredTime || ''), '06:00:00');
      const endPg = addHoursPgTime(startPg, 3);
      const muhurthamPg = sanitizedDetails.muhurthamTime
        ? parseTimeToPgTime(String(sanitizedDetails.muhurthamTime), '')
        : null;
      const peopleCount = Math.min(50, Math.max(1, Number(sanitizedDetails.peopleCount || 1) || 1));
      const venueName = String(sanitizedDetails.venueName || '').trim();
      const venueAddress = [
        sanitizedDetails.venueAddress,
        sanitizedDetails.venueArea,
        sanitizedDetails.venueInstr,
      ]
        .map((v) => String(v || '').trim())
        .filter(Boolean)
        .join(' · ');

      sessionsPayload.push({
        session_label: String(sanitizedDetails.eventType || 'Primary Event Session'),
        session_date: date,
        start_time: startPg,
        end_time: endPg,
        muhurtham_time: muhurthamPg || null,
        people_count: peopleCount,
        venue_name: venueName,
        venue_address: venueAddress,
        prep_notes: String(sanitizedDetails.notes || '').trim(),
      });

      if (Array.isArray(sanitizedDetails.extraSessions)) {
        for (const extraSess of sanitizedDetails.extraSessions) {
          if (!extraSess || typeof extraSess !== 'object') continue;
          const es = extraSess as Record<string, unknown>;
          const esDate = String(es.date || '').trim();
          if (esDate && esDate < istToday) {
            return safeErrorResponse(
              corsHeaders,
              400,
              'Additional event session dates must be today or in the future (IST).',
              'PAST_SESSION_DATE',
              requestId
            );
          }
          const validDate = isValidCalendarDate(esDate) ? esDate : date;
          const esStart = parseTimeToPgTime(String(es.time || ''), '17:00:00');
          sessionsPayload.push({
            session_label: String(es.name || 'Additional Event Session').trim(),
            session_date: validDate,
            start_time: esStart,
            end_time: addHoursPgTime(esStart, 3),
            people_count: peopleCount,
            venue_name: String(es.venue || '').trim(),
            venue_address: String(es.venue || '').trim(),
            prep_notes: '',
          });
        }
      }
    } else {
      const rawFabrics = Array.isArray(sanitizedDetails.fabrics) ? sanitizedDetails.fabrics : [];
      const qtyNum = Math.min(25, Math.max(1, Number(sanitizedDetails.qty || sanitizedDetails.sareesCount || 1) || 1));
      const isExpress = String(sanitizedDetails.turnaround || extra || '').toLowerCase().includes('express');

      for (const f of rawFabrics.slice(0, 25)) {
        if (!f || typeof f !== 'object') continue;
        const fab = f as Record<string, unknown>;
        sareeItemsPayload.push({
          saree_type: String(fab.fabric || 'Silk Saree').trim(),
          colour_identifier: String(fab.colour || '').trim(),
          customer_instructions: String(fab.handling || '').trim(),
          pleat_width: String(sanitizedDetails.pleatWidth || '').trim(),
          box_folding: true,
          is_express: isExpress,
        });
      }

      while (sareeItemsPayload.length < qtyNum && sareeItemsPayload.length < 25) {
        sareeItemsPayload.push({
          saree_type: 'Silk Saree',
          colour_identifier: '',
          pleat_width: String(sanitizedDetails.pleatWidth || '').trim(),
          customer_instructions: String(sanitizedDetails.notes || '').trim(),
          box_folding: true,
          is_express: isExpress,
        });
      }
    }

    // 5. Execute Atomic Advisory-Locked DB RPC ("One Slot, One Winner")
    const { data: rpcRes, error: rpcErr } = await admin.rpc('create_booking_atomic', {
      p_service: service,
      p_service_mode: serviceMode,
      p_name: name,
      p_cc: cc,
      p_phone: phone,
      p_email: email,
      p_contact_method: contactMethod,
      p_date: date,
      p_time: time,
      p_qty_label: qtyLabel,
      p_extra: extra,
      p_submitted_at: submittedAt,
      p_details: sanitizedDetails,
      p_timeline: timeline,
      p_idempotency_key: idempotencyKey || null,
      p_ip_hash: ipHash,
      p_phone_digits: phoneDigits.slice(-10),
      p_sessions: sessionsPayload,
      p_saree_items: sareeItemsPayload,
    });

    if (rpcErr || !rpcRes || typeof rpcRes !== 'object') {
      logStructuredError('booking-submit', requestId, 'RPC_ERROR', rpcErr || 'Empty RPC response');
      return safeErrorResponse(corsHeaders, 500, 'Could not save booking. Please try again.', 'BOOKING_SAVE_FAILED', requestId);
    }

    const resObj = rpcRes as Record<string, unknown>;
    if (!resObj.ok) {
      const code = String(resObj.code || 'SUBMIT_FAILED');
      const errMsg = String(resObj.error || 'Could not save booking.');
      if (code === 'BOOKINGS_PAUSED') {
        return safeErrorResponse(corsHeaders, 503, errMsg, code, requestId);
      }
      if (code === 'RATE_LIMITED') {
        return safeErrorResponse(corsHeaders, 429, errMsg, code, requestId, {
          retryAfterSeconds: Number(resObj.retry_after_seconds || 60),
        });
      }
      if (code === 'SLOT_CONFLICT' || code === 'CONFLICT') {
        return safeErrorResponse(corsHeaders, 409, errMsg, code, requestId);
      }
      if (
        code === 'INVALID_MODE' ||
        code === 'INVALID_CONTACT' ||
        code === 'ITEM_LIMIT_EXCEEDED' ||
        code === 'SESSION_LIMIT_EXCEEDED'
      ) {
        return safeErrorResponse(corsHeaders, 400, errMsg, code, requestId);
      }
      return safeErrorResponse(corsHeaders, 500, errMsg, code, requestId);
    }

    const bookingRef = String(resObj.ref);
    const outSubmittedAt = String(resObj.submitted_at || submittedAt);
    const deduplicated = Boolean(resObj.deduplicated);

    // 6. Trigger non-blocking booking-notify outbox on fresh creation only
    if (!deduplicated) {
      fetchWithTimeout(
        `${supabaseUrl}/functions/v1/booking-notify`,
        {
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
        },
        5000
      ).catch(() => {});
    }

    return jsonResponse(
      {
        ok: true,
        ref: bookingRef,
        submittedAt: outSubmittedAt,
        ...(deduplicated ? { deduplicated: true } : {}),
      },
      200,
      corsHeaders
    );
  } catch (err) {
    logStructuredError('booking-submit', requestId, 'UNHANDLED', err);
    return safeErrorResponse(
      corsHeaders,
      500,
      'An unexpected error occurred while saving your booking.',
      'INTERNAL_ERROR',
      requestId
    );
  }
});
