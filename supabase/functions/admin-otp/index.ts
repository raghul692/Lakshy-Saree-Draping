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

function maskEmail(email: string): string {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return 'verified staff email';
  const shown = local.slice(0, 2);
  return `${shown}***@${domain}`;
}

function decodeJwtClaims(token: string): { session_id?: string; aal?: string } {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return {};
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return {};
  }
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const resendKey = Deno.env.get('RESEND_API_KEY') || '';
    const otpPepper = Deno.env.get('OTP_PEPPER') || serviceRoleKey.slice(0, 32);
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'Lakshy Saree Draping <onboarding@resend.dev>';
    const ownerOtpTargetEmail =
      Deno.env.get('ADMIN_OTP_EMAIL') ||
      Deno.env.get('OWNER_ALERT_EMAIL') ||
      'raghulraja2006@gmail.com';

    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return jsonRes({ ok: false, error: 'Missing Authorization token' }, 401);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
    if (userErr || !userData?.user?.email) {
      return jsonRes({ ok: false, error: 'Invalid or expired Supabase session' }, 401);
    }

    const user = userData.user;
    const claims = decodeJwtClaims(jwt);
    const sessionId = claims.session_id;
    const aal = claims.aal || 'aal1';

    if (!sessionId) {
      return jsonRes({ ok: false, error: 'Missing session_id in auth token' }, 401);
    }

    // Look up staff_accounts (and fallback to admin_allowlist for owner migration safety)
    let { data: staffRow } = await admin
      .from('staff_accounts')
      .select('id, user_id, email, display_name, role, artist_id, is_active, require_2fa, revoked_at')
      .ilike('email', user.email)
      .maybeSingle();

    if (!staffRow) {
      const { data: allowRow } = await admin
        .from('admin_allowlist')
        .select('email, display_name')
        .ilike('email', user.email)
        .maybeSingle();

      if (allowRow) {
        const { data: createdOwner } = await admin
          .from('staff_accounts')
          .insert([
            {
              user_id: user.id,
              email: user.email.toLowerCase(),
              display_name: allowRow.display_name || 'Studio Owner',
              role: 'owner',
              is_active: true,
              require_2fa: true,
              activated_at: new Date().toISOString(),
            },
          ])
          .select('id, user_id, email, display_name, role, artist_id, is_active, require_2fa, revoked_at')
          .single();
        staffRow = createdOwner || null;
      }
    }

    if (!staffRow || !staffRow.is_active || staffRow.revoked_at) {
      return jsonRes({ ok: false, error: 'Account is disabled or not authorized for studio access.' }, 403);
    }

    // Bind user_id & activated_at on first login
    if (!staffRow.user_id) {
      await admin
        .from('staff_accounts')
        .update({ user_id: user.id, activated_at: new Date().toISOString() })
        .eq('id', staffRow.id);
      staffRow.user_id = user.id;
    }

    const otpTargetEmail = staffRow.role === 'owner' ? ownerOtpTargetEmail : user.email;
    const staffProfile = {
      id: staffRow.id,
      email: staffRow.email,
      displayName: staffRow.display_name,
      role: staffRow.role,
      artistId: staffRow.artist_id || null,
      isActive: staffRow.is_active,
      require2fa: staffRow.require_2fa,
    };

    const { data: sess } = await admin
      .from('admin_2fa_sessions')
      .select('session_id, method, verified_at, last_activity_at, expires_at, revoked_at')
      .eq('session_id', sessionId)
      .eq('user_id', user.id)
      .maybeSingle();

    const nowMs = Date.now();
    const idleCutoff = nowMs - 35 * 60 * 1000;
    const verified =
      aal === 'aal2' ||
      Boolean(
        sess &&
          !sess.revoked_at &&
          new Date(sess.expires_at).getTime() > nowMs &&
          new Date(sess.last_activity_at).getTime() > idleCutoff
      );

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || 'status');

    if (action === 'status') {
      return jsonRes({
        ok: true,
        isAdmin: true,
        verified,
        aal,
        maskedTarget: maskEmail(otpTargetEmail),
        expiresAt: sess?.expires_at || null,
        staffProfile,
      });
    }

    if (action === 'ping') {
      const nowIso = new Date().toISOString();
      const cutoffIso = new Date(Date.now() - 35 * 60 * 1000).toISOString();
      const { data: updated } = await admin
        .from('admin_2fa_sessions')
        .update({ last_activity_at: nowIso })
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
        .is('revoked_at', null)
        .gt('expires_at', nowIso)
        .gt('last_activity_at', cutoffIso)
        .select('session_id, expires_at')
        .maybeSingle();

      return jsonRes({
        ok: true,
        active: Boolean(updated),
        expiresAt: updated?.expires_at || null,
        staffProfile,
      });
    }

    if (action === 'revoke') {
      const scope = body?.scope === 'global' ? 'global' : 'current';
      const nowIso = new Date().toISOString();
      const q = admin.from('admin_2fa_sessions').update({ revoked_at: nowIso }).eq('user_id', user.id);
      if (scope !== 'global') {
        await q.eq('session_id', sessionId);
      } else {
        await q.is('revoked_at', null);
      }
      await admin.from('admin_audit_logs').insert([
        {
          actor_id: user.id,
          actor_email: user.email,
          actor_role: staffRow.role,
          action: 'AUTH_SESSION_REVOKED',
          target_type: 'auth_session',
          target_id: scope === 'global' ? user.id : sessionId,
          summary: scope === 'global' ? 'Signed out all studio devices globally' : 'Signed out current studio session',
        },
      ]);
      return jsonRes({ ok: true, scope });
    }

    if (action === 'list_active_sessions') {
      if (!verified) {
        return jsonRes({ ok: false, error: '2FA verification required' }, 403);
      }
      let q = admin
        .from('admin_2fa_sessions')
        .select('session_id, user_id, method, verified_at, last_activity_at, expires_at, revoked_at')
        .is('revoked_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('last_activity_at', { ascending: false })
        .limit(30);

      if (staffRow.role !== 'owner' || body?.scope !== 'all') {
        q = q.eq('user_id', user.id);
      }

      const { data: sessionsList, error: sessErr } = await q;
      if (sessErr) {
        return jsonRes({ ok: false, error: sessErr.message }, 500);
      }
      return jsonRes({
        ok: true,
        currentSessionId: sessionId,
        sessions: sessionsList || [],
      });
    }

    if (action === 'revoke_session_id') {
      if (!verified) {
        return jsonRes({ ok: false, error: '2FA verification required' }, 403);
      }
      const targetSid = String(body?.targetSessionId || '').trim();
      if (!targetSid) {
        return jsonRes({ ok: false, error: 'Missing targetSessionId' }, 400);
      }
      let q = admin
        .from('admin_2fa_sessions')
        .update({ revoked_at: new Date().toISOString() })
        .eq('session_id', targetSid);
      if (staffRow.role !== 'owner') {
        q = q.eq('user_id', user.id);
      }
      await q;
      await admin.from('admin_audit_logs').insert([
        {
          actor_id: user.id,
          actor_email: user.email,
          actor_role: staffRow.role,
          action: 'AUTH_SESSION_REVOKED',
          target_type: 'auth_session',
          target_id: targetSid,
          summary: `Revoked active 2FA session ${targetSid}`,
        },
      ]);
      return jsonRes({ ok: true, revokedSessionId: targetSid });
    }

    // Owner-only Staff Lifecycle Actions
    if (action === 'list_staff' || action === 'invite_staff' || action === 'update_staff' || action === 'revoke_staff') {
      if (!verified || staffRow.role !== 'owner') {
        return jsonRes({ ok: false, error: 'Forbidden: verified owner privileges required' }, 403);
      }

      if (action === 'list_staff') {
        const [{ data: staff }, { data: artists }] = await Promise.all([
          admin
            .from('staff_accounts')
            .select('id, user_id, email, display_name, role, artist_id, is_active, require_2fa, invited_at, activated_at, revoked_at, created_at')
            .order('created_at', { ascending: true }),
          admin
            .from('team_artists')
            .select('id, name, role, specialties, is_active')
            .order('name', { ascending: true }),
        ]);
        return jsonRes({ ok: true, staff: staff || [], artists: artists || [] });
      }

      if (action === 'invite_staff') {
        const inviteEmail = String(body?.email || '').trim().toLowerCase();
        const displayName = String(body?.displayName || '').trim() || inviteEmail.split('@')[0];
        const role = String(body?.role || '').trim();
        const artistId = body?.artistId ? String(body.artistId).trim() : null;

        if (!inviteEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail)) {
          return jsonRes({ ok: false, error: 'Please provide a valid staff email address.' }, 400);
        }
        if (!['owner', 'draping_artist', 'studio_artisan'].includes(role)) {
          return jsonRes({ ok: false, error: 'Invalid role selected.' }, 400);
        }

        // Check existing auth user or send Supabase invite
        let invitedUserId: string | null = null;
        let inviteNote = 'Staff record ready';
        const { data: listUsersData } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
        const existingAuthUser = (listUsersData?.users || []).find(
          (u) => String(u.email || '').toLowerCase() === inviteEmail
        );

        if (existingAuthUser) {
          invitedUserId = existingAuthUser.id;
          inviteNote = 'Linked existing Supabase Auth user';
        } else {
          const { data: invData, error: invErr } = await admin.auth.admin.inviteUserByEmail(inviteEmail, {
            redirectTo: 'https://lakshysareedraping.vercel.app/admin/login',
            data: { display_name: displayName, studio_role: role },
          });
          if (invErr) {
            return jsonRes({ ok: false, error: `Could not send invite email: ${invErr.message}` }, 400);
          }
          invitedUserId = invData?.user?.id || null;
          inviteNote = 'Sent time-limited Supabase Auth invitation email';
        }

        const { data: upsertedStaff, error: staffErr } = await admin
          .from('staff_accounts')
          .upsert(
            [
              {
                user_id: invitedUserId,
                email: inviteEmail,
                display_name: displayName,
                role,
                artist_id: role === 'draping_artist' ? artistId : null,
                is_active: true,
                require_2fa: true,
                invited_by: user.id,
                invited_at: new Date().toISOString(),
                revoked_at: null,
              },
            ],
            { onConflict: 'email' }
          )
          .select()
          .single();

        if (staffErr) {
          return jsonRes({ ok: false, error: staffErr.message }, 500);
        }

        await admin.from('admin_audit_logs').insert([
          {
            actor_id: user.id,
            actor_email: user.email,
            actor_role: 'owner',
            action: 'STAFF_INVITED',
            target_type: 'staff_account',
            target_id: inviteEmail,
            summary: `Invited ${displayName} (${inviteEmail}) as ${role} (${inviteNote})`,
            after_data: { role, artist_id: artistId, is_active: true },
          },
        ]);

        return jsonRes({ ok: true, staff: upsertedStaff, message: inviteNote });
      }

      if (action === 'update_staff') {
        const staffId = String(body?.staffId || '').trim();
        const role = String(body?.role || '').trim();
        const artistId = body?.artistId ? String(body.artistId).trim() : null;
        const displayName = String(body?.displayName || '').trim();

        const { data: target } = await admin
          .from('staff_accounts')
          .select('*')
          .eq('id', staffId)
          .maybeSingle();

        if (!target) {
          return jsonRes({ ok: false, error: 'Staff record not found.' }, 404);
        }
        if (target.id === staffRow.id && role && role !== 'owner') {
          return jsonRes({ ok: false, error: 'You cannot downgrade your own owner role.' }, 400);
        }

        const patch: Record<string, unknown> = {};
        if (['owner', 'draping_artist', 'studio_artisan'].includes(role)) patch.role = role;
        if (displayName) patch.display_name = displayName;
        patch.artist_id = (patch.role || target.role) === 'draping_artist' ? artistId : null;

        const { data: updatedStaff, error: updErr } = await admin
          .from('staff_accounts')
          .update(patch)
          .eq('id', staffId)
          .select()
          .single();

        if (updErr) {
          return jsonRes({ ok: false, error: updErr.message }, 500);
        }

        await admin.from('admin_audit_logs').insert([
          {
            actor_id: user.id,
            actor_email: user.email,
            actor_role: 'owner',
            action: 'STAFF_UPDATED',
            target_type: 'staff_account',
            target_id: target.email,
            summary: `Updated staff role/profile for ${target.email}`,
            before_data: { role: target.role, artist_id: target.artist_id },
            after_data: patch,
          },
        ]);

        return jsonRes({ ok: true, staff: updatedStaff });
      }

      if (action === 'revoke_staff') {
        const staffId = String(body?.staffId || '').trim();
        const reactivate = body?.reactivate === true;
        const { data: target } = await admin
          .from('staff_accounts')
          .select('*')
          .eq('id', staffId)
          .maybeSingle();

        if (!target) {
          return jsonRes({ ok: false, error: 'Staff record not found.' }, 404);
        }
        if (target.id === staffRow.id && !reactivate) {
          return jsonRes({ ok: false, error: 'You cannot revoke your own active owner account.' }, 400);
        }

        const nowIso = new Date().toISOString();
        const { data: updatedStaff, error: updErr } = await admin
          .from('staff_accounts')
          .update({
            is_active: reactivate,
            revoked_at: reactivate ? null : nowIso,
          })
          .eq('id', staffId)
          .select()
          .single();

        if (updErr) {
          return jsonRes({ ok: false, error: updErr.message }, 500);
        }

        if (!reactivate && target.user_id) {
          await admin
            .from('admin_2fa_sessions')
            .update({ revoked_at: nowIso })
            .eq('user_id', target.user_id)
            .is('revoked_at', null);
          await admin.auth.admin.signOut(target.user_id, 'global').catch(() => {});
        }

        await admin.from('admin_audit_logs').insert([
          {
            actor_id: user.id,
            actor_email: user.email,
            actor_role: 'owner',
            action: reactivate ? 'STAFF_REACTIVATED' : 'STAFF_REVOKED',
            target_type: 'staff_account',
            target_id: target.email,
            summary: reactivate
              ? `Reactivated staff access for ${target.email}`
              : `Revoked staff access and all active sessions for ${target.email}`,
          },
        ]);

        return jsonRes({ ok: true, staff: updatedStaff });
      }
    }

    if (action === 'totp_verified') {
      if (aal !== 'aal2') {
        return jsonRes({ ok: false, error: 'AAL2 session required for TOTP verification' }, 403);
      }
      const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
      await admin.from('admin_2fa_sessions').upsert(
        [
          {
            session_id: sessionId,
            user_id: user.id,
            method: 'totp',
            verified_at: new Date().toISOString(),
            last_activity_at: new Date().toISOString(),
            expires_at: expiresAt,
            revoked_at: null,
          },
        ],
        { onConflict: 'session_id' }
      );
      await admin.from('admin_audit_logs').insert([
        {
          actor_id: user.id,
          actor_email: user.email,
          actor_role: staffRow.role,
          action: 'AUTH_LOGIN_SUCCESS',
          target_type: 'auth_session',
          target_id: sessionId,
          summary: `${staffRow.role} verified Step 2 via Authenticator App (TOTP)`,
        },
      ]);
      return jsonRes({ ok: true, verified: true, expiresAt, staffProfile });
    }

    if (action === 'send') {
      const now = Date.now();
      const { data: recentOtps } = await admin
        .from('admin_otp_codes')
        .select('id, created_at, locked_until, resend_count, session_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(8);

      const lockedRow = (recentOtps || []).find(
        (r) => r.locked_until && new Date(r.locked_until).getTime() > now
      );
      if (lockedRow) {
        const retrySec = Math.ceil((new Date(lockedRow.locked_until).getTime() - now) / 1000);
        return jsonRes(
          {
            ok: false,
            error: `Too many failed attempts. Verification locked for ${Math.ceil(retrySec / 60)} min.`,
            retryAfterSeconds: retrySec,
          },
          429
        );
      }

      const lastSameSession = (recentOtps || []).find((r) => r.session_id === sessionId);
      if (lastSameSession) {
        const elapsed = Math.floor((now - new Date(lastSameSession.created_at).getTime()) / 1000);
        if (elapsed < 60 && body?.force !== true) {
          return jsonRes(
            {
              ok: true,
              alreadySent: true,
              cooldownSeconds: 60 - elapsed,
              maskedTarget: maskEmail(otpTargetEmail),
            },
            200
          );
        }
        if (elapsed < 60 && body?.force === true) {
          return jsonRes(
            {
              ok: false,
              error: `Please wait ${60 - elapsed}s before requesting another code.`,
              retryAfterSeconds: 60 - elapsed,
            },
            429
          );
        }
      }

      const fifteenMinAgo = now - 15 * 60 * 1000;
      const sendsInWindow = (recentOtps || []).filter(
        (r) => new Date(r.created_at).getTime() > fifteenMinAgo
      ).length;
      if (sendsInWindow >= 5) {
        return jsonRes(
          { ok: false, error: 'OTP send rate limit reached. Please wait 15 minutes.', retryAfterSeconds: 900 },
          429
        );
      }

      const rand = crypto.getRandomValues(new Uint32Array(1))[0];
      const otpCode = String(100000 + (rand % 900000));
      const codeHash = await sha256Hex(`${otpCode}:${otpPepper}:${sessionId}`);
      const expiresAt = new Date(now + 5 * 60 * 1000).toISOString();

      await admin
        .from('admin_otp_codes')
        .update({ consumed_at: new Date(now).toISOString() })
        .eq('user_id', user.id)
        .eq('session_id', sessionId)
        .is('consumed_at', null);

      const { error: insertErr } = await admin.from('admin_otp_codes').insert([
        {
          user_id: user.id,
          session_id: sessionId,
          code_hash: codeHash,
          attempts: 0,
          resend_count: sendsInWindow + 1,
          expires_at: expiresAt,
        },
      ]);
      if (insertErr) {
        return jsonRes({ ok: false, error: 'Failed to create OTP challenge' }, 500);
      }

      let emailOk = false;
      let emailError = '';
      let providerId = '';
      if (resendKey) {
        const html = `
          <div style="font-family: Georgia, serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #C5A059; border-radius: 8px; background: #FFFBF5; color: #24171A;">
            <p style="font-family: sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.2em; color: #7C5C24; margin: 0 0 8px;">Lakshy Saree Draping · Studio Security (${staffRow.role})</p>
            <h2 style="margin: 0 0 12px; color: #541432;">Your 2-Step Verification Code</h2>
            <p style="font-family: sans-serif; font-size: 14px; line-height: 1.5; color: #5E4E52;">
              A sign-in to the Studio Control Center (<strong>${user.email}</strong>) requires verification. Enter this 6-digit code within 5 minutes:
            </p>
            <div style="margin: 20px 0; padding: 16px; background: #310A1F; color: #F7D488; text-align: center; font-family: monospace; font-size: 32px; letter-spacing: 8px; font-weight: bold; border-radius: 6px;">
              ${otpCode}
            </div>
            <p style="font-family: sans-serif; font-size: 12px; color: #7D6A6F;">
              If you did not attempt to sign in, change your password immediately. Never share this code with anyone.
            </p>
          </div>
        `;
        const resendResp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [otpTargetEmail],
            subject: `${otpCode} — Lakshy Studio Verification Code`,
            html,
          }),
        });
        emailOk = resendResp.ok;
        if (resendResp.ok) {
          const rJson = await resendResp.json().catch(() => ({}));
          providerId = String(rJson?.id || '');
        } else {
          emailError = await resendResp.text().catch(() => `HTTP ${resendResp.status}`);
        }
      } else {
        emailError = 'RESEND_API_KEY not configured';
      }

      await admin.from('notification_logs').insert([
        {
          event_type: 'admin_otp',
          booking_ref: null,
          recipient_email: otpTargetEmail,
          channel: 'email',
          provider: 'resend',
          provider_message_id: providerId,
          status: emailOk ? 'sent' : 'failed',
          error_message: emailError.slice(0, 400),
          is_read: true,
          actor_email: user.email,
          payload: { adminEmail: user.email, role: staffRow.role },
        },
      ]);

      await admin.from('admin_audit_logs').insert([
        {
          actor_id: user.id,
          actor_email: user.email,
          actor_role: staffRow.role,
          action: emailOk ? 'AUTH_OTP_SENT' : 'AUTH_OTP_SEND_FAILED',
          target_type: 'auth_session',
          target_id: sessionId,
          summary: emailOk
            ? `Sent 6-digit login OTP to ${maskEmail(otpTargetEmail)}`
            : `Failed to send login OTP email: ${emailError.slice(0, 120)}`,
        },
      ]);

      if (!emailOk) {
        return jsonRes({ ok: false, error: `Email delivery failed: ${emailError}` }, 502);
      }

      return jsonRes({
        ok: true,
        maskedTarget: maskEmail(otpTargetEmail),
        expiresInSeconds: 300,
        cooldownSeconds: 60,
      });
    }

    if (action === 'verify') {
      const code = String(body?.code || '').replace(/\D/g, '');
      if (code.length !== 6) {
        return jsonRes({ ok: false, error: 'Please enter the 6-digit numeric verification code.' }, 400);
      }

      const now = Date.now();
      const { data: challenge } = await admin
        .from('admin_otp_codes')
        .select('*')
        .eq('user_id', user.id)
        .eq('session_id', sessionId)
        .is('consumed_at', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!challenge) {
        return jsonRes({ ok: false, error: 'No active OTP challenge found. Request a new code.' }, 400);
      }

      if (challenge.locked_until && new Date(challenge.locked_until).getTime() > now) {
        const mins = Math.ceil((new Date(challenge.locked_until).getTime() - now) / 60000);
        return jsonRes({ ok: false, error: `Verification temporarily locked. Try again in ${mins} min.` }, 429);
      }

      if (new Date(challenge.expires_at).getTime() < now) {
        await admin.from('admin_otp_codes').update({ consumed_at: new Date(now).toISOString() }).eq('id', challenge.id);
        return jsonRes({ ok: false, error: 'Verification code expired. Please request a new 6-digit code.' }, 401);
      }

      const expectedHash = await sha256Hex(`${code}:${otpPepper}:${sessionId}`);
      if (!timingSafeEqualStr(expectedHash, challenge.code_hash)) {
        const nextAttempts = Number(challenge.attempts || 0) + 1;
        const lockUntil = nextAttempts >= 3 ? new Date(now + 15 * 60 * 1000).toISOString() : null;
        await admin
          .from('admin_otp_codes')
          .update({
            attempts: nextAttempts,
            locked_until: lockUntil,
            consumed_at: nextAttempts >= 3 ? new Date(now).toISOString() : null,
          })
          .eq('id', challenge.id);

        await admin.from('admin_audit_logs').insert([
          {
            actor_id: user.id,
            actor_email: user.email,
            actor_role: staffRow.role,
            action: 'AUTH_OTP_FAILED',
            target_type: 'auth_session',
            target_id: sessionId,
            summary: `Invalid OTP attempt (${nextAttempts}/3)${lockUntil ? ' — Session locked 15m' : ''}`,
          },
        ]);

        const remaining = Math.max(0, 3 - nextAttempts);
        return jsonRes(
          {
            ok: false,
            error:
              remaining === 0
                ? 'Maximum attempts reached. Verification locked for 15 minutes.'
                : `Invalid code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
            attemptsRemaining: remaining,
          },
          remaining === 0 ? 429 : 401
        );
      }

      const nowIso = new Date(now).toISOString();
      const expiresAt = new Date(now + 12 * 60 * 60 * 1000).toISOString();
      await admin.from('admin_otp_codes').update({ consumed_at: nowIso }).eq('id', challenge.id);
      await admin.from('admin_2fa_sessions').upsert(
        [
          {
            session_id: sessionId,
            user_id: user.id,
            method: 'email_otp',
            verified_at: nowIso,
            last_activity_at: nowIso,
            expires_at: expiresAt,
            revoked_at: null,
          },
        ],
        { onConflict: 'session_id' }
      );

      await admin.from('admin_audit_logs').insert([
        {
          actor_id: user.id,
          actor_email: user.email,
          actor_role: staffRow.role,
          action: 'AUTH_LOGIN_SUCCESS',
          target_type: 'auth_session',
          target_id: sessionId,
          summary: `${staffRow.role} completed 2-Step Verification (Password + Email OTP)`,
        },
      ]);

      return jsonRes({ ok: true, verified: true, expiresAt, staffProfile });
    }

    return jsonRes({ ok: false, error: 'Unsupported action' }, 400);
  } catch (err) {
    return jsonRes({ ok: false, error: String(err) }, 500);
  }
});
