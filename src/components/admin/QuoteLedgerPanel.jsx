import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { logAdminAction } from '../../lib/auditLogger';
import { parseInrAmount } from '../../lib/validation';

function formatInrFromPaise(paise) {
  return `₹${Math.round(Number(paise || 0) / 100).toLocaleString('en-IN')}`;
}

export default function QuoteLedgerPanel({ booking, onFinancialSync }) {
  const { settings } = useSiteConfig();
  const { showToast } = useToast();
  const [tab, setTab] = useState('quotes');
  const [quotes, setQuotes] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Quote Builder State
  const [builderOpen, setBuilderOpen] = useState(false);
  const [lineItems, setLineItems] = useState([
    {
      description: booking?.service || 'Saree Service',
      qty: 1,
      unitInr: Number(
        booking?.serviceMode === 'draping' ? settings.bridal_draping_rate || 3500 : settings.pre_pleating_rate || 350
      ),
    },
  ]);
  const [discountInr, setDiscountInr] = useState(0);
  const [travelInr, setTravelInr] = useState(0);
  const [advanceReqInr, setAdvanceReqInr] = useState(1000);
  const [validUntil, setValidUntil] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [quoteStatus, setQuoteStatus] = useState('Sent');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);

  // Payment Entry State
  const [entryType, setEntryType] = useState('advance');
  const [amountInr, setAmountInr] = useState('');
  const [payMethod, setPayMethod] = useState('UPI');
  const [refId, setRefId] = useState('');
  const [verifState, setVerifState] = useState('verified');
  const [payNotes, setPayNotes] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);

  const loadLedger = useCallback(async () => {
    if (!isSupabaseConfigured || !booking?.id) {
      setLoading(false);
      return;
    }
    const supabase = await getSupabase();
    if (!supabase) return;
    setLoading(true);
    const [qRes, pRes] = await Promise.all([
      supabase
        .from('booking_quotes')
        .select('*')
        .eq('booking_id', booking.id)
        .order('version_no', { ascending: false }),
      supabase
        .from('booking_payments')
        .select('*')
        .eq('booking_id', booking.id)
        .order('created_at', { ascending: false }),
    ]);
    if (!qRes.error && Array.isArray(qRes.data)) setQuotes(qRes.data);
    if (!pRes.error && Array.isArray(pRes.data)) setPayments(pRes.data);
    setLoading(false);
  }, [booking?.id]);

  useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  const quotePreview = useMemo(() => {
    const subtotalInr = lineItems.reduce(
      (sum, li) => sum + Math.max(0, Number(li.qty) || 0) * Math.max(0, Number(li.unitInr) || 0),
      0
    );
    const disc = Math.max(0, Number(discountInr) || 0);
    const trav = Math.max(0, Number(travelInr) || 0);
    const totalInr = Math.max(0, subtotalInr - disc + trav);
    return { subtotalInr, disc, trav, totalInr };
  }, [lineItems, discountInr, travelInr]);

  const ledgerSummary = useMemo(() => {
    const activeQuote =
      quotes.find((q) => q.status === 'Accepted') ||
      quotes.find((q) => q.status === 'Sent') ||
      quotes[0] ||
      null;
    const payablePaise = activeQuote
      ? Number(activeQuote.total_payable_paise || 0)
      : parseInrAmount(booking?.quotedAmount) * 100;

    let paidPaise = 0;
    let refundPaise = 0;
    let adjustmentPaise = 0;
    let pendingPaise = 0;

    payments.forEach((p) => {
      const amt = Number(p.amount_paise || 0);
      if (p.verification_state === 'pending_verification') {
        pendingPaise += amt;
        return;
      }
      if (p.verification_state !== 'verified') return;
      if (p.entry_type === 'advance' || p.entry_type === 'payment') paidPaise += amt;
      else if (p.entry_type === 'refund') refundPaise += amt;
      else if (p.entry_type === 'adjustment') adjustmentPaise += amt;
    });

    // Exact formula: B = A - P + R - C
    const balancePaise = Math.max(0, payablePaise - paidPaise + refundPaise - adjustmentPaise);
    return { activeQuote, payablePaise, paidPaise, refundPaise, adjustmentPaise, pendingPaise, balancePaise };
  }, [quotes, payments, booking?.quotedAmount]);

  const handleSaveQuote = async (e) => {
    e.preventDefault();
    const supabase = await getSupabase();
    if (!supabase || savingQuote || !booking?.id) return;

    const cleanItems = lineItems
      .filter((li) => String(li.description || '').trim())
      .map((li) => ({
        description: String(li.description).trim(),
        qty: Math.max(1, Number(li.qty) || 1),
        unit_paise: Math.round(Math.max(0, Number(li.unitInr) || 0) * 100),
      }));

    if (cleanItems.length === 0) {
      showToast('Add at least one line item to the quote.', 'error');
      return;
    }

    setSavingQuote(true);
    const { data, error } = await supabase
      .from('booking_quotes')
      .insert([
        {
          booking_id: booking.id,
          booking_ref: booking.ref,
          quote_number: '',
          line_items: cleanItems,
          subtotal_paise: Math.round(quotePreview.subtotalInr * 100),
          discount_paise: Math.round(quotePreview.disc * 100),
          travel_fee_paise: Math.round(quotePreview.trav * 100),
          total_payable_paise: Math.round(quotePreview.totalInr * 100),
          advance_requested_paise: Math.round(Math.max(0, Number(advanceReqInr) || 0) * 100),
          valid_until: validUntil || null,
          status: quoteStatus,
          notes: quoteNotes.trim(),
          pricing_snapshot: {
            pre_pleating_rate: settings.pre_pleating_rate,
            bridal_draping_rate: settings.bridal_draping_rate,
            additional_drape_rate: settings.additional_drape_rate,
            heavy_zari_addon: settings.heavy_zari_addon,
            madisar_addon: settings.madisar_addon,
            express_pre_pleating_fee: settings.express_pre_pleating_fee,
            express_draping_fee: settings.express_draping_fee,
            captured_at: new Date().toISOString(),
          },
        },
      ])
      .select()
      .single();

    setSavingQuote(false);
    if (error) {
      showToast(error.message || 'Could not save quote version', 'error');
      return;
    }

    await logAdminAction({
      action: 'QUOTE_VERSION_CREATED',
      targetType: 'booking_quote',
      targetId: data?.quote_number || booking.ref,
      summary: `Created ${data?.quote_number} (v${data?.version_no}) for ${booking.ref} · ₹${quotePreview.totalInr.toLocaleString('en-IN')}`,
      afterData: { status: quoteStatus, total_inr: quotePreview.totalInr },
    });

    showToast(`Saved ${data?.quote_number} (v${data?.version_no})`, 'success');
    setBuilderOpen(false);
    await loadLedger();
    if (onFinancialSync) await onFinancialSync();
  };

  const handleUpdateQuoteStatus = async (q, nextStatus) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    const { error } = await supabase
      .from('booking_quotes')
      .update({ status: nextStatus })
      .eq('id', q.id);
    if (error) {
      showToast(error.message || 'Could not update quote status', 'error');
      return;
    }
    showToast(`${q.quote_number} marked ${nextStatus}`, 'success');
    await loadLedger();
    if (onFinancialSync) await onFinancialSync();
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const supabase = await getSupabase();
    if (!supabase || savingPayment || !booking?.id) return;

    const amtNum = Number(amountInr);
    if (!Number.isFinite(amtNum) || amtNum <= 0) {
      showToast('Enter a valid positive INR amount.', 'error');
      return;
    }

    setSavingPayment(true);
    const { data, error } = await supabase
      .from('booking_payments')
      .insert([
        {
          booking_id: booking.id,
          booking_ref: booking.ref,
          entry_type: entryType,
          amount_paise: Math.round(amtNum * 100),
          currency: 'INR',
          payment_method: payMethod,
          reference_id: refId.trim(),
          verification_state: verifState,
          notes: payNotes.trim(),
        },
      ])
      .select()
      .single();

    setSavingPayment(false);
    if (error) {
      showToast(
        error.message?.includes('idx_booking_payments_unique_ref')
          ? 'Duplicate transaction/UTR reference ID for this booking.'
          : error.message || 'Could not record payment entry',
        'error'
      );
      return;
    }

    await logAdminAction({
      action: 'PAYMENT_ENTRY_RECORDED',
      targetType: 'booking_payment',
      targetId: data?.receipt_number || booking.ref,
      summary: `Recorded ${entryType} of ₹${amtNum.toLocaleString('en-IN')} (${payMethod}) on ${booking.ref} [${verifState}]`,
      afterData: { entry_type: entryType, amount_inr: amtNum, method: payMethod, reference_id: refId.trim() },
    });

    showToast(
      data?.receipt_number
        ? `Receipt ${data.receipt_number} recorded (₹${amtNum.toLocaleString('en-IN')})`
        : `Entry saved as Pending Verification (₹${amtNum.toLocaleString('en-IN')})`,
      'success'
    );
    setAmountInr('');
    setRefId('');
    setPayNotes('');
    await loadLedger();
    if (onFinancialSync) await onFinancialSync();
  };

  const handleVerifyPending = async (p, nextState) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('booking_payments')
      .update({ verification_state: nextState })
      .eq('id', p.id)
      .select()
      .single();
    if (error) {
      showToast(error.message || 'Could not update verification state', 'error');
      return;
    }
    showToast(
      nextState === 'verified'
        ? `Verified! Receipt ${data?.receipt_number} issued.`
        : 'Pending payment marked rejected.',
      nextState === 'verified' ? 'success' : 'info'
    );
    await loadLedger();
    if (onFinancialSync) await onFinancialSync();
  };

  return (
    <section aria-label="Versioned Quotes & Immutable Payment Ledger" className="bg-surface border border-antique-gold/50 rounded-lg p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">
            Versioned Quotes &amp; Immutable Payment Ledger
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted">
            Integer-paise precision (B = A − P + R − C) · Append-only receipts &amp; refund tracking
          </p>
        </div>
        <div className="inline-flex rounded border border-outline-strong bg-surface-container-low p-0.5" role="tablist" aria-label="Ledger tabs">
          {[
            ['quotes', `Quotes (${quotes.length})`],
            ['payments', `Payments & Refunds (${payments.length})`],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-[44px] px-3.5 rounded font-label text-label-sm ${
                tab === id ? 'bg-primary text-on-primary' : 'text-on-surface-muted hover:text-primary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Balance Formula Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-surface-container-low border border-outline rounded-lg p-3.5">
        <div>
          <span className="font-label text-[10px] uppercase text-on-surface-muted block">Payable (A)</span>
          <span className="font-mono text-title-md text-on-surface tabular-nums">
            {formatInrFromPaise(ledgerSummary.payablePaise)}
          </span>
        </div>
        <div>
          <span className="font-label text-[10px] uppercase text-on-surface-muted block">Verified Paid (P)</span>
          <span className="font-mono text-title-md text-success tabular-nums">
            {formatInrFromPaise(ledgerSummary.paidPaise)}
          </span>
        </div>
        <div>
          <span className="font-label text-[10px] uppercase text-on-surface-muted block">Refunds (R)</span>
          <span className="font-mono text-title-md text-error tabular-nums">
            {formatInrFromPaise(ledgerSummary.refundPaise)}
          </span>
        </div>
        <div>
          <span className="font-label text-[10px] uppercase text-on-surface-muted block">Adjustments (C)</span>
          <span className="font-mono text-title-md text-on-surface tabular-nums">
            {formatInrFromPaise(ledgerSummary.adjustmentPaise)}
          </span>
        </div>
        <div>
          <span className="font-label text-[10px] uppercase text-antique-gold-text block">Balance Due (B)</span>
          <span className="font-mono text-title-md text-primary font-semibold tabular-nums">
            {formatInrFromPaise(ledgerSummary.balancePaise)}
          </span>
        </div>
      </div>

      {loading ? (
        <p className="font-body text-body-sm text-on-surface-muted">Loading financial ledger...</p>
      ) : tab === 'quotes' ? (
        <div className="flex flex-col gap-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setBuilderOpen((v) => !v)}
              className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary"
            >
              {builderOpen ? 'Close Quote Builder' : '+ Create New Quote Version'}
            </button>
          </div>

          {builderOpen && (
            <form onSubmit={handleSaveQuote} className="rounded-lg border border-antique-gold bg-silk-warm/35 p-4 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-title text-title-md text-primary">Draft New Quote Version</h3>
                <button
                  type="button"
                  onClick={() => setLineItems((prev) => [...prev, { description: '', qty: 1, unitInr: 0 }])}
                  className="font-label text-label-sm text-primary underline"
                >
                  + Add Line Item
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {lineItems.map((li, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Service / Item Description"
                      value={li.description}
                      onChange={(e) =>
                        setLineItems((prev) => prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)))
                      }
                      className="sm:col-span-6 min-h-[40px] px-3 rounded border border-outline-strong bg-surface text-body-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      aria-label="Quantity"
                      value={li.qty}
                      onChange={(e) =>
                        setLineItems((prev) => prev.map((r, i) => (i === idx ? { ...r, qty: e.target.value } : r)))
                      }
                      className="sm:col-span-2 min-h-[40px] px-3 rounded border border-outline-strong bg-surface font-mono text-body-sm"
                    />
                    <input
                      type="number"
                      min={0}
                      aria-label="Unit Price INR"
                      value={li.unitInr}
                      onChange={(e) =>
                        setLineItems((prev) => prev.map((r, i) => (i === idx ? { ...r, unitInr: e.target.value } : r)))
                      }
                      className="sm:col-span-3 min-h-[40px] px-3 rounded border border-outline-strong bg-surface font-mono text-body-sm"
                    />
                    {lineItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="sm:col-span-1 text-error font-label text-label-sm"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[11px]">Discount (INR)</span>
                  <input type="number" min={0} value={discountInr} onChange={(e) => setDiscountInr(e.target.value)} className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface font-mono" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[11px]">Travel / Express (INR)</span>
                  <input type="number" min={0} value={travelInr} onChange={(e) => setTravelInr(e.target.value)} className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface font-mono" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[11px]">Advance Requested (INR)</span>
                  <input type="number" min={0} value={advanceReqInr} onChange={(e) => setAdvanceReqInr(e.target.value)} className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface font-mono" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[11px]">Valid Until</span>
                  <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface font-mono" />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[11px]">Initial Quote State</span>
                  <select value={quoteStatus} onChange={(e) => setQuoteStatus(e.target.value)} className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface">
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent to Client</option>
                    <option value="Accepted">Accepted by Client</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[11px]">Terms / Notes</span>
                  <input type="text" value={quoteNotes} onChange={(e) => setQuoteNotes(e.target.value)} placeholder="e.g., Includes travel within Chengalpattu" className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface" />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline">
                <span className="font-mono text-title-md text-primary tabular-nums">
                  Total Payable: ₹{quotePreview.totalInr.toLocaleString('en-IN')}
                </span>
                <button type="submit" disabled={savingQuote} className="min-h-[42px] px-5 rounded bg-primary text-on-primary font-label text-label-md">
                  {savingQuote ? 'Saving Quote...' : 'Save Versioned Quote'}
                </button>
              </div>
            </form>
          )}

          {quotes.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-muted">
              No versioned quotes created yet. Create v1 to freeze a pricing snapshot and generate QT-YYYY-XXXX.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {quotes.map((q) => (
                <div key={q.id} className="rounded border border-outline bg-surface-container-low p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-title-md text-primary font-semibold tabular-nums">{q.quote_number}</span>
                      <span className="font-mono text-[12px] text-on-surface-muted">v{q.version_no}</span>
                      <span className="px-2 py-0.5 rounded-full bg-gold-container text-on-gold-container font-label text-[11px]">{q.status}</span>
                    </div>
                    <p className="font-mono text-body-sm text-on-surface tabular-nums mt-0.5">
                      Total: {formatInrFromPaise(q.total_payable_paise)} · Advance Req: {formatInrFromPaise(q.advance_requested_paise)}
                      {q.valid_until ? ` · Valid until ${q.valid_until}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {q.status === 'Draft' && (
                      <button type="button" onClick={() => handleUpdateQuoteStatus(q, 'Sent')} className="min-h-[36px] px-3 rounded border border-outline-strong bg-surface font-label text-label-sm text-primary">
                        Mark Sent
                      </button>
                    )}
                    {(q.status === 'Draft' || q.status === 'Sent') && (
                      <button type="button" onClick={() => handleUpdateQuoteStatus(q, 'Accepted')} className="min-h-[36px] px-3 rounded bg-success text-on-success font-label text-label-sm">
                        Mark Accepted
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <form onSubmit={handleRecordPayment} className="rounded-lg border border-outline bg-surface-container-low p-4 flex flex-col gap-3">
            <h3 className="font-title text-title-md text-on-surface">Append Immutable Payment / Refund / Adjustment</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px]">Entry Type</span>
                <select value={entryType} onChange={(e) => setEntryType(e.target.value)} className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface">
                  <option value="advance">Advance</option>
                  <option value="payment">Balance / Payment</option>
                  <option value="refund">Refund (Restores Balance)</option>
                  <option value="adjustment">Approved Credit / Adjustment</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px]">Amount (INR) *</span>
                <input type="number" min={1} step="1" required value={amountInr} onChange={(e) => setAmountInr(e.target.value)} placeholder="e.g., 1500" className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface font-mono" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px]">Method</span>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface">
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Adjustment">Adjustment</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px]">UTR / Reference ID</span>
                <input type="text" value={refId} onChange={(e) => setRefId(e.target.value)} placeholder="Optional unique UTR" className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface font-mono" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px]">Verification State</span>
                <select value={verifState} onChange={(e) => setVerifState(e.target.value)} className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface">
                  <option value="verified">Verified (Issues Receipt)</option>
                  <option value="pending_verification">Pending Verification</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px]">Notes</span>
                <input type="text" value={payNotes} onChange={(e) => setPayNotes(e.target.value)} placeholder="e.g., GPay verified" className="min-h-[40px] px-2.5 rounded border border-outline-strong bg-surface" />
              </label>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={savingPayment} className="min-h-[42px] px-5 rounded bg-primary text-on-primary font-label text-label-md">
                {savingPayment ? 'Recording...' : 'Record Ledger Entry'}
              </button>
            </div>
          </form>

          {payments.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-muted">No immutable payment entries recorded yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {payments.map((p) => (
                <div key={p.id} className="rounded border border-outline bg-surface-container-low p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-title-md text-primary font-semibold tabular-nums">
                        {p.receipt_number || 'PENDING'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-gold-container/70 text-on-gold-container font-label text-[11px] uppercase">
                        {p.entry_type}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full font-label text-[11px] ${
                        p.verification_state === 'verified'
                          ? 'bg-success-container text-on-success-container'
                          : p.verification_state === 'rejected'
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-warning-container text-on-warning-container'
                      }`}>
                        {p.verification_state}
                      </span>
                    </div>
                    <p className="font-mono text-body-sm text-on-surface tabular-nums mt-0.5">
                      {formatInrFromPaise(p.amount_paise)} · {p.payment_method}
                      {p.reference_id ? ` · Ref: ${p.reference_id}` : ''} · {new Date(p.received_at).toLocaleString()}
                    </p>
                    {p.notes && <p className="font-body text-[12px] text-on-surface-muted">{p.notes}</p>}
                  </div>
                  {p.verification_state === 'pending_verification' && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => handleVerifyPending(p, 'verified')} className="min-h-[36px] px-3 rounded bg-success text-on-success font-label text-label-sm">
                        Verify &amp; Issue Receipt
                      </button>
                      <button type="button" onClick={() => handleVerifyPending(p, 'rejected')} className="min-h-[36px] px-3 rounded border border-error text-error font-label text-label-sm">
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
