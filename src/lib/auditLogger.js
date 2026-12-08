import { getSupabase, isSupabaseConfigured } from './supabaseClient';

function createCorrelationId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // ignore
  }
  return `corr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Append an immutable audit entry to public.admin_audit_logs.
 */
export async function logAdminAction({
  action,
  targetType,
  targetId = '',
  summary,
  beforeData = null,
  afterData = null,
  actorRole = 'owner',
  correlationId = '',
}) {
  if (!isSupabaseConfigured) return;
  try {
    const supabase = await getSupabase();
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    const user = data?.user;
    if (!user?.email) return;

    await supabase.from('admin_audit_logs').insert([
      {
        actor_id: user.id,
        actor_email: user.email,
        actor_role: String(actorRole || 'owner'),
        correlation_id: correlationId || createCorrelationId(),
        action: String(action || 'ADMIN_ACTION'),
        target_type: String(targetType || 'system'),
        target_id: String(targetId || ''),
        summary: String(summary || ''),
        before_data: beforeData,
        after_data: afterData,
      },
    ]);
  } catch {
    // Non-blocking audit failure should not lock admin UI
  }
}
