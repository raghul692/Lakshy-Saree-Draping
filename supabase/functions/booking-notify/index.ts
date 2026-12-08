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

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendViaResend(
  resendKey: string,
  fromEmail: string,
  to: string,
  subject: string,
  html: string
) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: fromEmail, to: [to], subject, html }),
  });

  if (res.ok) {
    const json = await res.json().catch(() => ({}));
    return { ok: true, providerId: String(json?.id || ''), error: '' };
  }
  const errText = await res.text().catch(() => `HTTP ${res.status}`);
  return { ok: false, providerId: '', error: errText.slice(0, 400) };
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
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const {
      type = 'new_booking',
      ref,
      name,
      email,
      phone,
      service,
      date,
      extra,
      newStatus,
      idempotencyKey,
      retryOutboxId,
    } = body || {};

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const resendKey = Deno.env.get('RESEND_API_KEY') || '';
    const ownerEmail = Deno.env.get('OWNER_ALERT_EMAIL') || 'raghulraja2006@gmail.com';
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'Lakshy Saree Draping <onboarding@resend.dev>';

    const admin =
      supabaseUrl && serviceRoleKey
        ? createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })
        : null;

    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    const isServiceCaller = Boolean(serviceRoleKey && jwt === serviceRoleKey);

    const verifyOwnerJwt = async () => {
      if (!admin || !jwt) return { ok: false, status: 401, email: '' };
      const { data: uData } = await admin.auth.getUser(jwt);
      if (!uData?.user?.email) return { ok: false, status: 401, email: '' };
      const { data: staffRow } = await admin
        .from('staff_accounts')
        .select('role, is_active, revoked_at')
        .ilike('email', uData.user.email)
        .maybeSingle();
      if (!staffRow || !staffRow.is_active || staffRow.revoked_at || staffRow.role !== 'owner') {
        return { ok: false, status: 403, email: uData.user.email };
      }
      return { ok: true, status: 200, email: uData.user.email };
    };

    // Owner 1-click Outbox Retry
    if (retryOutboxId) {
      const authRes = await verifyOwnerJwt();
      if (!authRes.ok || !admin) {
        return jsonRes({ ok: false, error: 'Forbidden: owner verification required to retry outbox' }, authRes.status);
      }

      const { data: logRow } = await admin
        .from('notification_logs')
        .select('*')
        .eq('id', String(retryOutboxId))
        .maybeSingle();

      if (!logRow) {
        return jsonRes({ ok: false, error: 'Outbox item not found' }, 404);
      }
      if (!logRow.recipient_email || !String(logRow.recipient_email).includes('@')) {
        return jsonRes({ ok: false, error: 'No valid email recipient on this outbox entry' }, 400);
      }
      if (Number(logRow.attempt_count || 1) >= Number(logRow.max_attempts || 3)) {
        return jsonRes({ ok: false, error: 'Maximum retry attempts reached for this outbox item. Use WhatsApp fallback.' }, 429);
      }
      if (!resendKey) {
        return jsonRes({ ok: false, error: 'RESEND_API_KEY not configured' }, 503);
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

      return jsonRes({
        ok: sendRes.ok,
        status: sendRes.ok ? 'sent' : 'failed',
        attemptCount: nextAttempt,
        providerMessageId: sendRes.providerId || undefined,
        error: sendRes.error || undefined,
      });
    }

    // General Enquiry from /contact (rate-limited public email notification to owner)
    if (type === 'general_enquiry') {
      const cleanName = String(name || '').trim();
      const rawPhone = String(phone || '').replace(/\D/g, '');
      const cleanPhone = rawPhone.length === 12 && rawPhone.startsWith('91') ? rawPhone.slice(2) : rawPhone;
      const cleanMsg = String(extra || body?.message || '').trim();

      if (cleanName.length < 2 || !/^[6-9]\d{9}$/.test(cleanPhone) || cleanMsg.length < 5 || cleanMsg.length > 1500) {
        return jsonRes({ ok: false, error: 'Please enter a valid name, 10-digit Indian mobile number, and enquiry message.' }, 400);
      }

      if (admin) {
        const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
        const { count: recentEnq } = await admin
          .from('notification_logs')
          .select('id', { count: 'exact', head: true })
          .eq('event_type', 'general_enquiry')
          .eq('recipient_email', ownerEmail)
          .gte('created_at', fifteenMinAgo);

        if ((recentEnq ?? 0) >= 8) {
          return jsonRes({ ok: false, error: 'Too many enquiries sent recently. Please contact us directly on WhatsApp.' }, 429);
        }
      }

      const enqRef = String(ref || `ENQ-${Date.now().toString(36).toUpperCase()}`).slice(0, 32);
      const enqIdem = String(idempotencyKey || `enquiry_${cleanPhone}_${enqRef}`).slice(0, 120);

      if (!resendKey) {
        if (admin) {
          await admin.from('notification_logs').insert([
            {
              event_type: 'general_enquiry',
              booking_ref: null,
              recipient_email: ownerEmail,
              channel: 'email',
              provider: 'resend',
              status: 'queued',
              error_message: 'RESEND_API_KEY not configured — queued',
              is_read: false,
              idempotency_key: enqIdem,
              actor_email: 'website_contact',
              payload: { name: cleanName, phone: cleanPhone, message: cleanMsg },
            },
          ]);
        }
        return jsonRes({ ok: false, status: 'queued', error: 'Email relay is temporarily unavailable' }, 503);
      }

      const sendRes = await sendViaResend(
        resendKey,
        fromEmail,
        ownerEmail,
        `[Lakshy] General Enquiry — ${cleanName}`,
        buildGeneralEnquiryHtml(cleanName, cleanPhone, cleanMsg)
      );

      if (admin) {
        await admin.from('notification_logs').insert([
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
        ]);
      }

      return jsonRes({ ok: sendRes.ok, status: sendRes.ok ? 'sent' : 'failed', error: sendRes.error || undefined }, sendRes.ok ? 200 : 502);
    }

    if (!ref || !name) {
      return jsonRes({ ok: false, error: 'Missing booking reference or name' }, 400);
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
      const fullIdem = `${baseIdem}_${idemSuffix}`;
      if (admin) {
        const { data: existing } = await admin
          .from('notification_logs')
          .select('id, status, provider_message_id')
          .eq('idempotency_key', fullIdem)
          .maybeSingle();

        if (existing && ['sent', 'delivered'].includes(existing.status)) {
          return { ok: true, status: existing.status, deduplicated: true, error: '' };
        }
      }

      if (!resendKey) {
        if (admin) {
          await admin.from('notification_logs').upsert(
            [
              {
                event_type: eventType,
                booking_ref: ref,
                recipient_email: recipient,
                channel: 'email',
                provider: 'resend',
                status: 'queued',
                error_message: 'RESEND_API_KEY not configured — queued for retry',
                is_read: isRead,
                idempotency_key: fullIdem,
                actor_email: actorEmail,
                next_retry_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
                payload,
              },
            ],
            { onConflict: 'idempotency_key' }
          );
        }
        return { ok: false, status: 'queued', error: 'RESEND_API_KEY not configured' };
      }

      // 1) Create queued outbox record first
      let outboxId: string | null = null;
      if (admin) {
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
        outboxId = qRow?.id || null;
      }

      // 2) Dispatch through Resend
      const res = await sendViaResend(resendKey, fromEmail, recipient, subject, html);

      // 3) Record provider outcome (sent vs failed; delivered comes from webhook)
      if (admin && outboxId) {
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

    if (type === 'status_update') {
      const authRes = await verifyOwnerJwt();
      if (!authRes.ok) {
        return jsonRes({ ok: false, error: 'Unauthorized status notification request' }, authRes.status);
      }

      if (!email || !email.includes('@')) {
        if (admin) {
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
        }
        return jsonRes({ ok: true, skipped: true, reason: 'No customer email provided' });
      }

      const res = await dispatchOutboxEmail({
        eventType: 'status_update',
        recipient: email,
        subject: `Lakshy Saree Draping (${ref}) — ${newStatus || 'Updated'}`,
        html: buildStatusEmailHtml(ref, name, newStatus || 'Updated', service, date),
        isRead: true,
        actorEmail: authRes.email,
        payload: { name, newStatus, service, date },
        idemSuffix: `status_${Date.now()}`,
      });

      return jsonRes({ ok: res.ok, status: res.status, error: res.error || undefined });
    }

    // Default: new_booking
    if (!isServiceCaller && admin) {
      const { data: existingBooking } = await admin
        .from('bookings')
        .select('ref')
        .eq('ref', String(ref))
        .maybeSingle();
      if (!existingBooking) {
        return jsonRes({ ok: false, error: 'Unauthorized notification request' }, 403);
      }
    }

    const ownerRes = await dispatchOutboxEmail({
      eventType: 'new_booking',
      recipient: ownerEmail,
      subject: `[Lakshy] New Booking ${ref} — ${name}`,
      html: buildOwnerNewBookingHtml(ref, name, phone, service, date, extra),
      isRead: false,
      actorEmail: 'system',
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
        actorEmail: 'system',
        payload: { name, service, date, extra, target: 'customer' },
        idemSuffix: 'customer',
      });
    }

    return jsonRes({
      ok: ownerRes.ok,
      ownerStatus: ownerRes.status,
      customerStatus: custRes.status,
      error: ownerRes.error || custRes.error || undefined,
    });
  } catch (err) {
    return jsonRes({ ok: false, error: String(err) }, 200);
  }
});
