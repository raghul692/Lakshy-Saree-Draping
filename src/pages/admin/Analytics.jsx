import React, { useMemo, useState, useEffect, useCallback } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';
import { buildCsvString, triggerFileDownload } from '../../lib/csvExport';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';

function parseDigits(v) {
  const s = String(v ?? '').replace(/[^0-9]/g, '');
  return s ? Number(s) : 0;
}

const VISITOR_RANGES = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: 'custom', label: 'Custom Range' },
];

const REV_RANGES = [
  { id: '1m', label: 'This Month' },
  { id: '3m', label: 'Last 3 Months' },
  { id: '6m', label: 'Last 6 Months' },
  { id: 'all', label: 'All Time' },
];

function computeVisitorBounds(rangeId, customStart, customEnd) {
  const now = new Date();
  const end = new Date(now);
  let start = new Date(now);

  if (rangeId === 'today') {
    start.setHours(0, 0, 0, 0);
  } else if (rangeId === '7d') {
    start = new Date(now.getTime() - 7 * 86400000);
  } else if (rangeId === '30d') {
    start = new Date(now.getTime() - 30 * 86400000);
  } else if (rangeId === 'custom') {
    start = customStart ? new Date(`${customStart}T00:00:00`) : new Date(now.getTime() - 30 * 86400000);
    const parsedEnd = customEnd ? new Date(`${customEnd}T23:59:59`) : now;
    return { startIso: start.toISOString(), endIso: parsedEnd.toISOString() };
  }
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

export default function Analytics() {
  const { bookings } = useBooking();
  const [range, setRange] = useState('6m');
  const [visitorRange, setVisitorRange] = useState('30d');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date(Date.now() - 14 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [visitorData, setVisitorData] = useState(null);
  const [loadingVisitors, setLoadingVisitors] = useState(true);
  const [visitorErr, setVisitorErr] = useState('');

  const loadVisitorSummary = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoadingVisitors(false);
      return;
    }
    setLoadingVisitors(true);
    setVisitorErr('');
    try {
      const supabase = await getSupabase();
      if (!supabase) return;
      const { startIso, endIso } = computeVisitorBounds(visitorRange, customStart, customEnd);
      const { data, error } = await supabase.rpc('get_analytics_summary', {
        p_start: startIso,
        p_end: endIso,
      });
      if (error) {
        setVisitorErr(error.message || 'Unable to load visitor analytics');
      } else {
        setVisitorData(data || null);
      }
    } catch (err) {
      setVisitorErr(err?.message || 'Unable to load visitor analytics');
    } finally {
      setLoadingVisitors(false);
    }
  }, [visitorRange, customStart, customEnd]);

  useEffect(() => {
    loadVisitorSummary();
  }, [loadVisitorSummary]);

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
    let balanceDue = 0;
    const phoneCounts = new Map();
    const byService = {};
    const byStatus = {};

    valid.forEach((b) => {
      const q = parseDigits(b.quotedAmount);
      const a = parseDigits(b.advanceAmount);
      const bal = typeof b.balanceDue === 'number' ? b.balanceDue : Math.max(0, q - a);
      quoted += q;
      collected += a;
      balanceDue += bal;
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
    const headers = [
      { label: 'Reference', key: 'ref' },
      { label: 'Event Date', key: 'date' },
      { label: 'Customer Name', key: 'name' },
      { label: 'Service', key: 'service' },
      { label: 'Booking Status', key: 'status' },
      { label: 'Payment Status', key: 'paymentStatus' },
      { label: 'Quoted INR', key: 'quotedAmount' },
      { label: 'Paid INR', key: 'advanceAmount' },
      { label: 'Balance Due INR', key: 'balanceDue' },
      { label: 'Assigned Artist', key: 'assignedArtist' },
    ];
    const rows = filtered.map((b) => ({
      ref: b.ref,
      date: b.date,
      name: b.name,
      service: b.service,
      status: b.status,
      paymentStatus: b.paymentStatus,
      quotedAmount: parseDigits(b.quotedAmount),
      advanceAmount: parseDigits(b.advanceAmount),
      balanceDue: typeof b.balanceDue === 'number' ? b.balanceDue : Math.max(0, parseDigits(b.quotedAmount) - parseDigits(b.advanceAmount)),
      assignedArtist: b.assignedArtist || '',
    }));
    const csv = buildCsvString(headers, rows);
    triggerFileDownload(`lakshy-revenue-${range}.csv`, csv);
  };

  const funnel = visitorData?.funnel || {
    visitors: 0,
    service_views: 0,
    booking_started: 0,
    booking_submitted: 0,
    confirmed_bookings: 0,
  };
  const funnelMax = Math.max(1, funnel.visitors || 0);
  const deviceMobile = visitorData?.device_split?.Mobile || 0;
  const deviceDesktop = visitorData?.device_split?.Desktop || 0;
  const deviceTotal = Math.max(1, deviceMobile + deviceDesktop);
  const mobilePct = Math.round((deviceMobile / deviceTotal) * 100);
  const desktopPct = deviceMobile + deviceDesktop > 0 ? 100 - mobilePct : 0;

  return (
    <AdminLayout title="Visitor & Revenue Analytics">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 no-print">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Website Visitor, Conversion Funnel &amp; Revenue Analytics
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Zero-PII first-party visitor telemetry paired with live Supabase quote &amp; collection metrics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-sm hover:bg-surface-container inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">print</span>
              <span>Print Summary</span>
            </button>
          </div>
        </div>

        {/* Real-Time Website Visitor & Conversion Funnel Section */}
        <section aria-label="Website Visitor & Funnel Analytics" className="bg-surface border border-antique-gold/50 rounded-lg p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Real-Time Website Visitors &amp; Booking Conversion Funnel
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Privacy-safe session analytics (Today / 7D / 30D / Custom) · Zero IP or PII stored
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <div className="inline-flex rounded border border-outline-strong bg-surface-container-low p-0.5">
                {VISITOR_RANGES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={visitorRange === r.id}
                    onClick={() => setVisitorRange(r.id)}
                    className={`min-h-[44px] px-3 rounded font-label text-label-sm ${
                      visitorRange === r.id ? 'bg-primary text-on-primary' : 'text-on-surface-muted hover:text-primary'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              {visitorRange === 'custom' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="date"
                    aria-label="Start date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="min-h-[44px] px-2 rounded border border-outline-strong bg-surface font-mono text-[12px]"
                  />
                  <span className="text-on-surface-muted text-body-sm">to</span>
                  <input
                    type="date"
                    aria-label="End date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="min-h-[44px] px-2 rounded border border-outline-strong bg-surface font-mono text-[12px]"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={loadVisitorSummary}
                aria-label="Refresh visitor analytics"
                className="min-h-[44px] px-3 rounded border border-outline bg-surface text-primary font-label text-label-sm hover:bg-surface-container"
              >
                Refresh
              </button>
            </div>
          </div>

          {visitorErr && (
            <div role="alert" className="rounded border border-error bg-error-container p-3 text-body-sm text-on-error-container">
              {visitorErr}
            </div>
          )}

          {/* Visitor KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-plum-deep text-on-primary border border-antique-gold/40 rounded-lg p-4 flex flex-col gap-1">
              <span className="font-label text-[11px] uppercase tracking-wider text-antique-gold">
                Total Website Page Views
              </span>
              <span className="font-mono text-headline-md text-gold-container font-semibold tabular-nums">
                {loadingVisitors ? '...' : (visitorData?.total_page_views ?? 0).toLocaleString('en-IN')}
              </span>
              <span className="font-body text-[12px] text-on-primary/75">
                Selected range ({VISITOR_RANGES.find((r) => r.id === visitorRange)?.label})
              </span>
            </div>

            <div className="bg-surface-container-low border border-outline rounded-lg p-4 flex flex-col gap-1">
              <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
                Unique Visitors (Selected)
              </span>
              <span className="font-mono text-headline-md text-primary font-semibold tabular-nums">
                {loadingVisitors ? '...' : (visitorData?.unique_visitors ?? 0).toLocaleString('en-IN')}
              </span>
              <span className="font-body text-[12px] text-on-surface-muted tabular-nums">
                Today: {visitorData?.today_unique ?? 0} · 7D: {visitorData?.last_7d_unique ?? 0} · 30D: {visitorData?.last_30d_unique ?? 0}
              </span>
            </div>

            <div className="bg-surface-container-low border border-outline rounded-lg p-4 flex flex-col gap-1">
              <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
                Mobile vs. Desktop Split
              </span>
              <span className="font-mono text-headline-md text-primary font-semibold tabular-nums">
                {loadingVisitors ? '...' : `${mobilePct}% / ${desktopPct}%`}
              </span>
              <span className="font-body text-[12px] text-on-surface-muted tabular-nums">
                Mobile: {deviceMobile} · Desktop: {deviceDesktop}
              </span>
            </div>

            <div className="bg-surface-container-low border border-outline rounded-lg p-4 flex flex-col gap-1">
              <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
                Visitor → Booking Conversion
              </span>
              <span className="font-mono text-headline-md text-success font-semibold tabular-nums">
                {loadingVisitors
                  ? '...'
                  : `${funnel.visitors > 0 ? ((funnel.booking_submitted / funnel.visitors) * 100).toFixed(1) : '0.0'}%`}
              </span>
              <span className="font-body text-[12px] text-on-surface-muted tabular-nums">
                {funnel.booking_submitted} submitted · {funnel.confirmed_bookings} confirmed
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Live Conversion Funnel */}
            <div className="lg:col-span-6 border border-outline rounded-lg p-4 flex flex-col gap-3">
              <h3 className="font-title text-title-md text-on-surface border-b border-outline pb-2">
                Live Booking Conversion Funnel
              </h3>
              {[
                ['1. Unique Visitors', funnel.visitors, 'bg-plum-deep'],
                ['2. Service Detail Views', funnel.service_views, 'bg-primary'],
                ['3. Booking Started', funnel.booking_started, 'bg-secondary'],
                ['4. Booking Submitted', funnel.booking_submitted, 'bg-antique-gold'],
                ['5. Confirmed Bookings', funnel.confirmed_bookings, 'bg-success'],
              ].map(([label, count, barCls]) => {
                const pct = Math.round(((count || 0) / funnelMax) * 100);
                return (
                  <div key={label} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-body-sm">
                      <span className="font-label text-on-surface">{label}</span>
                      <span className="font-mono text-primary tabular-nums">
                        {(count || 0).toLocaleString('en-IN')} ({pct}%)
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-surface-container overflow-hidden">
                      <div className={`h-full rounded-full ${barCls}`} style={{ width: `${Math.max(count ? 4 : 0, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Top Visited Pages & Referrers */}
            <div className="lg:col-span-6 border border-outline rounded-lg p-4 flex flex-col gap-3">
              <h3 className="font-title text-title-md text-on-surface border-b border-outline pb-2">
                Top Visited Pages &amp; Sources
              </h3>
              {(!visitorData?.top_pages || visitorData.top_pages.length === 0) ? (
                <p className="font-body text-body-sm text-on-surface-muted">
                  No public page views recorded in this window yet. Browse public pages to populate live data.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {visitorData.top_pages.slice(0, 6).map((p) => (
                    <div key={p.route_path} className="flex items-center justify-between gap-3 rounded bg-surface-container-low px-3 py-2 text-body-sm">
                      <span className="font-mono text-on-surface truncate">{p.route_path}</span>
                      <span className="font-mono text-primary tabular-nums shrink-0">
                        {p.views} views · {p.unique_visitors} uniq
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {Array.isArray(visitorData?.top_referrers) && visitorData.top_referrers.length > 0 && (
                <div className="pt-2 border-t border-outline flex flex-wrap gap-2">
                  {visitorData.top_referrers.map((ref) => (
                    <span key={ref.domain} className="px-2.5 py-1 rounded-full bg-silk-warm border border-antique-gold/40 font-mono text-[11px] text-primary">
                      {ref.domain}: {ref.visitors}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Revenue & Bookings Range Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <h2 className="font-headline text-headline-md text-on-surface">
            Revenue, Collections &amp; Muhurtham Pipeline
          </h2>
          <div className="inline-flex rounded border border-outline-strong bg-surface p-0.5">
            {REV_RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={range === r.id}
                onClick={() => setRange(r.id)}
                className={`min-h-[44px] px-3 rounded font-label text-label-sm ${
                  range === r.id ? 'bg-primary text-on-primary' : 'text-on-surface-muted hover:text-primary'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Revenue KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            ['Total Quoted', `₹${metrics.quoted.toLocaleString('en-IN')}`, `${metrics.activeCount} active orders`],
            ['Collected Payments', `₹${metrics.collected.toLocaleString('en-IN')}`, 'Verified UPI / Cash / Bank'],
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
