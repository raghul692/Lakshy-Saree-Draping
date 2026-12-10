import React, { useState, useEffect, useCallback, useMemo } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useToast } from '../../context/ToastContext';
import { useAdminAuth } from '../../context/AdminAuthContext';

const FILTER_TABS = ['All Active', 'Express Priority', 'In Progress', 'Rework', 'Awaiting QC'];

export default function ArtisanQueue() {
  const { showToast } = useToast();
  const { isOwner } = useAdminAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All Active');
  const [notesDraft, setNotesDraft] = useState({});
  const [busyId, setBusyId] = useState(null);

  const loadQueue = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const supabase = await getSupabase();
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase.rpc('get_artisan_work_queue');
    if (error) {
      showToast(error.message || 'Could not load saree work queue', 'error');
    } else if (Array.isArray(data)) {
      setItems(data);
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (tab === 'Express Priority') return item.is_express && item.work_state !== 'Handed Over';
      if (tab === 'In Progress') return item.work_state === 'In Progress';
      if (tab === 'Rework') return item.qc_status === 'Rework Required';
      if (tab === 'Awaiting QC') return item.work_state === 'Quality Check';
      return item.work_state !== 'Handed Over';
    });
  }, [items, tab]);

  const handleStage = async (item, nextState) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    setBusyId(item.id);
    const workNotes = notesDraft[item.id] !== undefined ? notesDraft[item.id] : item.work_notes;
    const { error } = await supabase.rpc('update_saree_item_stage', {
      p_item_id: item.id,
      p_next_state: nextState,
      p_work_notes: workNotes || '',
      p_rework_reason: null,
      p_assigned_artisan_id: null,
      p_handover_recipient: null,
    });
    setBusyId(null);
    if (error) {
      showToast(error.message || 'Stage update rejected', 'error');
      return;
    }
    showToast(`${item.item_serial} updated to ${nextState}.`, 'success');
    await loadQueue();
  };

  const handleSaveNotes = async (item) => {
    if (item.work_state === 'Quality Check') return;
    const supabase = await getSupabase();
    if (!supabase) return;
    setBusyId(item.id);
    const workNotes = notesDraft[item.id] !== undefined ? notesDraft[item.id] : (item.work_notes || '');
    const targetState = item.work_state === 'Assigned' && !isOwner ? 'In Progress' : item.work_state;
    const { error } = await supabase.rpc('update_saree_item_stage', {
      p_item_id: item.id,
      p_next_state: targetState,
      p_work_notes: workNotes,
      p_rework_reason: null,
      p_assigned_artisan_id: null,
      p_handover_recipient: null,
    });
    setBusyId(null);
    if (error) {
      showToast(error.message || 'Could not save workshop notes', 'error');
      return;
    }
    showToast(`Workshop notes saved for ${item.item_serial}.`, 'success');
    await loadQueue();
  };

  return (
    <AdminLayout title="Artisan Saree Queue">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Studio Pre-Pleating Saree Queue
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Assigned saree serials, fabric &amp; pleat specifications, and Quality Check submission. (Customer PII and pricing hidden by RBAC.)
            </p>
          </div>
          <button
            type="button"
            onClick={loadQueue}
            className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface font-label text-label-sm text-primary hover:bg-surface-container"
          >
            Refresh Queue
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
              className={`min-h-[44px] px-3.5 rounded-full font-label text-label-sm ${
                tab === t ? 'bg-primary text-on-primary' : 'bg-surface border border-outline text-on-surface-muted'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-surface border border-outline rounded-lg p-8 text-center text-on-surface-muted">
            Loading assigned saree items...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-surface border border-outline rounded-lg p-10 text-center text-on-surface-muted">
            No saree items currently in &quot;{tab}&quot;.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((item) => (
              <article key={item.id} className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-outline pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-title-md text-primary font-semibold tabular-nums">
                        {item.item_serial}
                      </span>
                      {item.is_express && (
                        <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-[10px] uppercase">
                          Express Priority
                        </span>
                      )}
                      {item.qc_status === 'Rework Required' && (
                        <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-[10px]">
                          Rework Required
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[12px] text-on-surface-muted tabular-nums mt-0.5">
                      Ready By: {item.ready_date || 'TBD'} · {item.handover_method || 'Studio Pickup'}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-gold-container text-on-gold-container font-label text-label-sm">
                    {item.work_state}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-body-sm">
                  <div>
                    <span className="font-label text-[11px] uppercase text-on-surface-muted block">Fabric &amp; Colour</span>
                    <p className="text-on-surface font-medium">{item.saree_type}{item.colour_identifier ? ` · ${item.colour_identifier}` : ''}</p>
                  </div>
                  <div>
                    <span className="font-label text-[11px] uppercase text-on-surface-muted block">Pleat &amp; Fold Spec</span>
                    <p className="text-on-surface">
                      {item.pleat_width || 'Standard'} · {item.pallu_style} {item.box_folding ? '(Box Fold)' : ''}
                    </p>
                  </div>
                </div>

                {item.intake_condition && (
                  <div className="rounded bg-warning-container border border-warning/50 px-3 py-2 flex items-start gap-2 text-body-sm text-on-warning-container">
                    <span className="material-symbols-outlined text-[18px] text-warning shrink-0 mt-0.5" aria-hidden="true">
                      search
                    </span>
                    <span>
                      <strong className="font-label uppercase text-[11px] tracking-wider mr-1.5">Intake Inspection:</strong>
                      {item.intake_condition}
                    </span>
                  </div>
                )}

                {item.customer_instructions && (
                  <div className="rounded bg-silk-warm/60 border border-antique-gold/40 p-3 text-body-sm">
                    <span className="font-label text-[11px] uppercase text-antique-gold-text block">Approved Instructions</span>
                    <p className="text-on-surface">{item.customer_instructions}</p>
                  </div>
                )}

                {item.rework_reason && (
                  <div role="alert" className="rounded bg-error-container border border-error/40 p-3 text-body-sm text-on-error-container">
                    <strong>QC Rework Note:</strong> {item.rework_reason}
                  </div>
                )}

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-muted">Workshop Notes</span>
                  <input
                    type="text"
                    disabled={item.work_state === 'Quality Check' || busyId === item.id}
                    value={notesDraft[item.id] !== undefined ? notesDraft[item.id] : (item.work_notes || '')}
                    onChange={(e) => setNotesDraft((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    placeholder="e.g., Steam-pressed pallu, safety pins bagged"
                    className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-body-sm disabled:opacity-60 disabled:bg-surface-container-low"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline">
                  <button
                    type="button"
                    disabled={busyId === item.id || item.work_state === 'Quality Check'}
                    onClick={() => handleSaveNotes(item)}
                    className="min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-surface-container disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Save Notes
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.work_state === 'Assigned' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleStage(item, 'In Progress')}
                        className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-60"
                      >
                        Start Work
                      </button>
                    )}
                    {item.work_state === 'In Progress' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleStage(item, 'Quality Check')}
                        className="min-h-[44px] px-4 rounded bg-success text-on-success font-label text-label-md hover:opacity-90 disabled:opacity-60"
                      >
                        Submit for Quality Check
                      </button>
                    )}
                    {item.work_state === 'Quality Check' && (
                      <span className="font-label text-label-sm text-warning">
                        Submitted · Awaiting Owner Quality Check Approval
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
