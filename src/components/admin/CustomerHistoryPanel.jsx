import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';

const STATUS_PILL = {
  New: 'bg-gold-container text-on-gold-container border border-antique-gold',
  Contacted: 'bg-info-container text-on-info-container',
  Confirmed: 'bg-success-container text-on-success-container',
  'Pre-Pleating': 'bg-primary-container text-on-primary-container',
  'Ready for Pickup': 'bg-gold-container text-on-gold-container',
  Completed: 'bg-surface-container-high text-on-surface',
  Cancelled: 'bg-error-container text-on-error-container',
  Rejected: 'bg-error-container text-on-error-container',
};

export function normalizeIndianPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function parseAmount(val) {
  const digits = String(val ?? '').replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}

export default function CustomerHistoryPanel({ phone, currentRef, allBookings = [] }) {
  const normalizedPhone = normalizeIndianPhone(phone);

  const clientStats = useMemo(() => {
    if (!normalizedPhone) return null;
    const history = (allBookings || []).filter(
      (b) => normalizeIndianPhone(b.phone) === normalizedPhone
    );
    const totalQuoted = history.reduce((sum, b) => sum + parseAmount(b.quotedAmount), 0);
    const totalPaid = history.reduce((sum, b) => sum + parseAmount(b.advanceAmount), 0);
    const venues = Array.from(
      new Set(
        history
          .map((b) => b.venue || b.city || b.handoverMode)
          .filter(Boolean)
      )
    );
    const fabrics = Array.from(
      new Set(
        history
          .flatMap((b) =>
            Array.isArray(b.fabrics)
              ? b.fabrics.map((f) => f.fabric)
              : b.drapeStyle
                ? [b.drapeStyle]
                : []
          )
          .filter(Boolean)
      )
    );
    return {
      history,
      count: history.length,
      totalQuoted,
      totalPaid,
      venues,
      fabrics,
    };
  }, [allBookings, normalizedPhone]);

  if (!clientStats || clientStats.count === 0) return null;

  return (
    <section className="bg-surface border border-outline rounded-lg p-5 md:p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-2.5">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary" aria-hidden="true">loyalty</span>
          <h2 className="font-headline text-headline-md text-on-surface">Customer CRM &amp; Repeat History</h2>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-gold-container text-on-gold-container font-label text-label-sm tabular-nums">
          {clientStats.count} {clientStats.count === 1 ? 'Visit' : 'Total Bookings'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-silk-warm/45 border border-outline rounded p-3.5 text-body-sm">
        <div>
          <span className="font-label text-[11px] uppercase text-on-surface-muted block">Lifetime Quoted</span>
          <span className="font-mono text-title-md text-on-surface tabular-nums">
            ₹{clientStats.totalQuoted.toLocaleString('en-IN')}
          </span>
        </div>
        <div>
          <span className="font-label text-[11px] uppercase text-on-surface-muted block">Cumulative Paid</span>
          <span className="font-mono text-title-md text-success tabular-nums">
            ₹{clientStats.totalPaid.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="col-span-2">
          <span className="font-label text-[11px] uppercase text-on-surface-muted block">Known Preferences / Venues</span>
          <span className="font-body text-body-sm text-on-surface">
            {[...clientStats.fabrics, ...clientStats.venues].slice(0, 4).join(' · ') || 'No stored style notes yet'}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {clientStats.history.map((b) => {
          const isCurrent = b.ref === currentRef;
          return (
            <div
              key={b.ref}
              className={`rounded border p-3 flex flex-wrap items-center justify-between gap-2 ${
                isCurrent ? 'border-antique-gold bg-gold-container/20' : 'border-outline bg-surface'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`} className="font-mono text-label-md text-primary hover:underline tabular-nums">
                    {b.ref}
                  </Link>
                  {isCurrent && (
                    <span className="px-2 py-0.5 rounded bg-primary text-on-primary font-label text-[10px]">Current</span>
                  )}
                  {b.archived && (
                    <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-muted font-label text-[10px]">Archived</span>
                  )}
                </div>
                <p className="font-body text-body-sm text-on-surface-muted truncate">
                  {b.service} · {b.date || 'Unscheduled'} {b.quotedAmount ? `· ${b.quotedAmount}` : ''}
                </p>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full font-label text-[11px] whitespace-nowrap ${STATUS_PILL[b.status] || STATUS_PILL.New}`}>
                {b.status}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
