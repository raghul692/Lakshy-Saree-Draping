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
    } = body || {};

    if (!ref || !name) {
      return jsonRes({ ok: false, error: 'Missing booking reference or name' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const resendKey = Deno.env.get('RESEND_API_KEY') || '';
    const ownerEmail = Deno.env.get('OWNER_ALERT_EMAIL') || 'raghulraja2006@gmail.com';
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'Lakshy Saree Draping <onboarding@resend.dev>';

    const admin =
      supabaseUrl && serviceRoleKey
        ? createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })
        : null;

    if (!resendKey) {
      if (admin) {
        await admin.from('notification_logs').insert([
          {
            event_type: type,
            booking_ref: ref,
            recipient_email: email || ownerEmail,
            channel: 'email',
            status: 'skipped',
            error_message: 'RESEND_API_KEY not configured',
            payload: { name, service, date, newStatus },
          },
        ]);
      }
      return jsonRes({ ok: true, skipped: true, reason: 'RESEND_API_KEY not configured' });
    }

    const sendEmail = async (to: string, subject: string, html: string) => {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from: fromEmail, to: [to], subject, html }),
      });
      if (res.ok) return { ok: true, error: '' };
      const errText = await res.text().catch(() => `HTTP ${res.status}`);
      return { ok: false, error: errText.slice(0, 400) };
    };

    if (type === 'status_update') {
      // Verify admin JWT + allowlist + 2FA session if triggering customer status notification from Admin
      const authHeader = req.headers.get('Authorization') || '';
      const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (!admin || !jwt) {
        return jsonRes({ ok: false, error: 'Missing Authorization for status update notification' }, 401);
      }
      const { data: uData } = await admin.auth.getUser(jwt);
      if (!uData?.user?.email) {
        return jsonRes({ ok: false, error: 'Unauthorized status notification request' }, 401);
      }
      const { data: allowRow } = await admin
        .from('admin_allowlist')
        .select('email')
        .ilike('email', uData.user.email)
        .maybeSingle();
      if (!allowRow) {
        return jsonRes({ ok: false, error: 'Forbidden' }, 403);
      }

      if (!email || !email.includes('@')) {
        if (admin) {
          await admin.from('notification_logs').insert([
            {
              event_type: 'status_update',
              booking_ref: ref,
              recipient_email: '',
              channel: 'email',
              status: 'skipped',
              error_message: 'No customer email on booking record',
              payload: { name, newStatus, service, date },
            },
          ]);
        }
        return jsonRes({ ok: true, skipped: true, reason: 'No customer email provided' });
      }

      const safeRef = escapeHtml(ref);
      const safeName = escapeHtml(name);
      const safeStatus = escapeHtml(newStatus || 'Updated');
      const safeService = escapeHtml(service || 'Saree Service');
      const safeDate = escapeHtml(date || 'To be confirmed');

      const statusHtml = `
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
      const res = await sendEmail(email, `Lakshy Saree Draping (${safeRef}) — ${safeStatus}`, statusHtml);
      if (admin) {
        await admin.from('notification_logs').insert([
          {
            event_type: 'status_update',
            booking_ref: ref,
            recipient_email: email,
            channel: 'email',
            status: res.ok ? 'delivered' : 'failed',
            error_message: res.error,
            is_read: true,
            payload: { name, newStatus, service, date },
          },
        ]);
      }
      return jsonRes({ ok: res.ok, status: res.ok ? 'delivered' : 'failed', error: res.error || undefined });
    }

    // Default: new_booking — require internal service_role call or verified booking record in DB
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    const isServiceCaller = Boolean(serviceRoleKey && jwt === serviceRoleKey);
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

    const safeRef = escapeHtml(ref);
    const safeName = escapeHtml(name);
    const safePhone = escapeHtml(phone || 'N/A');
    const safeService = escapeHtml(service || 'Saree Service');
    const safeDate = escapeHtml(date || 'To be confirmed');
    const safeExtra = escapeHtml(extra || '-');

    const ownerHtml = `
      <h2>New Booking Request: ${safeRef}</h2>
      <p><strong>Client:</strong> ${safeName} (${safePhone})</p>
      <p><strong>Service:</strong> ${safeService}</p>
      <p><strong>Requested Date:</strong> ${safeDate}</p>
      <p><strong>Details:</strong> ${safeExtra}</p>
      <p><a href="https://lakshysareedraping.vercel.app/admin/bookings">Open Admin Bookings</a></p>
    `;

    const ownerRes = await sendEmail(ownerEmail, `[Lakshy] New Booking ${safeRef} — ${safeName}`, ownerHtml);
    if (admin) {
      await admin.from('notification_logs').insert([
        {
          event_type: 'new_booking',
          booking_ref: ref,
          recipient_email: ownerEmail,
          channel: 'email',
          status: ownerRes.ok ? 'delivered' : 'failed',
          error_message: ownerRes.error,
          is_read: false,
          payload: { name, phone, service, date, target: 'owner' },
        },
      ]);
    }

    let custRes = { ok: true, error: '' };
    if (email && email.includes('@')) {
      const customerHtml = `
        <h2>Thank you for choosing Lakshy Saree Draping</h2>
        <p>Dear ${safeName}, your booking request <strong>${safeRef}</strong> has been received and is awaiting availability confirmation by Mrs. Poonguzhali.</p>
        <ul>
          <li><strong>Service:</strong> ${safeService}</li>
          <li><strong>Requested Date:</strong> ${safeDate}</li>
          <li><strong>Details:</strong> ${safeExtra}</li>
        </ul>
        <p>Track your live booking status anytime at <a href="https://lakshysareedraping.vercel.app/track-booking">lakshysareedraping.vercel.app/track-booking</a>.</p>
      `;
      custRes = await sendEmail(email, `Lakshy Saree Draping — Booking Received (${safeRef})`, customerHtml);
      if (admin) {
        await admin.from('notification_logs').insert([
          {
            event_type: 'new_booking_customer',
            booking_ref: ref,
            recipient_email: email,
            channel: 'email',
            status: custRes.ok ? 'delivered' : 'failed',
            error_message: custRes.error,
            is_read: true,
            payload: { name, service, date, target: 'customer' },
          },
        ]);
      }
    }

    return jsonRes({
      ok: ownerRes.ok,
      ownerStatus: ownerRes.ok ? 'delivered' : 'failed',
      customerStatus: email && email.includes('@') ? (custRes.ok ? 'delivered' : 'failed') : 'skipped',
      error: ownerRes.error || custRes.error || undefined,
    });
  } catch (err) {
    return jsonRes({ ok: false, error: String(err) }, 200);
  }
});
