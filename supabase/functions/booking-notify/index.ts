import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { ref, name, email, phone, service, date, extra } = body || {};
    if (!ref || !name) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing booking reference or name' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const resendKey = Deno.env.get('RESEND_API_KEY');
    const ownerEmail = Deno.env.get('OWNER_ALERT_EMAIL') || 'raghulraja2006@gmail.com';
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'Lakshy Saree Draping <onboarding@resend.dev>';

    if (!resendKey) {
      return new Response(
        JSON.stringify({ ok: true, skipped: true, reason: 'RESEND_API_KEY not configured' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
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
      return res.ok;
    };

    const ownerHtml = `
      <h2>New Booking Request: ${ref}</h2>
      <p><strong>Client:</strong> ${name} (${phone || 'N/A'})</p>
      <p><strong>Service:</strong> ${service || 'Saree Service'}</p>
      <p><strong>Requested Date:</strong> ${date || 'To be confirmed'}</p>
      <p><strong>Details:</strong> ${extra || '-'}</p>
      <p><a href="https://lakshysareedraping.vercel.app/admin/bookings">Open Admin Bookings</a></p>
    `;

    const jobs: Promise<boolean>[] = [
      sendEmail(ownerEmail, `[Lakshy] New Booking ${ref} — ${name}`, ownerHtml),
    ];

    if (email && email.includes('@')) {
      const customerHtml = `
        <h2>Thank you for choosing Lakshy Saree Draping</h2>
        <p>Dear ${name}, your booking request <strong>${ref}</strong> has been received and is awaiting availability confirmation by Mrs. Poonguzhali.</p>
        <ul>
          <li><strong>Service:</strong> ${service || 'Saree Service'}</li>
          <li><strong>Requested Date:</strong> ${date || 'To be confirmed'}</li>
          <li><strong>Details:</strong> ${extra || '-'}</li>
        </ul>
        <p>Track your live booking status anytime at <a href="https://lakshysareedraping.vercel.app/track-booking">lakshysareedraping.vercel.app/track-booking</a>.</p>
      `;
      jobs.push(sendEmail(email, `Lakshy Saree Draping — Booking Received (${ref})`, customerHtml));
    }

    await Promise.allSettled(jobs);

    return new Response(JSON.stringify({ ok: true, sent: jobs.length }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
