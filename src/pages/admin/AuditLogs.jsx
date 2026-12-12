import React, { useState, useEffect, useMemo, useCallback } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import ModalDialog from '../../components/common/ModalDialog';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useToast } from '../../context/ToastContext';
import { buildCsvString, triggerFileDownload } from '../../lib/csvExport';
import { logAdminAction } from '../../lib/auditLogger';

export default function AuditLogs() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [inspectRow, setInspectRow] = useState(null);
  const [exporting, setExporting] = useState(false);

  const loadLogs = useCallback(async () => {
    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase) return;
    setLoading(true);
    const [logsRes, healthRes] = await Promise.all([
      supabase
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase.rpc('get_system_health'),
    ]);
    if (!logsRes.error && Array.isArray(logsRes.data)) setLogs(logsRes.data);
    if (!healthRes.error && healthRes.data) setHealth(healthRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const actionTypes = useMemo(() => {
    const set = new Set(logs.map((l) => l.action));
    return ['ALL', ...Array.from(set).sort()];
  }, [logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      const mAction = actionFilter === 'ALL' || l.action === actionFilter;
      const mQuery =
        !q ||
        l.summary.toLowerCase().includes(q) ||
        l.target_id.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q);
      return mAction && mQuery;
    });
  }, [logs, actionFilter, query]);

  const handleFullBackupJson = async () => {
    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase || exporting) return;
    setExporting(true);
    try {
      const [
        bRes,
        siRes,
        bsRes,
        bqRes,
        bpRes,
        taRes,
        fqRes,
        csatRes,
        rRes,
        gRes,
        oRes,
        sRes,
        bdRes,
      ] = await Promise.all([
        supabase.from('bookings').select('*').order('created_at', { ascending: false }),
        supabase.from('booking_saree_items').select('*').order('created_at', { ascending: false }),
        supabase.from('booking_sessions').select('*').order('session_date', { ascending: true }),
        supabase.from('booking_quotes').select('*').order('created_at', { ascending: false }),
        supabase.from('booking_payments').select('*').order('created_at', { ascending: false }),
        supabase.from('team_artists').select('*').order('name', { ascending: true }),
        supabase.from('faq_items').select('*').order('sort_order', { ascending: true }),
        supabase.from('booking_csat').select('*').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
        supabase.from('gallery_items').select('*').order('created_at', { ascending: false }),
        supabase.from('seasonal_offers').select('*').order('created_at', { ascending: false }),
        supabase.from('site_settings').select('*').eq('id', 1),
        supabase.from('blocked_dates').select('*').order('block_date', { ascending: true }),
      ]);

      const snapshot = {
        exportedAt: new Date().toISOString(),
        project: 'Lakshy Saree Draping',
        tables: {
          bookings: bRes.data || [],
          booking_saree_items: siRes.data || [],
          booking_sessions: bsRes.data || [],
          booking_quotes: bqRes.data || [],
          booking_payments: bpRes.data || [],
          team_artists: taRes.data || [],
          faq_items: fqRes.data || [],
          booking_csat: csatRes.data || [],
          reviews: rRes.data || [],
          gallery_items: gRes.data || [],
          seasonal_offers: oRes.data || [],
          site_settings: sRes.data || [],
          blocked_dates: bdRes.data || [],
        },
      };

      const today = new Date().toISOString().split('T')[0];
      triggerFileDownload(
        `lakshy-full-backup-${today}.json`,
        JSON.stringify(snapshot, null, 2),
        'application/json;charset=utf-8;'
      );
      await logAdminAction({
        action: 'BACKUP_EXPORTED',
        targetType: 'database',
        targetId: today,
        summary: `Downloaded full JSON snapshot (${snapshot.tables.bookings.length} bookings, ${snapshot.tables.reviews.length} reviews)`,
      });
      await loadLogs();
      showToast('Full database JSON backup downloaded.', 'success');
    } catch (err) {
      showToast(err.message || 'Backup export failed', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleExportAuditCsv = () => {
    const csv = buildCsvString(
      [
        { label: 'Timestamp', key: 'created_at' },
        { label: 'Actor Email', key: 'actor_email' },
        { label: 'Action', key: 'action' },
        { label: 'Target Type', key: 'target_type' },
        { label: 'Target ID', key: 'target_id' },
        { label: 'Summary', key: 'summary' },
      ],
      filtered
    );
    triggerFileDownload(`lakshy-audit-logs-${new Date().toISOString().split('T')[0]}.csv`, csv);
    showToast(`Exported ${filtered.length} audit events.`, 'success');
  };

  return (
    <AdminLayout title="Audit Logs & Backups">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Immutable Admin Audit Logs &amp; Backups
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Append-only ledger of authentication, booking edits, date blackouts, pricing updates, and deletions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportAuditCsv}
              disabled={filtered.length === 0}
              className="min-h-[42px] px-4 rounded border border-outline-strong bg-surface font-label text-label-md hover:bg-surface-container disabled:opacity-50"
            >
              Export Audit CSV
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleFullBackupJson}
              className="min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-60 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">cloud_download</span>
              <span>{exporting ? 'Packaging...' : 'Download Full DB Backup (JSON)'}</span>
            </button>
          </div>
        </div>

        {/* System Health Strip */}
        <section aria-label="System Health Status" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            ['Supabase DB', health?.database_ok ? 'Healthy' : 'Checking', health?.database_ok ? 'text-success' : 'text-on-surface-muted'],
            ['Active Staff', String(health?.active_staff_count ?? '—'), 'text-primary'],
            ['Outbox Failures', String(health?.failed_outbox_count ?? 0), (health?.failed_outbox_count || 0) > 0 ? 'text-error' : 'text-success'],
            ['Queued Emails', String(health?.queued_outbox_count ?? 0), (health?.queued_outbox_count || 0) > 0 ? 'text-warning' : 'text-on-surface'],
            ['Pending Reviews', String(health?.pending_reviews_count ?? 0), 'text-primary'],
            ['CSAT Responses', health ? `${health.csat_seamless_count}/${health.csat_total} Seamless` : '-', 'text-antique-gold-text'],
          ].map(([label, val, cls]) => (
            <div key={label} className="bg-surface border border-outline rounded-lg p-3.5 flex flex-col gap-0.5">
              <span className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted">{label}</span>
              <span className={`font-mono text-title-md font-semibold tabular-nums ${cls}`}>{val}</span>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="search"
            aria-label="Search audit events"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search summary, target ID, or action..."
            className="sm:col-span-2 min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong"
          />
          <select
            aria-label="Filter by audit action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-label text-label-md"
          >
            {actionTypes.map((a) => (
              <option key={a} value={a}>{a === 'ALL' ? 'All Actions' : a}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="bg-surface border border-outline rounded-lg p-8 text-center text-on-surface-muted">
            Loading audit trail...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-surface border border-outline rounded-lg p-8 text-center text-on-surface-muted">
            No matching audit events recorded yet.
          </div>
        ) : (
          <>
          <div className="hidden md:block bg-surface border border-outline rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container border-b border-outline">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Time</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Actor &amp; Role</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Action</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Target</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Summary</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Diff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface-muted tabular-nums whitespace-nowrap">
                      {new Date(row.created_at).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 font-body text-[12px] whitespace-nowrap">
                      <span className="block text-on-surface">{row.actor_email}</span>
                      <span className="font-label text-[10px] uppercase text-antique-gold-text">{row.actor_role || 'owner'}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-primary whitespace-nowrap">
                      {row.action}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface-muted tabular-nums">
                      {row.target_type}: {row.target_id}
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface">
                      {row.summary}
                    </td>
                    <td className="px-4 py-3">
                      {(row.before_data || row.after_data) ? (
                        <button
                          type="button"
                          onClick={() => setInspectRow(row)}
                          className="min-h-[44px] px-2 -mx-2 font-label text-label-sm text-primary hover:underline"
                        >
                          Inspect
                        </button>
                      ) : (
                        <span className="text-on-surface-muted text-[12px]">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="md:hidden flex flex-col gap-3">
            {filtered.map((row) => (
              <article key={row.id} className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-primary font-semibold">{row.action}</span>
                  <span className="font-mono text-[11px] text-on-surface-muted tabular-nums">
                    {new Date(row.created_at).toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface">{row.summary}</p>
                <p className="font-mono text-[11px] text-on-surface-muted">
                  {row.actor_email} ({row.actor_role || 'owner'}) · {row.target_type}: {row.target_id}
                </p>
                {(row.before_data || row.after_data) && (
                  <button
                    type="button"
                    onClick={() => setInspectRow(row)}
                    className="min-h-[44px] self-start px-3 rounded border border-outline font-label text-label-sm text-primary"
                  >
                    Inspect Diff
                  </button>
                )}
              </article>
            ))}
          </div>
          </>
        )}
      </div>

      <ModalDialog open={Boolean(inspectRow)} onClose={() => setInspectRow(null)} titleId="audit-diff-title" maxWidthClass="max-w-2xl">
        <div className="flex items-center justify-between border-b border-outline pb-2.5">
          <h2 id="audit-diff-title" className="font-headline text-headline-md text-on-surface">
            Audit Diff: {inspectRow?.action}
          </h2>
          <button type="button" onClick={() => setInspectRow(null)} aria-label="Close audit diff" className="w-11 h-11 rounded flex items-center justify-center hover:bg-surface-container">
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>
        <p className="font-body text-body-sm text-on-surface-muted">{inspectRow?.summary}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px] font-mono">
          <div className="bg-surface-container rounded p-3 overflow-x-auto">
            <strong className="block mb-1 font-label uppercase text-on-surface-muted">Before</strong>
            <pre>{JSON.stringify(inspectRow?.before_data || null, null, 2)}</pre>
          </div>
          <div className="bg-surface-container rounded p-3 overflow-x-auto">
            <strong className="block mb-1 font-label uppercase text-primary">After</strong>
            <pre>{JSON.stringify(inspectRow?.after_data || null, null, 2)}</pre>
          </div>
        </div>
      </ModalDialog>
    </AdminLayout>
  );
}
