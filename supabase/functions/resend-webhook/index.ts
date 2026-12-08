import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, svix-id, svix-timestamp, svix-signature',
};

function jsonRes(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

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

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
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
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonRes({ ok: false, error: 'Method not allowed' }, 405);
  }

  const webhookSecret = Deno.env.get('RESEND_WEBHOOK_SECRET') || '';
  if (!webhookSecret) {
    return jsonRes(
      {
        ok: false,
        configured: false,
        error: 'RESEND_WEBHOOK_SECRET is not configured yet in Supabase secrets.',
      },
      503
    );
  }

  try {
    const rawBody = await req.text();
    const svixId = req.headers.get('svix-id') || '';
    const svixTimestamp = req.headers.get('svix-timestamp') || '';
    const svixSignature = req.headers.get('svix-signature') || '';

    const valid = await verifySvixSignature(rawBody, svixId, svixTimestamp, svixSignature, webhookSecret);
    if (!valid) {
      return jsonRes({ ok: false, error: 'Invalid webhook signature or expired timestamp.' }, 401);
    }

    const event = JSON.parse(rawBody);
    const eventType = String(event?.type || '');
    const emailId = String(event?.data?.email_id || '').trim();

    if (!emailId) {
      return jsonRes({ ok: true, ignored: true, reason: 'No email_id in webhook payload' });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonRes({ ok: false, error: 'Server configuration incomplete' }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const nowIso = new Date().toISOString();
    const patch: Record<string, unknown> = {};

    if (eventType === 'email.delivered') {
      patch.status = 'delivered';
      patch.delivered_at = nowIso;
    } else if (eventType === 'email.bounced' || eventType === 'email.complained') {
      patch.status = 'bounced';
      patch.bounced_at = nowIso;
      patch.error_message = String(
        event?.data?.bounce?.message || event?.data?.reason || eventType
      ).slice(0, 400);
    } else if (eventType === 'email.delivery_delayed') {
      patch.status = 'queued';
      patch.error_message = 'Provider reported delivery delay';
    } else if (eventType === 'email.sent') {
      patch.status = 'sent';
    } else {
      return jsonRes({ ok: true, ignored: true, eventType });
    }

    const { data: updatedRows, error: updErr } = await admin
      .from('notification_logs')
      .update(patch)
      .eq('provider_message_id', emailId)
      .select('id, status');

    if (updErr) {
      return jsonRes({ ok: false, error: updErr.message }, 500);
    }

    return jsonRes({
      ok: true,
      eventType,
      emailId,
      matched: (updatedRows || []).length,
    });
  } catch (err) {
    return jsonRes({ ok: false, error: err instanceof Error ? err.message : 'Invalid webhook request' }, 400);
  }
});
