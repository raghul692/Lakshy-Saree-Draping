import React, { useMemo, useState } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';
import { buildCsvString, triggerFileDownload } from '../../lib/csvExport';

function parseDigits(v) {
  const s = String(v ?? '').replace(/[^0-9]/g, '');
  return s ? Number(s) : 0;
}

const RANGES = [
  { id: '1m', label: 'This Month' },
  { id: '3m', label: 'Last 3 Months' },
  { id: '6m', label: 'Last 6 Months' },
  { id: 'all', label: 'All Time' },
];

export default function Analytics() {
  const { bookings } = useBooking();
  const [range, setRange] = useState('6m');

  const filtered = useMemo(() => {
    const now = new Date();
    const cutoff = new Date(now);
    if (range === '1m') cutoff.setMonth(now.getMonth() - 1);
    else if (range === '3m') cutoff.setMonth(now.getMonth() - 3);
    else if (range === '6m') cutoff.setMonth(now.getMonth() - 6);

    const cutoffIso = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-01`;

    return bookings.filter((b) => {
      if (b.archived) return false;
      if (range === 'all') return true;
      const d = String(b.date || b.submittedAt || '').slice(0, 10);
      return !d || d >= cutoffIso;
    });
  }, [bookings, range]);

  const metrics = useMemo(() => {
    const valid = filtered.filter((b) => b.status !== 'Cancelled' && b.status !== 'Rejected');
    let quoted = 0;
    let collected = 0;
    const phoneCounts = new Map();
    const byService = {};
    const byStatus = {};

    valid.forEach((b) => {
      const q = parseDigits(b.quotedAmount);
      const a = parseDigits(b.advanceAmount);
      quoted += q;
      collected += a;
      const p = String(b.phone || '').replace(/\D/g, '').slice(-10);
      if (p) phoneCounts.set(p, (phoneCounts.get(p) || 0) + 1);
      const svc = b.service || 'Saree Service';
      byService[svc] = (byService[svc] || 0) + 1;
    });

    filtered.forEach((b) => {
      const st = b.status || 'New';
      byStatus[st] = (byStatus[st] || 0) + 1;
    });

    const uniqueClients = Math.max(1, phoneCounts.size);
    const repeatClients = Array.from(phoneCounts.values()).filter((c) => c > 1).length;
    const repeatRate = phoneCounts.size ? Math.round((repeatClients / uniqueClients) * 100) : 0;
    const avgOrder = valid.length ? Math.round(quoted / valid.length) : 0;
    const balanceDue = Math.max(0, quoted - collected);

    return {
      totalCount: filtered.length,
      activeCount: valid.length,
      quoted,
      collected,
      balanceDue,
      avgOrder,
      repeatRate,
      byService: Object.entries(byService).sort((a, b) => b[1] - a[1]),
      byStatus: Object.entries(byStatus).sort((a, b) => b[1] - a[1]),
    };
  }, [filtered]);

  const handleExportCsv = () => {
    const rows = filtered.map((b) => ({
      ref: b.ref,
      date: b.date,
      name: b.name,
      service: b.service,
      status: b.status,
      paymentStatus: b.paymentStatus,
      quotedAmount: parseDigits(b.quotedAmount),
      advanceAmount: parseDigits(b.advanceAmount),
      balanceDue: Math.max(0, parseDigits(b.quotedAmount) - parseDigits(b.advanceAmount)),
      assignedArtist: b.assignedArtist || '',
    }));
    const csv = buildCsvString(rows, [
      'ref',
      'date',
      'name',
      'service',
      'status',
      'paymentStatus',
      'quotedAmount',
      'advanceAmount',
      'balanceDue',
      'assignedArtist',
    ]);
    triggerFileDownload(csv, `lakshy-revenue-${range}.csv`);
  };

  return (
    <AdminLayout title="Revenue & Season Analytics">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 no-print">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Revenue &amp; Muhurtham Season Analytics
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Track quoted revenue, collected advances, pending balances, and repeat bridal clients.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded border border-outline-strong bg-surface p-0.5">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRange(r.id)}
                  className={`min-h-[38px] px-3 rounded font-label text-label-sm ${
                    range === r.id ? 'bg-primary text-on-primary' : 'text-on-surface-muted hover:text-primary'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-sm hover:bg-surface-container inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[40px] px-4 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">print</span>
              <span>Print Summary</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            ['Total Quoted', `₹${metrics.quoted.toLocaleString('en-IN')}`, `${metrics.activeCount} active orders`],
            ['Collected Advances', `₹${metrics.collected.toLocaleString('en-IN')}`, 'Received via UPI / cash'],
            ['Pending Balance Due', `₹${metrics.balanceDue.toLocaleString('en-IN')}`, 'Awaiting handover settlement'],
            ['Avg Order Value', `₹${metrics.avgOrder.toLocaleString('en-IN')}`, 'Across active bookings'],
            ['Repeat Client Rate', `${metrics.repeatRate}%`, 'Returning bridal families'],
          ].map(([label, val, sub]) => (
            <div key={label} className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-1">
              <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">{label}</span>
              <span className="font-mono text-headline-md text-primary font-semibold tabular-nums">{val}</span>
              <span className="font-body text-[12px] text-on-surface-muted">{sub}</span>
            </div>
          ))}
        </section>

        {/* Breakdowns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-2.5">
              Service Mix Breakdown
            </h2>
            {metrics.byService.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-muted">No active bookings in this range.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {metrics.byService.map(([svc, count]) => {
                  const pct = Math.round((count / Math.max(1, metrics.activeCount)) * 100);
                  return (
                    <div key={svc} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="font-label text-on-surface">{svc}</span>
                        <span className="font-mono text-primary tabular-nums">{count} ({pct}%)</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-surface-container overflow-hidden">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(4, pct)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-2.5">
              Pipeline Status Distribution
            </h2>
            {metrics.byStatus.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-muted">No bookings in this range.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {metrics.byStatus.map(([st, count]) => (
                  <div key={st} className="rounded border border-outline bg-surface-container-low px-3.5 py-2.5 flex items-center justify-between">
                    <span className="font-label text-label-sm text-on-surface">{st}</span>
                    <span className="font-mono text-title-md text-primary font-semibold tabular-nums">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
