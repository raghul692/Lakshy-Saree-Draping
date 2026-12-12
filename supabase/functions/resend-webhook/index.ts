import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  buildCorsHeaders,
  jsonResponse,
  logStructuredError,
  readTextWithLimit,
  safeErrorResponse,
  timingSafeEqualStr,
} from '../_shared/security.ts';

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

async function verifySvixSignature(
  rawBody: string,
  svixId: string,
  svixTimestamp: string,
  svixSignature: string,
  secret: string
): Promise<boolean> {
  if (!svixId || !svixTimestamp || !svixSignature || !secret) return false;

  const tsNum = Number(svixTimestamp);
  if (!Number.isFinite(tsNum)) return false;
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - tsNum);
  if (ageSeconds > 300) return false;

  const cleanSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  const keyBytes = base64ToBytes(cleanSecret);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signedContent = `${svixId}.${svixTimestamp}.${rawBody}`;
  const sigBuf = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(signedContent));
  const expectedSig = bytesToBase64(new Uint8Array(sigBuf));

  const candidates = svixSignature
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  for (const cand of candidates) {
    const [ver, sig] = cand.split(',');
    if (ver === 'v1' && sig && timingSafeEqualStr(sig, expectedSig)) {
      return true;
    }
  }
  return false;
}

serve(async (req) => {
  const requestId = crypto.randomUUID();
  const corsHeaders = buildCorsHeaders(
    req,
    'svix-id, svix-timestamp, svix-signature',
    Deno.env.get('ALLOWED_ORIGINS')
  );

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return safeErrorResponse(corsHeaders, 405, 'Method not allowed', 'METHOD_NOT_ALLOWED', requestId);
  }

  const webhookSecret = Deno.env.get('RESEND_WEBHOOK_SECRET') || '';
  if (!webhookSecret) {
    return safeErrorResponse(
      corsHeaders,
      503,
      'Webhook verification secret is not configured.',
      'WEBHOOK_SECRET_MISSING',
      requestId
    );
  }

  try {
    // Cap raw webhook body at 256 KB
    const rawRes = await readTextWithLimit(req, 262144);
    if (!rawRes.ok) {
      return safeErrorResponse(corsHeaders, rawRes.status, rawRes.error, rawRes.code, requestId);
    }
    const rawBody = rawRes.text;

    const svixId = req.headers.get('svix-id') || '';
    const svixTimestamp = req.headers.get('svix-timestamp') || '';
    const svixSignature = req.headers.get('svix-signature') || '';

    const valid = await verifySvixSignature(rawBody, svixId, svixTimestamp, svixSignature, webhookSecret);
    if (!valid) {
      return safeErrorResponse(
        corsHeaders,
        401,
        'Invalid webhook signature or expired timestamp.',
        'INVALID_SIGNATURE',
        requestId
      );
    }

    let event: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return safeErrorResponse(corsHeaders, 400, 'Malformed webhook payload.', 'INVALID_JSON', requestId);
      }
      event = parsed as Record<string, unknown>;
    } catch {
      return safeErrorResponse(corsHeaders, 400, 'Malformed webhook JSON.', 'INVALID_JSON', requestId);
    }

    const eventType = String(event.type || '');
    const dataObj = event.data && typeof event.data === 'object' ? (event.data as Record<string, unknown>) : {};
    const emailId = String(dataObj.email_id || '').trim();

    if (!emailId) {
      return jsonResponse({ ok: true, ignored: true, reason: 'No email_id in webhook payload' }, 200, corsHeaders);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceRoleKey) {
      return safeErrorResponse(corsHeaders, 500, 'Server configuration incomplete.', 'SERVER_CONFIG_ERROR', requestId);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Idempotent webhook inbox deduplication on svix-id
    const { error: inboxErr } = await admin.from('webhook_inbox_events').insert([
      {
        svix_id: svixId.slice(0, 160),
        provider: 'resend',
        event_type: eventType.slice(0, 80),
        email_id: emailId.slice(0, 120),
      },
    ]);

    if (inboxErr) {
      if (inboxErr.code === '23505') {
        return jsonResponse(
          { ok: true, deduplicated: true, eventType, emailId },
          200,
          corsHeaders
        );
      }
      logStructuredError('resend-webhook', requestId, 'INBOX_INSERT_FAILED', inboxErr);
      return safeErrorResponse(corsHeaders, 500, 'Failed to record webhook event.', 'INBOX_ERROR', requestId);
    }

    const nowIso = new Date().toISOString();
    const patch: Record<string, unknown> = {};
    let allowedPrevStatuses: string[] = [];

    if (eventType === 'email.delivered') {
      patch.status = 'delivered';
      patch.delivered_at = nowIso;
      allowedPrevStatuses = ['pending', 'queued', 'sent'];
    } else if (eventType === 'email.bounced' || eventType === 'email.complained') {
      patch.status = 'bounced';
      patch.bounced_at = nowIso;
      const bounceObj = dataObj.bounce && typeof dataObj.bounce === 'object' ? (dataObj.bounce as Record<string, unknown>) : {};
      patch.error_message = String(bounceObj.message || dataObj.reason || eventType).slice(0, 400);
      allowedPrevStatuses = ['pending', 'queued', 'sent', 'delivered'];
    } else if (eventType === 'email.delivery_delayed') {
      patch.status = 'queued';
      patch.error_message = 'Provider reported delivery delay';
      allowedPrevStatuses = ['pending', 'queued', 'sent'];
    } else if (eventType === 'email.sent') {
      patch.status = 'sent';
      allowedPrevStatuses = ['pending', 'queued'];
    } else {
      return jsonResponse({ ok: true, ignored: true, eventType }, 200, corsHeaders);
    }

    // Monotonic transition guard: delayed events never overwrite delivered/bounced
    const { data: updatedRows, error: updErr } = await admin
      .from('notification_logs')
      .update(patch)
      .eq('provider_message_id', emailId)
      .in('status', allowedPrevStatuses)
      .select('id, status');

    if (updErr) {
      logStructuredError('resend-webhook', requestId, 'STATUS_UPDATE_FAILED', updErr);
      return safeErrorResponse(corsHeaders, 500, 'Failed to update notification state.', 'UPDATE_FAILED', requestId);
    }

    return jsonResponse(
      {
        ok: true,
        eventType,
        emailId,
        matched: (updatedRows || []).length,
      },
      200,
      corsHeaders
    );
  } catch (err) {
    logStructuredError('resend-webhook', requestId, 'UNHANDLED', err);
    return safeErrorResponse(corsHeaders, 400, 'Invalid webhook request.', 'INVALID_REQUEST', requestId);
  }
});
