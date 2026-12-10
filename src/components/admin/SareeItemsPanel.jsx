import React, { useState, useEffect, useCallback } from 'react';
import ModalDialog from '../common/ModalDialog';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useToast } from '../../context/ToastContext';

const WORK_STATES = [
  'Expected',
  'Received',
  'Assigned',
  'In Progress',
  'Quality Check',
  'Ready for Pickup',
  'Handed Over',
];

const STATE_BADGE = {
  Expected: 'bg-surface-container text-on-surface-muted border border-outline',
  Received: 'bg-info-container text-on-info-container',
  Assigned: 'bg-gold-container text-on-gold-container border border-antique-gold/40',
  'In Progress': 'bg-primary-container text-on-primary-container',
  'Quality Check': 'bg-warning-container text-on-warning-container',
  'Ready for Pickup': 'bg-success-container text-on-success-container',
  'Handed Over': 'bg-plum-deep text-gold-container',
};

export default function SareeItemsPanel({ bookingRef, defaultExpress = false }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [artisans, setArtisans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [intakeOpen, setIntakeOpen] = useState(false);
  const [batchQty, setBatchQty] = useState(1);
  const [sareeType, setSareeType] = useState('Kanjeevaram Silk');
  const [colour, setColour] = useState('');
  const [pleatWidth, setPleatWidth] = useState('Medium (5 in)');
  const [palluStyle, setPalluStyle] = useState('Standard Box Fold');
  const [boxFolding, setBoxFolding] = useState(true);
  const [intakeCond, setIntakeCond] = useState('Good condition · Zari intact');
  const [custInstr, setCustInstr] = useState('');
  const [isExpress, setIsExpress] = useState(defaultExpress);
  const [assignArtisanId, setAssignArtisanId] = useState('');
  const [creating, setCreating] = useState(false);

  const [reworkItem, setReworkItem] = useState(null);
  const [reworkReason, setReworkReason] = useState('');
  const [handoverItem, setHandoverItem] = useState(null);
  const [handoverRecipient, setHandoverRecipient] = useState('');

  const loadData = useCallback(async () => {
    if (!isSupabaseConfigured || !bookingRef) {
      setLoading(false);
      return;
    }
    const supabase = await getSupabase();
    if (!supabase) return;
    setLoading(true);
    const [itemsRes, staffRes] = await Promise.all([
      supabase
        .from('booking_saree_items')
        .select('*')
        .eq('booking_ref', bookingRef)
        .order('item_serial', { ascending: true }),
      supabase
        .from('staff_accounts')
        .select('id, display_name, role, is_active')
        .in('role', ['studio_artisan', 'owner'])
        .eq('is_active', true)
        .is('revoked_at', null)
        .order('display_name', { ascending: true }),
    ]);
    if (!itemsRes.error && Array.isArray(itemsRes.data)) setItems(itemsRes.data);
    if (!staffRes.error && Array.isArray(staffRes.data)) setArtisans(staffRes.data);
    setLoading(false);
  }, [bookingRef]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleBatchCreate = async (e) => {
    e.preventDefault();
    const supabase = await getSupabase();
    if (!supabase || creating) return;
    const count = Math.max(1, Math.min(20, Number(batchQty) || 1));
    const payload = Array.from({ length: count }, (_, idx) => ({
      saree_type: sareeType.trim() || 'Silk Saree',
      colour_identifier: count > 1 && colour.trim() ? `${colour.trim()} #${idx + 1}` : colour.trim(),
      pleat_width: pleatWidth.trim(),
      pallu_style: palluStyle.trim(),
      box_folding: boxFolding,
      intake_condition: intakeCond.trim(),
      customer_instructions: custInstr.trim(),
      is_express: isExpress,
      assigned_artisan_id: assignArtisanId || null,
      work_state: assignArtisanId ? 'Assigned' : 'Received',
    }));

    setCreating(true);
    const { data, error } = await supabase.rpc('create_saree_items_batch', {
      p_booking_ref: bookingRef,
      p_items: payload,
    });
    setCreating(false);
    if (error) {
      showToast(error.message || 'Could not register saree items', 'error');
      return;
    }
    showToast(`Registered ${Array.isArray(data) ? data.length : count} saree serial(s)!`, 'success');
    setIntakeOpen(false);
    setColour('');
    setCustInstr('');
    await loadData();
  };

  const handleTransition = async (item, nextState, opts = {}) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    setBusyId(item.id);
    const { error } = await supabase.rpc('update_saree_item_stage', {
      p_item_id: item.id,
      p_next_state: nextState,
      p_work_notes: opts.workNotes ?? null,
      p_rework_reason: opts.reworkReason ?? null,
      p_assigned_artisan_id: opts.artisanId ?? null,
      p_handover_recipient: opts.handoverRecipient ?? null,
    });
    setBusyId(null);
    if (error) {
      showToast(error.message || 'Could not update saree item', 'error');
      return;
    }
    showToast(`${item.item_serial} → ${nextState}`, 'success');
    await loadData();
  };

  const handleConfirmRework = async (e) => {
    e.preventDefault();
    if (!reworkItem || !reworkReason.trim()) {
      showToast('Rework reason is mandatory.', 'error');
      return;
    }
    await handleTransition(reworkItem, 'In Progress', { reworkReason: reworkReason.trim() });
    setReworkItem(null);
    setReworkReason('');
  };

  const handleConfirmHandover = async (e) => {
    e.preventDefault();
    if (!handoverItem) return;
    await handleTransition(handoverItem, 'Handed Over', {
      handoverRecipient: handoverRecipient.trim() || 'Customer',
    });
    setHandoverItem(null);
    setHandoverRecipient('');
  };

  return (
    <section aria-label="Per-Saree Pre-Pleating Tracker" className="bg-surface border border-antique-gold/50 rounded-lg p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">
            Individual Saree Item Tracking ({items.length})
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted">
            Backend-generated serials ({bookingRef}-S01+), artisan assignments, and Quality Check pass/rework loop.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIntakeOpen(true)}
          className="min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary inline-flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add_box</span>
          <span>Register Sarees at Intake</span>
        </button>
      </div>

      {loading ? (
        <p className="font-body text-body-sm text-on-surface-muted">Loading saree items...</p>
      ) : items.length === 0 ? (
        <div className="rounded border border-dashed border-outline-strong bg-surface-container-low p-6 text-center">
          <p className="font-body text-body-sm text-on-surface-muted">
            No individual saree serials registered yet. Click &quot;Register Sarees at Intake&quot; to generate {bookingRef}-S01+.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <article key={item.id} className="rounded-lg border border-outline bg-surface-container-low p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-title-md text-primary font-semibold tabular-nums">
                      {item.item_serial}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full font-label text-[11px] ${STATE_BADGE[item.work_state] || ''}`}>
                      {item.work_state}
                    </span>
                    {item.is_express && (
                      <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-[10px] uppercase">
                        12h Express
                      </span>
                    )}
                    {item.qc_status === 'Rework Required' && (
                      <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-[10px]">
                        Rework #{item.rework_count}
                      </span>
                    )}
                    {item.qc_status === 'Passed' && (
                      <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[10px]">
                        QC Passed
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-on-surface">
                    <strong>{item.saree_type}</strong>
                    {item.colour_identifier ? ` · ${item.colour_identifier}` : ''} · {item.pallu_style}
                    {item.box_folding ? ' · Box Fold' : ''}
                    {item.pleat_width ? ` · Pleats: ${item.pleat_width}` : ''}
                  </p>
                  {item.intake_condition && (
                    <p className="font-body text-[12px] text-on-surface-muted">Intake: {item.intake_condition}</p>
                  )}
                  {item.customer_instructions && (
                    <p className="font-body text-[12px] text-on-surface-muted">Instructions: {item.customer_instructions}</p>
                  )}
                  {item.work_notes && (
                    <p className="font-body text-[12px] text-primary">Artisan Notes: {item.work_notes}</p>
                  )}
                  {item.rework_reason && (
                    <p className="font-body text-[12px] text-error">Rework Reason: {item.rework_reason}</p>
                  )}
                  {item.handover_recipient && (
                    <p className="font-body text-[12px] text-success">Handed over to: {item.handover_recipient}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label={`Assign artisan for ${item.item_serial}`}
                    value={item.assigned_artisan_id || ''}
                    disabled={busyId === item.id}
                    onChange={(e) => {
                      const nextAid = e.target.value;
                      if (!nextAid) return;
                      handleTransition(
                        item,
                        item.work_state === 'Expected' || item.work_state === 'Received' ? 'Assigned' : item.work_state,
                        { artisanId: nextAid }
                      );
                    }}
                    className="min-h-[44px] px-2.5 rounded border border-outline-strong bg-surface font-label text-[12px]"
                  >
                    <option value="">Assign Artisan...</option>
                    {artisans.map((a) => (
                      <option key={a.id} value={a.id}>{a.display_name}</option>
                    ))}
                  </select>

                  <select
                    aria-label={`Stage for ${item.item_serial}`}
                    value={item.work_state}
                    disabled={busyId === item.id}
                    onChange={(e) => {
                      const next = e.target.value;
                      if (item.work_state === 'Quality Check' && next === 'In Progress') {
                        setReworkItem(item);
                        setReworkReason('');
                        return;
                      }
                      if (next === 'Handed Over') {
                        setHandoverItem(item);
                        setHandoverRecipient('');
                        return;
                      }
                      handleTransition(item, next);
                    }}
                    className="min-h-[44px] px-2.5 rounded border border-outline-strong bg-surface font-label text-[12px]"
                  >
                    {WORK_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>

                  {item.work_state === 'Quality Check' && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleTransition(item, 'Ready for Pickup')}
                        className="min-h-[44px] px-3.5 rounded bg-success text-on-success font-label text-[12px]"
                      >
                        Approve QC
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => {
                          setReworkItem(item);
                          setReworkReason('');
                        }}
                        className="min-h-[44px] px-3.5 rounded border border-error text-error font-label text-[12px]"
                      >
                        Return Rework
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Batch Intake Modal */}
      <ModalDialog open={intakeOpen} onClose={() => setIntakeOpen(false)} titleId="saree-intake-title" maxWidthClass="max-w-lg">
        <h2 id="saree-intake-title" className="font-headline text-headline-md text-on-surface">
          Register Sarees at Intake ({bookingRef})
        </h2>
        <form onSubmit={handleBatchCreate} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Number of Sarees</span>
              <input type="number" min={1} max={20} value={batchQty} onChange={(e) => setBatchQty(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Saree Type / Fabric</span>
              <input type="text" value={sareeType} onChange={(e) => setSareeType(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Colour / Border Identifier</span>
              <input type="text" value={colour} onChange={(e) => setColour(e.target.value)} placeholder="e.g., Crimson & Gold Zari" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Pleat Width</span>
              <input type="text" value={pleatWidth} onChange={(e) => setPleatWidth(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Pallu Folding Style</span>
              <input type="text" value={palluStyle} onChange={(e) => setPalluStyle(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Assign Artisan (Optional)</span>
              <select value={assignArtisanId} onChange={(e) => setAssignArtisanId(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface">
                <option value="">Leave Received (Unassigned)</option>
                {artisans.map((a) => (
                  <option key={a.id} value={a.id}>{a.display_name}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Visible Intake Condition</span>
            <input type="text" value={intakeCond} onChange={(e) => setIntakeCond(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Permitted Customer Instructions</span>
            <input type="text" value={custInstr} onChange={(e) => setCustInstr(e.target.value)} placeholder="e.g., Narrow shoulder pleats, box fold for flight" className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={boxFolding} onChange={(e) => setBoxFolding(e.target.checked)} className="w-4 h-4 rounded text-primary" />
              <span className="font-label text-label-sm">Travel Box Folding</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isExpress} onChange={(e) => setIsExpress(e.target.checked)} className="w-4 h-4 rounded text-error" />
              <span className="font-label text-label-sm text-error">12h Express Priority</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-outline">
            <button type="button" onClick={() => setIntakeOpen(false)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
            <button type="submit" disabled={creating} className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md">
              {creating ? 'Generating Serials...' : 'Register Sarees'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Rework Reason Modal */}
      <ModalDialog open={Boolean(reworkItem)} onClose={() => setReworkItem(null)} titleId="saree-rework-title" maxWidthClass="max-w-md">
        <h2 id="saree-rework-title" className="font-headline text-headline-md text-on-surface">
          Return for Rework ({reworkItem?.item_serial})
        </h2>
        <form onSubmit={handleConfirmRework} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Mandatory Rework Reason *</span>
            <textarea
              rows={3}
              required
              value={reworkReason}
              onChange={(e) => setReworkReason(e.target.value)}
              placeholder="e.g., Shoulder pleats uneven by 0.5 inch; re-steam pallu border."
              className="p-3 rounded border border-outline-strong bg-surface"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReworkItem(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
            <button type="submit" className="min-h-[44px] px-5 rounded bg-error text-on-error font-label text-label-md">Return to Artisan</button>
          </div>
        </form>
      </ModalDialog>

      {/* Handover Modal */}
      <ModalDialog open={Boolean(handoverItem)} onClose={() => setHandoverItem(null)} titleId="saree-handover-title" maxWidthClass="max-w-md">
        <h2 id="saree-handover-title" className="font-headline text-headline-md text-on-surface">
          Record Handover ({handoverItem?.item_serial})
        </h2>
        <form onSubmit={handleConfirmHandover} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Collected By / Courier Details *</span>
            <input
              type="text"
              required
              value={handoverRecipient}
              onChange={(e) => setHandoverRecipient(e.target.value)}
              placeholder="e.g., Customer self-pickup / Porter ID #4412"
              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHandoverItem(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
            <button type="submit" className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md">Confirm Handover</button>
          </div>
        </form>
      </ModalDialog>
    </section>
  );
}
