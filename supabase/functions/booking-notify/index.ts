import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  buildCorsHeaders,
  fetchWithTimeout,
  jsonResponse,
  logStructuredError,
  readJsonWithLimit,
  safeErrorResponse,
  sha256Hex,
  timingSafeEqualStr,
} from '../_shared/security.ts';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeJwtClaims(token: string): { session_id?: string; aal?: string } {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return {};
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return {};
  }
}

async function sendViaResend(
  resendKey: string,
  fromEmail: string,
  to: string,
  subject: string,
  html: string
) {
  try {
    const res = await fetchWithTimeout(
      'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from: fromEmail, to: [to], subject, html }),
      },
      8000
    );

    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      return { ok: true, providerId: String(json?.id || ''), error: '' };
    }
    return { ok: false, providerId: '', error: `Provider HTTP ${res.status}` };
  } catch {
    return { ok: false, providerId: '', error: 'Email provider request timed out' };
  }
}

function buildStatusEmailHtml(ref: string, name: string, newStatus: string, service: string, date: string) {
  const safeRef = escapeHtml(ref);
  const safeName = escapeHtml(name);
  const safeStatus = escapeHtml(newStatus || 'Updated');
  const safeService = escapeHtml(service || 'Saree Service');
  const safeDate = escapeHtml(date || 'To be confirmed');

  return `
    <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #C5A059; border-radius: 8px; background: #FFFBF5; color: #24171A;">
      <h2 style="color: #541432; margin-top: 0;">Booking Status Update — ${safeRef}</h2>
      <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6;">
        Dear ${safeName}, your Lakshy Saree Draping request has been updated to:
      </p>
      <p style="font-family: sans-serif; font-size: 16px; font-weight: bold; color: #541432; padding: 10px 14px; background: #F5E6C8; border-radius: 6px; display: inline-block;">
        ${safeStatus}
      </p>
      <ul style="font-family: sans-serif; font-size: 14px; line-height: 1.7;">
        <li><strong>Service:</strong> ${safeService}</li>
        <li><strong>Date:</strong> ${safeDate}</li>
      </ul>
      <p style="font-family: sans-serif; font-size: 14px;">
        Track live updates &amp; your payment summary anytime at
        <a href="https://lakshysareedraping.vercel.app/track-booking?ref=${encodeURIComponent(ref)}">Track Booking</a>.
      </p>
    </div>
  `;
}

function buildOwnerNewBookingHtml(ref: string, name: string, phone: string, service: string, date: string, extra: string) {
  return `
    <h2>New Booking Request: ${escapeHtml(ref)}</h2>
    <p><strong>Client:</strong> ${escapeHtml(name)} (${escapeHtml(phone || 'N/A')})</p>
    <p><strong>Service:</strong> ${escapeHtml(service || 'Saree Service')}</p>
    <p><strong>Requested Date:</strong> ${escapeHtml(date || 'To be confirmed')}</p>
    <p><strong>Details:</strong> ${escapeHtml(extra || '-')}</p>
    <p><a href="https://lakshysareedraping.vercel.app/admin/bookings">Open Admin Bookings</a></p>
  `;
}

function buildGeneralEnquiryHtml(name: string, phone: string, message: string) {
  return `
    <h2>New Website General Enquiry</h2>
    <p><strong>Name:</strong> ${escapeHtml(name)}</p>
    <p><strong>Phone:</strong> +91 ${escapeHtml(phone)}</p>
    <p><strong>Message:</strong></p>
    <blockquote style="padding:12px;border-left:3px solid #B79A68;background:#F8F5EF;font-family:sans-serif;">
      ${escapeHtml(message).replace(/\n/g, '<br/>')}
    </blockquote>
    <p><a href="https://wa.me/91${escapeHtml(phone.replace(/\D/g, '').slice(-10))}">Reply on WhatsApp</a></p>
  `;
}

function buildCustomerNewBookingHtml(ref: string, name: string, service: string, date: string, extra: string) {
  return `
    <h2>Thank you for choosing Lakshy Saree Draping</h2>
    <p>Dear ${escapeHtml(name)}, your booking request <strong>${escapeHtml(ref)}</strong> has been received and is awaiting availability confirmation by Mrs. Poonguzhali.</p>
    <ul>
      <li><strong>Service:</strong> ${escapeHtml(service || 'Saree Service')}</li>
      <li><strong>Requested Date:</strong> ${escapeHtml(date || 'To be confirmed')}</li>
      <li><strong>Details:</strong> ${escapeHtml(extra || '-')}</li>
    </ul>
    <p>Track your live booking status anytime at <a href="https://lakshysareedraping.vercel.app/track-booking">lakshysareedraping.vercel.app/track-booking</a>.</p>
  `;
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

    const type = String(body.type || 'new_booking');
    const ref = String(body.ref || '').trim().slice(0, 40);
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 160);
    const phone = String(body.phone || '').trim().slice(0, 32);
    const service = String(body.service || '').trim().slice(0, 160);
    const date = String(body.date || '').trim().slice(0, 32);
    const extra = String(body.extra || '').trim().slice(0, 1500);
    const newStatus = String(body.newStatus || '').trim().slice(0, 64);
    const idempotencyKey = body.idempotencyKey ? String(body.idempotencyKey).trim().slice(0, 120) : '';
    const retryOutboxId = body.retryOutboxId ? String(body.retryOutboxId).trim() : '';

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const resendKey = Deno.env.get('RESEND_API_KEY') || '';
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'Lakshy Saree Draping <onboarding@resend.dev>';

    if (!supabaseUrl || !serviceRoleKey) {
      return safeErrorResponse(corsHeaders, 500, 'Notification service is temporarily unavailable.', 'SERVER_CONFIG_ERROR', requestId);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const getOwnerEmail = async (): Promise<string> => {
      const configured = Deno.env.get('OWNER_ALERT_EMAIL') || Deno.env.get('ADMIN_OTP_EMAIL') || '';
      if (configured) return configured;
      const { data: ownerRow } = await admin
        .from('staff_accounts')
        .select('email')
        .eq('role', 'owner')
        .eq('is_active', true)
        .is('revoked_at', null)
        .limit(1)
        .maybeSingle();
      return String(ownerRow?.email || '');
    };

    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    const isServiceCaller = Boolean(jwt && timingSafeEqualStr(jwt, serviceRoleKey));

    const verifyOwnerJwt = async () => {
      if (!jwt) return { ok: false, status: 401, email: '' };
      const { data: uData } = await admin.auth.getUser(jwt);
      if (!uData?.user?.email) return { ok: false, status: 401, email: '' };

      const claims = decodeJwtClaims(jwt);
      const sessionId = claims.session_id || '';
      if (!sessionId) return { ok: false, status: 401, email: uData.user.email };

      const { data: staffRow } = await admin
        .from('staff_accounts')
        .select('role, is_active, revoked_at')
        .ilike('email', uData.user.email)
        .maybeSingle();
      if (!staffRow || !staffRow.is_active || staffRow.revoked_at || staffRow.role !== 'owner') {
        return { ok: false, status: 403, email: uData.user.email };
      }

      const nowIso = new Date().toISOString();
      const cutoffIso = new Date(Date.now() - 35 * 60 * 1000).toISOString();
      const { data: sess } = await admin
        .from('admin_2fa_sessions')
        .select('session_id')
        .eq('session_id', sessionId)
        .eq('user_id', uData.user.id)
        .is('revoked_at', null)
        .gt('expires_at', nowIso)
        .gte('last_activity_at', cutoffIso)
        .maybeSingle();

      if (!sess) {
        return { ok: false, status: 403, email: uData.user.email };
      }
      return { ok: true, status: 200, email: uData.user.email };
    };

    // 1. Owner 1-click Outbox Retry
    if (retryOutboxId) {
      const authRes = isServiceCaller ? { ok: true, status: 200, email: 'system' } : await verifyOwnerJwt();
      if (!authRes.ok) {
        return safeErrorResponse(corsHeaders, authRes.status, 'Forbidden: verified owner access required.', 'FORBIDDEN', requestId);
      }

      const { data: logRow } = await admin
        .from('notification_logs')
        .select('*')
        .eq('id', retryOutboxId)
        .maybeSingle();

      if (!logRow) {
        return safeErrorResponse(corsHeaders, 404, 'Outbox item not found.', 'NOT_FOUND', requestId);
      }
      if (!logRow.recipient_email || !String(logRow.recipient_email).includes('@')) {
        return safeErrorResponse(corsHeaders, 400, 'No valid email recipient on this outbox entry.', 'INVALID_RECIPIENT', requestId);
      }
      if (Number(logRow.attempt_count || 1) >= Number(logRow.max_attempts || 3)) {
        return safeErrorResponse(corsHeaders, 429, 'Maximum retry attempts reached for this outbox item.', 'MAX_RETRIES', requestId);
      }
      if (!resendKey) {
        return safeErrorResponse(corsHeaders, 503, 'Email delivery service is not configured.', 'EMAIL_NOT_CONFIGURED', requestId);
      }

      const p = (logRow.payload && typeof logRow.payload === 'object' ? logRow.payload : {}) as Record<string, unknown>;
      const bRef = String(logRow.booking_ref || ref || 'LSD');
      const cName = String(p.name || name || 'Customer');
      const cService = String(p.service || service || 'Saree Service');
      const cDate = String(p.date || date || 'TBD');
      const cStatus = String(p.newStatus || newStatus || 'Updated');
      const cExtra = String(p.extra || extra || '-');
      const cPhone = String(p.phone || phone || '');

      let subject = `Lakshy Saree Draping (${bRef})`;
      let html = '';
      if (logRow.event_type === 'status_update') {
        subject = `Lakshy Saree Draping (${bRef}) — ${cStatus}`;
        html = buildStatusEmailHtml(bRef, cName, cStatus, cService, cDate);
      } else if (logRow.event_type === 'new_booking') {
        subject = `[Lakshy] New Booking ${bRef} — ${cName}`;
        html = buildOwnerNewBookingHtml(bRef, cName, cPhone, cService, cDate, cExtra);
      } else {
        subject = `Lakshy Saree Draping — Booking Received (${bRef})`;
        html = buildCustomerNewBookingHtml(bRef, cName, cService, cDate, cExtra);
      }

      const sendRes = await sendViaResend(resendKey, fromEmail, logRow.recipient_email, subject, html);
      const nextAttempt = Number(logRow.attempt_count || 1) + 1;

      await admin
        .from('notification_logs')
        .update({
          status: sendRes.ok ? 'sent' : 'failed',
          provider_message_id: sendRes.providerId || logRow.provider_message_id,
          error_message: sendRes.error,
          attempt_count: nextAttempt,
          next_retry_at: sendRes.ok ? null : new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          actor_email: authRes.email,
        })
        .eq('id', logRow.id);

      return jsonResponse(
        {
          ok: sendRes.ok,
          status: sendRes.ok ? 'sent' : 'failed',
          attemptCount: nextAttempt,
          providerMessageId: sendRes.providerId || undefined,
          error: sendRes.error || undefined,
        },
        sendRes.ok ? 200 : 502,
        corsHeaders
      );
    }

    // 2. General Enquiry from /contact (IP-hashed rate limit + honeypot + idempotency)
    if (type === 'general_enquiry') {
      if (String(body.honeypot || '').trim() !== '') {
        return safeErrorResponse(corsHeaders, 400, 'Enquiry could not be accepted.', 'SPAM_REJECTED', requestId);
      }

      const cleanName = name;
      const rawPhone = phone.replace(/\D/g, '');
      const cleanPhone = rawPhone.length === 12 && rawPhone.startsWith('91') ? rawPhone.slice(2) : rawPhone;
      const cleanMsg = String(extra || body.message || '').trim();

      if (cleanName.length < 2 || !/^[6-9]\d{9}$/.test(cleanPhone) || cleanMsg.length < 5 || cleanMsg.length > 1500) {
        return safeErrorResponse(
          corsHeaders,
          400,
          'Please enter a valid name, 10-digit Indian mobile number, and enquiry message.',
          'INVALID_ENQUIRY',
          requestId
        );
      }

      const rawIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
      const ipHash = await sha256Hex(`${rawIp}:general_enquiry`);
      const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();

      const { data: recentHits } = await admin
        .from('booking_rate_limits')
        .select('created_at')
        .eq('ip_hash', ipHash)
        .eq('action_type', 'general_enquiry')
        .gte('created_at', fifteenMinAgo)
        .order('created_at', { ascending: true });

      if ((recentHits || []).length >= 5) {
        const oldestMs = new Date(recentHits![0].created_at).getTime();
        const retryAfterSeconds = Math.max(1, Math.ceil((oldestMs + 15 * 60 * 1000 - Date.now()) / 1000));
        return safeErrorResponse(
          corsHeaders,
          429,
          'Too many enquiries submitted from your network. Please try again later or message us on WhatsApp.',
          'RATE_LIMITED',
          requestId,
          { retryAfterSeconds }
        );
      }

      const enqRef = String(ref || `ENQ-${Date.now().toString(36).toUpperCase()}`).slice(0, 32);
      const enqIdem = String(idempotencyKey || `enquiry_${cleanPhone}_${enqRef}`).slice(0, 120);

      // Check idempotency before sending
      const { data: existingEnq } = await admin
        .from('notification_logs')
        .select('id, status')
        .eq('idempotency_key', enqIdem)
        .maybeSingle();

      if (existingEnq && ['sent', 'delivered'].includes(existingEnq.status)) {
        return jsonResponse({ ok: true, status: existingEnq.status, deduplicated: true }, 200, corsHeaders);
      }

      const ownerEmail = await getOwnerEmail();
      if (!ownerEmail || !resendKey) {
        await admin.from('notification_logs').upsert(
          [
            {
              event_type: 'general_enquiry',
              booking_ref: null,
              recipient_email: ownerEmail,
              channel: 'email',
              provider: 'resend',
              status: 'queued',
              error_message: 'Email relay unavailable — queued',
              is_read: false,
              idempotency_key: enqIdem,
              actor_email: 'website_contact',
              payload: { name: cleanName, phone: cleanPhone, message: cleanMsg },
            },
          ],
          { onConflict: 'idempotency_key' }
        );
        return safeErrorResponse(corsHeaders, 503, 'Email relay is temporarily unavailable.', 'EMAIL_NOT_CONFIGURED', requestId);
      }

      const sendRes = await sendViaResend(
        resendKey,
        fromEmail,
        ownerEmail,
        `[Lakshy] General Enquiry — ${cleanName}`,
        buildGeneralEnquiryHtml(cleanName, cleanPhone, cleanMsg)
      );

      await Promise.all([
        admin.from('notification_logs').upsert(
          [
            {
              event_type: 'general_enquiry',
              booking_ref: null,
              recipient_email: ownerEmail,
              channel: 'email',
              provider: 'resend',
              status: sendRes.ok ? 'sent' : 'failed',
              provider_message_id: sendRes.providerId || '',
              error_message: sendRes.error || '',
              is_read: false,
              idempotency_key: enqIdem,
              actor_email: 'website_contact',
              payload: { name: cleanName, phone: cleanPhone, message: cleanMsg },
            },
          ],
          { onConflict: 'idempotency_key' }
        ),
        admin.from('booking_rate_limits').insert([
          { ip_hash: ipHash, phone_digits: cleanPhone, action_type: 'general_enquiry' },
        ]),
      ]);

      return jsonResponse(
        { ok: sendRes.ok, status: sendRes.ok ? 'sent' : 'failed', error: sendRes.error || undefined },
        sendRes.ok ? 200 : 502,
        corsHeaders
      );
    }

    if (!ref || !name) {
      return safeErrorResponse(corsHeaders, 400, 'Missing booking reference or name.', 'MISSING_FIELDS', requestId);
    }

    const baseIdem = String(idempotencyKey || `${type}_${ref}_${newStatus || 'init'}`).slice(0, 120);

    const dispatchOutboxEmail = async ({
      eventType,
      recipient,
      subject,
      html,
      isRead,
      actorEmail,
      payload,
      idemSuffix,
    }: {
      eventType: string;
      recipient: string;
      subject: string;
      html: string;
      isRead: boolean;
      actorEmail: string;
      payload: Record<string, unknown>;
      idemSuffix: string;
    }) => {
      const fullIdem = `${baseIdem}_${idemSuffix}`.slice(0, 128);
      const { data: existing } = await admin
        .from('notification_logs')
        .select('id, status, provider_message_id')
        .eq('idempotency_key', fullIdem)
        .maybeSingle();

      if (existing && ['sent', 'delivered'].includes(existing.status)) {
        return { ok: true, status: existing.status, deduplicated: true, error: '' };
      }

      if (!resendKey || !recipient) {
        await admin.from('notification_logs').upsert(
          [
            {
              event_type: eventType,
              booking_ref: ref,
              recipient_email: recipient,
              channel: 'email',
              provider: 'resend',
              status: 'queued',
              error_message: 'Email relay not configured — queued for retry',
              is_read: isRead,
              idempotency_key: fullIdem,
              actor_email: actorEmail,
              next_retry_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
              payload,
            },
          ],
          { onConflict: 'idempotency_key' }
        );
        return { ok: false, status: 'queued', error: 'Email relay not configured' };
      }

      const { data: qRow } = await admin
        .from('notification_logs')
        .upsert(
          [
            {
              event_type: eventType,
              booking_ref: ref,
              recipient_email: recipient,
              channel: 'email',
              provider: 'resend',
              status: 'queued',
              is_read: isRead,
              idempotency_key: fullIdem,
              actor_email: actorEmail,
              payload,
            },
          ],
          { onConflict: 'idempotency_key' }
        )
        .select('id')
        .single();
      const outboxId = qRow?.id || null;

      const res = await sendViaResend(resendKey, fromEmail, recipient, subject, html);

      if (outboxId) {
        await admin
          .from('notification_logs')
          .update({
            status: res.ok ? 'sent' : 'failed',
            provider_message_id: res.providerId,
            error_message: res.error,
            next_retry_at: res.ok ? null : new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          })
          .eq('id', outboxId);
      }

      return { ok: res.ok, status: res.ok ? 'sent' : 'failed', error: res.error, providerId: res.providerId };
    };

    // 3. Status Update Notification (Verified 2FA Owner or Service Role only)
    if (type === 'status_update') {
      const authRes = isServiceCaller ? { ok: true, status: 200, email: 'system' } : await verifyOwnerJwt();
      if (!authRes.ok) {
        return safeErrorResponse(corsHeaders, authRes.status, 'Unauthorized status notification request.', 'UNAUTHORIZED', requestId);
      }

      if (!email || !email.includes('@')) {
        await admin.from('notification_logs').insert([
          {
            event_type: 'status_update',
            booking_ref: ref,
            recipient_email: '',
            channel: 'email',
            provider: 'resend',
            status: 'skipped',
            error_message: 'No customer email on booking record',
            actor_email: authRes.email,
            payload: { name, newStatus, service, date },
          },
        ]);
        return jsonResponse({ ok: true, skipped: true, reason: 'No customer email provided' }, 200, corsHeaders);
      }

      const cleanStatusSlug = String(newStatus || 'updated').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'updated';
      const idemSuffix = idempotencyKey ? 'status' : `status_${cleanStatusSlug}`;

      const res = await dispatchOutboxEmail({
        eventType: 'status_update',
        recipient: email,
        subject: `Lakshy Saree Draping (${ref}) — ${newStatus || 'Updated'}`,
        html: buildStatusEmailHtml(ref, name, newStatus || 'Updated', service, date),
        isRead: true,
        actorEmail: authRes.email,
        payload: { name, newStatus, service, date },
        idemSuffix,
      });

      return jsonResponse({ ok: res.ok, status: res.status, error: res.error || undefined }, 200, corsHeaders);
    }

    // 4. New Booking Notification (STRICTLY Service Role or Verified 2FA Owner — reject anon!)
    let actorEmail = 'system';
    if (!isServiceCaller) {
      const authRes = await verifyOwnerJwt();
      if (!authRes.ok) {
        return safeErrorResponse(corsHeaders, 403, 'Forbidden: internal or owner authorization required.', 'FORBIDDEN', requestId);
      }
      actorEmail = authRes.email;
    }

    const { data: existingBooking } = await admin
      .from('bookings')
      .select('ref')
      .eq('ref', ref)
      .maybeSingle();

    if (!existingBooking) {
      return safeErrorResponse(corsHeaders, 404, 'Booking reference not found.', 'NOT_FOUND', requestId);
    }

    const ownerEmail = await getOwnerEmail();
    const ownerRes = await dispatchOutboxEmail({
      eventType: 'new_booking',
      recipient: ownerEmail,
      subject: `[Lakshy] New Booking ${ref} — ${name}`,
      html: buildOwnerNewBookingHtml(ref, name, phone, service, date, extra),
      isRead: false,
      actorEmail,
      payload: { name, phone, service, date, extra, target: 'owner' },
      idemSuffix: 'owner',
    });

    let custRes = { ok: true, status: 'skipped', error: '' };
    if (email && email.includes('@')) {
      custRes = await dispatchOutboxEmail({
        eventType: 'new_booking_customer',
        recipient: email,
        subject: `Lakshy Saree Draping — Booking Received (${ref})`,
        html: buildCustomerNewBookingHtml(ref, name, service, date, extra),
        isRead: true,
        actorEmail,
        payload: { name, service, date, extra, target: 'customer' },
        idemSuffix: 'customer',
      });
    }

    return jsonResponse(
      {
        ok: ownerRes.ok,
        ownerStatus: ownerRes.status,
        customerStatus: custRes.status,
        error: ownerRes.error || custRes.error || undefined,
      },
      200,
      corsHeaders
    );
  } catch (err) {
    logStructuredError('booking-notify', requestId, 'UNHANDLED', err);
    return safeErrorResponse(corsHeaders, 500, 'An unexpected error occurred processing notification.', 'INTERNAL_ERROR', requestId);
  }
});
