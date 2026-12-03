import { getSupabase, isSupabaseConfigured } from './supabaseClient';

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
