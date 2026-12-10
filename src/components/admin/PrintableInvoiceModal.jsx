import React, { useEffect, useState } from 'react';
import ModalDialog from '../common/ModalDialog';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';

function parseNum(val) {
  const digits = String(val ?? '').replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}

function formatPaise(paise) {
  return `₹${Math.round(Number(paise || 0) / 100).toLocaleString('en-IN')}`;
}

export default function PrintableInvoiceModal({ open, onClose, record }) {
  const { settings } = useSiteConfig();
  const [quote, setQuote] = useState(null);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    let active = true;
    if (!open || !record?.id || !isSupabaseConfigured) return undefined;
    (async () => {
      const supabase = await getSupabase();
      if (!supabase) return;
      const [qRes, pRes] = await Promise.all([
        supabase
          .from('booking_quotes')
          .select('*')
          .eq('booking_id', record.id)
          .order('version_no', { ascending: false }),
        supabase
          .from('booking_payments')
          .select('*')
          .eq('booking_id', record.id)
          .eq('verification_state', 'verified')
          .order('received_at', { ascending: true }),
      ]);
      if (!active) return;
      const allQuotes = qRes.data || [];
      setQuote(
        allQuotes.find((q) => q.status === 'Accepted') ||
          allQuotes.find((q) => q.status === 'Sent') ||
          allQuotes[0] ||
          null
      );
      setPayments(pRes.data || []);
    })();
    return () => {
      active = false;
    };
  }, [open, record?.id]);

  if (!record) return null;

  const quoted = quote ? Math.round(Number(quote.total_payable_paise || 0) / 100) : parseNum(record.quotedAmount);
  const verifiedPaid = payments.length
    ? Math.round(
        payments
          .filter((p) => p.entry_type === 'advance' || p.entry_type === 'payment')
          .reduce((s, p) => s + Number(p.amount_paise || 0), 0) / 100
      )
    : parseNum(record.advanceAmount);
  const verifiedRefunds = Math.round(
    payments
      .filter((p) => p.entry_type === 'refund')
      .reduce((s, p) => s + Number(p.amount_paise || 0), 0) / 100
  );
  const verifiedAdjustments = Math.round(
    payments
      .filter((p) => p.entry_type === 'adjustment')
      .reduce((s, p) => s + Number(p.amount_paise || 0), 0) / 100
  );
  const balance = Math.max(0, quoted - verifiedPaid + verifiedRefunds - verifiedAdjustments);

  const lineItems = Array.isArray(quote?.line_items) && quote.line_items.length > 0 ? quote.line_items : null;

  return (
    <ModalDialog open={open} onClose={onClose} titleId="invoice-modal-title" maxWidthClass="max-w-2xl">
      <div className="no-print flex items-center justify-between gap-3 border-b border-outline pb-3">
        <h2 id="invoice-modal-title" className="font-headline text-headline-md text-on-surface">
          Studio Quote &amp; Payment Receipt
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] px-4 rounded bg-primary text-on-primary font-label text-label-md inline-flex items-center gap-1.5 hover:bg-secondary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">print</span>
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3 rounded border border-outline-strong font-label text-label-md"
          >
            Close
          </button>
        </div>
      </div>

      {/* Branded Printable Sheet */}
      <div id="printable-studio-receipt" className="bg-surface text-on-surface border border-antique-gold/60 rounded-lg p-6 flex flex-col gap-5">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-antique-gold/40 pb-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/logo/lakshy-logo-transparent.webp"
              alt="Lakshy Saree Draping Crest"
              width={48}
              height={48}
              className="h-12 w-12 object-contain shrink-0"
            />
            <div>
              <p className="font-display text-headline-md text-primary leading-tight">Lakshy Saree Draping</p>
              <p className="font-body text-[12px] text-on-surface-muted">
                {settings.studio_address || 'No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100'}
              </p>
              <p className="font-mono text-[12px] text-on-surface-muted tabular-nums">
                +91 {settings.studio_phone} · {settings.contact_email}
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <span className="font-label text-[11px] uppercase tracking-wider text-antique-gold-text block">
              {quote ? `${quote.quote_number} (v${quote.version_no})` : 'Studio Quote / Receipt'}
            </span>
            <p className="font-mono text-title-md text-primary tabular-nums">{record.ref}</p>
            <p className="font-body text-[12px] text-on-surface-muted">
              Issued: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </p>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
          <div className="bg-silk-warm/40 border border-outline rounded p-3.5">
            <p className="font-label text-[11px] uppercase text-on-surface-muted mb-1">Client Details</p>
            <p className="font-title text-title-md text-on-surface">{record.name}</p>
            <p className="font-mono text-body-sm text-on-surface-muted tabular-nums">{record.cc || '+91'} {record.phone}</p>
            {record.email && <p className="font-body text-[12px] text-on-surface-muted">{record.email}</p>}
          </div>
          <div className="bg-silk-warm/40 border border-outline rounded p-3.5">
            <p className="font-label text-[11px] uppercase text-on-surface-muted mb-1">Appointment Summary</p>
            <p className="font-title text-title-md text-on-surface">{record.service}</p>
            <p className="font-mono text-body-sm text-on-surface-muted tabular-nums">
              {record.date || 'Date TBD'}{record.time ? ` · ${record.time}` : ''}
            </p>
            <p className="font-body text-[12px] text-on-surface-muted">{record.qtyLabel || record.extra || 'Studio consultation'}</p>
          </div>
        </section>

        <section className="border border-outline rounded overflow-hidden">
          <table className="w-full text-left border-collapse text-body-sm">
            <thead>
              <tr className="bg-silk-warm border-b border-outline font-label text-[11px] uppercase text-on-surface-muted">
                <th className="py-2.5 px-4">Description</th>
                <th className="py-2.5 px-4 text-right">Amount (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {lineItems ? (
                <>
                  {lineItems.map((li, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-4">
                        <p className="font-medium text-on-surface">{li.description}</p>
                        <p className="text-[12px] text-on-surface-muted font-mono">
                          Qty {li.qty} × {formatPaise(li.unit_paise)}
                        </p>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatPaise(Number(li.qty || 1) * Number(li.unit_paise || 0))}
                      </td>
                    </tr>
                  ))}
                  {Number(quote.discount_paise || 0) > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-success">Multi-Saree / Studio Discount</td>
                      <td className="py-2 px-4 text-right font-mono text-success tabular-nums">
                        - {formatPaise(quote.discount_paise)}
                      </td>
                    </tr>
                  )}
                  {Number(quote.travel_fee_paise || 0) > 0 && (
                    <tr>
                      <td className="py-2 px-4 text-on-surface-muted">Travel / Express Fee</td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums">
                        + {formatPaise(quote.travel_fee_paise)}
                      </td>
                    </tr>
                  )}
                </>
              ) : (
                <tr>
                  <td className="py-3 px-4">
                    <p className="font-medium text-on-surface">{record.service}</p>
                    {record.extra && <p className="text-[12px] text-on-surface-muted">{record.extra}</p>}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    ₹{quoted.toLocaleString('en-IN')}
                  </td>
                </tr>
              )}

              {payments.length > 0 ? (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 px-4 text-on-surface-muted">
                      <span className="font-mono text-[12px] text-primary mr-1.5">{p.receipt_number}</span>
                      <span className="uppercase text-[11px]">{p.entry_type}</span> ({p.payment_method}
                      {p.reference_id ? ` · ${p.reference_id}` : ''})
                    </td>
                    <td
                      className={`py-2 px-4 text-right font-mono tabular-nums ${
                        p.entry_type === 'refund' ? 'text-error' : 'text-success'
                      }`}
                    >
                      {p.entry_type === 'refund' ? '+' : '-'} {formatPaise(p.amount_paise)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="py-2.5 px-4 text-on-surface-muted">Advance / Deposit Paid ({record.paymentStatus || 'Unpaid'})</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-success">
                    - ₹{verifiedPaid.toLocaleString('en-IN')}
                  </td>
                </tr>
              )}

              <tr className="bg-silk-warm/50 font-medium">
                <td className="py-3 px-4 text-on-surface">Balance Due</td>
                <td className="py-3 px-4 text-right font-mono text-title-md text-primary tabular-nums">
                  ₹{balance.toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <footer className="border-t border-outline pt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-on-surface-muted font-body">
          <p>Offline UPI / Cash accepted at studio handover or venue arrival.</p>
          <p className="font-label text-antique-gold-text">Lakshy Saree Draping · Mrs. Poonguzhali</p>
        </footer>
      </div>
    </ModalDialog>
  );
}
