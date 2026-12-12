import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  buildCorsHeaders,
  fetchWithTimeout,
  hmacSha256Hex,
  isValidEmail,
  jsonResponse,
  logStructuredError,
  readTextWithLimit,
  safeErrorResponse,
} from '../_shared/security.ts';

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

serve(async (req) => {
  const requestId = crypto.randomUUID();
  const corsHeaders = buildCorsHeaders(req, '', Deno.env.get('ALLOWED_ORIGINS'));

  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return safeErrorResponse(corsHeaders, 405, 'Method not allowed', 'METHOD_NOT_ALLOWED', requestId);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const resendKey = Deno.env.get('RESEND_API_KEY') || '';
    const rawOtpPepper = Deno.env.get('OTP_PEPPER') || '';
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'Lakshy Saree Draping <onboarding@resend.dev>';

    if (!supabaseUrl || !serviceRoleKey) {
      return safeErrorResponse(corsHeaders, 500, 'Authentication service is temporarily unavailable.', 'SERVER_CONFIG_ERROR', requestId);
    }

    const bodyRes = await readTextWithLimit(req, 65536);
    if (!bodyRes.ok) {
      return safeErrorResponse(corsHeaders, bodyRes.status, bodyRes.error, bodyRes.code, requestId);
    }

    let body: Record<string, unknown> = {};
    if (bodyRes.text.trim()) {
      try {
        const parsed = JSON.parse(bodyRes.text);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return safeErrorResponse(corsHeaders, 400, 'Invalid JSON payload.', 'INVALID_JSON', requestId);
        }
        body = parsed as Record<string, unknown>;
      } catch {
        return safeErrorResponse(corsHeaders, 400, 'Invalid JSON payload.', 'INVALID_JSON', requestId);
      }
    }

    const otpHmacSecret =
      rawOtpPepper || (await hmacSha256Hex(serviceRoleKey, 'lakshy-admin-otp-pepper-v2'));

    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return safeErrorResponse(corsHeaders, 401, 'Missing Authorization token.', 'UNAUTHORIZED', requestId);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
    if (userErr || !userData?.user?.email) {
      return safeErrorResponse(corsHeaders, 401, 'Invalid or expired authentication session.', 'UNAUTHORIZED', requestId);
    }

    const user = userData.user;
    const claims = decodeJwtClaims(jwt);
    const sessionId = claims.session_id;
    const aal = claims.aal || 'aal1';

    if (!sessionId) {
      return safeErrorResponse(corsHeaders, 401, 'Missing session identifier in auth token.', 'MISSING_SESSION', requestId);
    }

    // Look up staff_accounts (with owner allowlist bootstrap fallback)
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
      return safeErrorResponse(corsHeaders, 403, 'Account is disabled or not authorized for studio access.', 'FORBIDDEN', requestId);
    }

    if (!staffRow.user_id) {
      await admin
        .from('staff_accounts')
        .update({ user_id: user.id, activated_at: new Date().toISOString() })
        .eq('id', staffRow.id);
      staffRow.user_id = user.id;
    }

    const ownerOtpTargetEmail =
      Deno.env.get('OWNER_ALERT_EMAIL') ||
      Deno.env.get('ADMIN_OTP_EMAIL') ||
      staffRow.email;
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
    // Active, non-revoked, non-idle session row is required even when AAL == aal2
    const verified = Boolean(
      sess &&
        !sess.revoked_at &&
        new Date(sess.expires_at).getTime() > nowMs &&
        new Date(sess.last_activity_at).getTime() >= idleCutoff &&
        (aal === 'aal2' || sess.method === 'email_otp' || sess.method === 'totp')
    );

    const action = String(body.action || 'status');

    if (action === 'status') {
      return jsonResponse(
        {
          ok: true,
          isAdmin: true,
          verified,
          aal,
          maskedTarget: maskEmail(otpTargetEmail),
          expiresAt: sess?.expires_at || null,
          staffProfile,
        },
        200,
        corsHeaders
      );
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
        .gte('last_activity_at', cutoffIso)
        .select('session_id, expires_at')
        .maybeSingle();

      return jsonResponse(
        {
          ok: true,
          active: Boolean(updated),
          expiresAt: updated?.expires_at || null,
          staffProfile,
        },
        200,
        corsHeaders
      );
    }

    if (action === 'revoke') {
      const scope = body.scope === 'global' ? 'global' : 'current';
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
      return jsonResponse({ ok: true, scope }, 200, corsHeaders);
    }

    if (action === 'list_active_sessions') {
      if (!verified) {
        return safeErrorResponse(corsHeaders, 403, '2FA verification required.', 'TWO_FA_REQUIRED', requestId);
      }
      let q = admin
        .from('admin_2fa_sessions')
        .select('session_id, user_id, method, verified_at, last_activity_at, expires_at, revoked_at')
        .is('revoked_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('last_activity_at', { ascending: false })
        .limit(30);

      if (staffRow.role !== 'owner' || body.scope !== 'all') {
        q = q.eq('user_id', user.id);
      }

      const { data: sessionsList, error: sessErr } = await q;
      if (sessErr) {
        logStructuredError('admin-otp', requestId, 'LIST_SESSIONS_FAILED', sessErr);
        return safeErrorResponse(corsHeaders, 500, 'Unable to load active sessions.', 'LIST_SESSIONS_FAILED', requestId);
      }
      return jsonResponse(
        {
          ok: true,
          currentSessionId: sessionId,
          sessions: sessionsList || [],
        },
        200,
        corsHeaders
      );
    }

    if (action === 'revoke_session_id') {
      if (!verified) {
        return safeErrorResponse(corsHeaders, 403, '2FA verification required.', 'TWO_FA_REQUIRED', requestId);
      }
      const targetSid = String(body.targetSessionId || '').trim();
      if (!targetSid) {
        return safeErrorResponse(corsHeaders, 400, 'Missing targetSessionId.', 'MISSING_PARAM', requestId);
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
      return jsonResponse({ ok: true, revokedSessionId: targetSid }, 200, corsHeaders);
    }

    // Owner-only Staff Lifecycle Actions
    if (
      action === 'list_staff' ||
      action === 'invite_staff' ||
      action === 'update_staff' ||
      action === 'revoke_staff'
    ) {
      if (!verified || staffRow.role !== 'owner') {
        return safeErrorResponse(corsHeaders, 403, 'Forbidden: verified owner privileges required.', 'FORBIDDEN', requestId);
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
        return jsonResponse({ ok: true, staff: staff || [], artists: artists || [] }, 200, corsHeaders);
      }

      if (action === 'invite_staff') {
        const inviteEmail = String(body.email || '').trim().toLowerCase();
        const displayName = (String(body.displayName || '').trim() || inviteEmail.split('@')[0]).slice(0, 120);
        const role = String(body.role || '').trim();
        const artistId = body.artistId ? String(body.artistId).trim() : null;

        if (!isValidEmail(inviteEmail)) {
          return safeErrorResponse(corsHeaders, 400, 'Please provide a valid staff email address.', 'INVALID_EMAIL', requestId);
        }
        if (!['owner', 'draping_artist', 'studio_artisan'].includes(role)) {
          return safeErrorResponse(corsHeaders, 400, 'Invalid role selected.', 'INVALID_ROLE', requestId);
        }

        // Paginate Auth users up to 10 pages of 1000 so existing users are never missed
        let existingAuthUserId: string | null = null;
        for (let page = 1; page <= 10; page += 1) {
          const { data: listUsersData, error: listErr } = await admin.auth.admin.listUsers({
            page,
            perPage: 1000,
          });
          if (listErr) break;
          const usersPage = listUsersData?.users || [];
          const match = usersPage.find((u) => String(u.email || '').toLowerCase() === inviteEmail);
          if (match) {
            existingAuthUserId = match.id;
            break;
          }
          if (usersPage.length < 1000) break;
        }

        let invitedUserId: string | null = null;
        let inviteNote = 'Staff record ready';
        if (existingAuthUserId) {
          invitedUserId = existingAuthUserId;
          inviteNote = 'Linked existing Supabase Auth user';
        } else {
          const { data: invData, error: invErr } = await admin.auth.admin.inviteUserByEmail(inviteEmail, {
            redirectTo: 'https://lakshysareedraping.vercel.app/admin/login',
            data: { display_name: displayName, studio_role: role },
          });
          if (invErr) {
            logStructuredError('admin-otp', requestId, 'INVITE_EMAIL_FAILED', invErr);
            return safeErrorResponse(corsHeaders, 400, 'Could not send invitation email to that address.', 'INVITE_FAILED', requestId);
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
          logStructuredError('admin-otp', requestId, 'STAFF_UPSERT_FAILED', staffErr);
          return safeErrorResponse(corsHeaders, 500, 'Unable to save staff record.', 'STAFF_SAVE_FAILED', requestId);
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

        return jsonResponse({ ok: true, staff: upsertedStaff, message: inviteNote }, 200, corsHeaders);
      }

      if (action === 'update_staff') {
        const staffId = String(body.staffId || '').trim();
        const role = String(body.role || '').trim();
        const artistId = body.artistId ? String(body.artistId).trim() : null;
        const displayName = String(body.displayName || '').trim().slice(0, 120);

        const { data: target } = await admin
          .from('staff_accounts')
          .select('*')
          .eq('id', staffId)
          .maybeSingle();

        if (!target) {
          return safeErrorResponse(corsHeaders, 404, 'Staff record not found.', 'NOT_FOUND', requestId);
        }
        if (target.id === staffRow.id && role && role !== 'owner') {
          return safeErrorResponse(corsHeaders, 400, 'You cannot downgrade your own owner role.', 'SELF_DOWNGRADE_FORBIDDEN', requestId);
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
          logStructuredError('admin-otp', requestId, 'STAFF_UPDATE_FAILED', updErr);
          return safeErrorResponse(corsHeaders, 500, 'Unable to update staff record.', 'STAFF_UPDATE_FAILED', requestId);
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

        return jsonResponse({ ok: true, staff: updatedStaff }, 200, corsHeaders);
      }

      if (action === 'revoke_staff') {
        const staffId = String(body.staffId || '').trim();
        const reactivate = body.reactivate === true;
        const { data: target } = await admin
          .from('staff_accounts')
          .select('*')
          .eq('id', staffId)
          .maybeSingle();

        if (!target) {
          return safeErrorResponse(corsHeaders, 404, 'Staff record not found.', 'NOT_FOUND', requestId);
        }
        if (target.id === staffRow.id && !reactivate) {
          return safeErrorResponse(corsHeaders, 400, 'You cannot revoke your own active owner account.', 'SELF_REVOKE_FORBIDDEN', requestId);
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
          logStructuredError('admin-otp', requestId, 'STAFF_REVOKE_FAILED', updErr);
          return safeErrorResponse(corsHeaders, 500, 'Unable to update staff access status.', 'STAFF_REVOKE_FAILED', requestId);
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

        return jsonResponse({ ok: true, staff: updatedStaff }, 200, corsHeaders);
      }
    }

    if (action === 'totp_verified') {
      if (aal !== 'aal2') {
        return safeErrorResponse(corsHeaders, 403, 'AAL2 session required for TOTP verification.', 'AAL2_REQUIRED', requestId);
      }
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
      await admin.from('admin_2fa_sessions').upsert(
        [
          {
            session_id: sessionId,
            user_id: user.id,
            method: 'totp',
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
          summary: `${staffRow.role} verified Step 2 via Authenticator App (TOTP)`,
        },
      ]);
      return jsonResponse({ ok: true, verified: true, expiresAt, staffProfile }, 200, corsHeaders);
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
        const retrySec = Math.max(1, Math.ceil((new Date(lockedRow.locked_until).getTime() - now) / 1000));
        return safeErrorResponse(
          corsHeaders,
          429,
          `Too many failed attempts. Verification locked for ${Math.ceil(retrySec / 60)} min.`,
          'OTP_LOCKED',
          requestId,
          { retryAfterSeconds: retrySec }
        );
      }

      const lastSameSession = (recentOtps || []).find((r) => r.session_id === sessionId);
      if (lastSameSession) {
        const elapsed = Math.floor((now - new Date(lastSameSession.created_at).getTime()) / 1000);
        if (elapsed < 60 && body.force !== true) {
          return jsonResponse(
            {
              ok: true,
              alreadySent: true,
              cooldownSeconds: 60 - elapsed,
              maskedTarget: maskEmail(otpTargetEmail),
            },
            200,
            corsHeaders
          );
        }
        if (elapsed < 60 && body.force === true) {
          return safeErrorResponse(
            corsHeaders,
            429,
            `Please wait ${60 - elapsed}s before requesting another code.`,
            'OTP_COOLDOWN',
            requestId,
            { retryAfterSeconds: 60 - elapsed }
          );
        }
      }

      const fifteenMinAgo = now - 15 * 60 * 1000;
      const sendsInWindow = (recentOtps || []).filter(
        (r) => new Date(r.created_at).getTime() > fifteenMinAgo
      ).length;
      if (sendsInWindow >= 5) {
        return safeErrorResponse(
          corsHeaders,
          429,
          'OTP send rate limit reached. Please wait 15 minutes.',
          'OTP_RATE_LIMITED',
          requestId,
          { retryAfterSeconds: 900 }
        );
      }

      const rand = crypto.getRandomValues(new Uint32Array(1))[0];
      const otpCode = String(100000 + (rand % 900000));
      const codeHash = await hmacSha256Hex(otpHmacSecret, `${otpCode}:${sessionId}:${user.id}`);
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
        logStructuredError('admin-otp', requestId, 'OTP_CREATE_FAILED', insertErr);
        return safeErrorResponse(corsHeaders, 500, 'Failed to create OTP challenge.', 'OTP_CREATE_FAILED', requestId);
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
        try {
          const resendResp = await fetchWithTimeout(
            'https://api.resend.com/emails',
            {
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
            },
            8000
          );
          emailOk = resendResp.ok;
          if (resendResp.ok) {
            const rJson = await resendResp.json().catch(() => ({}));
            providerId = String(rJson?.id || '');
          } else {
            emailError = `Provider HTTP ${resendResp.status}`;
          }
        } catch (err) {
          emailError = 'Provider timeout';
          logStructuredError('admin-otp', requestId, 'OTP_EMAIL_TIMEOUT', err);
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
          error_message: emailError.slice(0, 200),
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
            : 'Failed to deliver login OTP email',
        },
      ]);

      if (!emailOk) {
        return safeErrorResponse(corsHeaders, 502, 'Verification email delivery failed. Please retry shortly.', 'EMAIL_DELIVERY_FAILED', requestId);
      }

      return jsonResponse(
        {
          ok: true,
          maskedTarget: maskEmail(otpTargetEmail),
          expiresInSeconds: 300,
          cooldownSeconds: 60,
        },
        200,
        corsHeaders
      );
    }

    if (action === 'verify') {
      const code = String(body.code || '').replace(/\D/g, '');
      if (code.length !== 6) {
        return safeErrorResponse(corsHeaders, 400, 'Please enter the 6-digit numeric verification code.', 'INVALID_OTP_FORMAT', requestId);
      }

      const expectedHash = await hmacSha256Hex(otpHmacSecret, `${code}:${sessionId}:${user.id}`);
      const { data: verifyRes, error: verifyErr } = await admin.rpc('verify_admin_otp_atomic', {
        p_user_id: user.id,
        p_session_id: sessionId,
        p_expected_hash: expectedHash,
      });

      if (verifyErr || !verifyRes || typeof verifyRes !== 'object') {
        logStructuredError('admin-otp', requestId, 'OTP_VERIFY_RPC_FAILED', verifyErr || 'Empty RPC response');
        return safeErrorResponse(corsHeaders, 500, 'Unable to verify code right now. Please retry.', 'OTP_VERIFY_FAILED', requestId);
      }

      const outcome = verifyRes as Record<string, unknown>;
      if (!outcome.ok) {
        const statusCode =
          outcome.status === 'locked' ? 429 : outcome.status === 'not_found' ? 400 : 401;

        if (outcome.status === 'mismatch' || outcome.status === 'locked') {
          await admin.from('admin_audit_logs').insert([
            {
              actor_id: user.id,
              actor_email: user.email,
              actor_role: staffRow.role,
              action: 'AUTH_OTP_FAILED',
              target_type: 'auth_session',
              target_id: sessionId,
              summary:
                outcome.status === 'locked'
                  ? 'Invalid OTP attempt limit reached — Session locked 15m'
                  : `Invalid OTP attempt (${outcome.attempts_remaining} remaining)`,
            },
          ]);
        }

        const extra: Record<string, unknown> = {};
        if (outcome.attempts_remaining !== undefined) {
          extra.attemptsRemaining = Number(outcome.attempts_remaining);
        }
        if (outcome.retry_after_seconds !== undefined) {
          extra.retryAfterSeconds = Number(outcome.retry_after_seconds);
        }

        return safeErrorResponse(
          corsHeaders,
          statusCode,
          String(outcome.error || 'Verification failed.'),
          String(outcome.status || 'OTP_INVALID').toUpperCase(),
          requestId,
          extra
        );
      }

      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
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

      return jsonResponse({ ok: true, verified: true, expiresAt, staffProfile }, 200, corsHeaders);
    }

    return safeErrorResponse(corsHeaders, 400, 'Unsupported action.', 'UNSUPPORTED_ACTION', requestId);
  } catch (err) {
    logStructuredError('admin-otp', requestId, 'UNHANDLED', err);
    return safeErrorResponse(corsHeaders, 500, 'An unexpected authentication error occurred.', 'INTERNAL_ERROR', requestId);
  }
});
