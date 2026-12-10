import React, { useMemo } from 'react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { getTodayIST } from '../../lib/validation';

function parseDigits(v) {
  const s = String(v ?? '').replace(/[^0-9]/g, '');
  return s ? Number(s) : 0;
}

function getMonthKeys(count = 6) {
  const keys = [];
  const todayIst = getTodayIST();
  const [y, m] = todayIst.split('-').map(Number);
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    keys.push({ key, label });
  }
  return keys;
}

function formatIso(d) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export default function AdminAnalyticsCharts({ bookings = [], blockedDates = [] }) {
  const { settings } = useSiteConfig();
  const maxCap = Math.max(1, Number(settings?.daily_max_bookings || 3));
  const active = useMemo(
    () => bookings.filter((b) => !b.archived && b.status !== 'Cancelled' && b.status !== 'Rejected'),
    [bookings]
  );

  // 1. Monthly Revenue & Booking Count (last 6 months)
  const monthlyData = useMemo(() => {
    const months = getMonthKeys(6);
    const map = Object.fromEntries(months.map((m) => [m.key, { ...m, quoted: 0, collected: 0, count: 0 }]));
    active.forEach((b) => {
      const mKey = String(b.date || b.submittedAt || '').slice(0, 7);
      if (!map[mKey]) return;
      map[mKey].count += 1;
      map[mKey].quoted += parseDigits(b.quotedAmount);
      map[mKey].collected += parseDigits(b.advanceAmount);
    });
    const list = months.map((m) => map[m.key]);
    const maxVal = Math.max(1000, ...list.map((m) => Math.max(m.quoted, m.collected)));
    return { list, maxVal };
  }, [active]);

  // 2. Service Mix Breakdown
  const serviceMix = useMemo(() => {
    const counts = { 'Pre-Pleating': 0, 'Bridal Draping': 0, 'Event / Family': 0 };
    active.forEach((b) => {
      const s = String(b.service || '').toLowerCase();
      if (s.includes('pre-pleat')) counts['Pre-Pleating'] += 1;
      else if (s.includes('bridal')) counts['Bridal Draping'] += 1;
      else counts['Event / Family'] += 1;
    });
    const total = Math.max(1, active.length);
    return Object.entries(counts).map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / total) * 100),
    }));
  }, [active]);

  // 3. Peak Season Wedding Dates Heatmap (next 35 days)
  const heatmapDays = useMemo(() => {
    const blockedSet = new Set((blockedDates || []).map((d) => d.block_date || d.date).filter(Boolean));
    const countByDate = {};
    active.forEach((b) => {
      if (b.date) countByDate[b.date] = (countByDate[b.date] || 0) + 1;
    });
    const [y, m, dayNum] = getTodayIST().split('-').map(Number);
    const start = new Date(Date.UTC(y, m - 1, dayNum));
    return Array.from({ length: 35 }, (_, i) => {
      const d = new Date(start);
      d.setUTCDate(d.getUTCDate() + i);
      const iso = formatIso(d);
      return {
        iso,
        day: d.getUTCDate(),
        month: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
        count: countByDate[iso] || 0,
        blocked: blockedSet.has(iso),
      };
    });
  }, [active, blockedDates]);

  return (
    <section aria-label="Business Analytics and Peak Season Heatmap" className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Monthly Revenue Chart */}
      <div className="xl:col-span-5 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-outline pb-2.5">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">Monthly Revenue &amp; Volume</h2>
            <p className="font-body text-[12px] text-on-surface-muted">Quoted vs Advance Collected (6 months)</p>
          </div>
          <span className="font-mono text-[11px] text-antique-gold-text uppercase">INR</span>
        </div>

        <div className="grid grid-cols-6 gap-2.5 items-end h-40 pt-4">
          {monthlyData.list.map((m) => {
            const qH = Math.max(6, Math.round((m.quoted / monthlyData.maxVal) * 100));
            const cH = Math.max(4, Math.round((m.collected / monthlyData.maxVal) * 100));
            return (
              <div key={m.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="font-mono text-[10px] text-on-surface-muted tabular-nums">{m.count}</span>
                <div className="w-full flex items-end justify-center gap-1 h-24">
                  <div
                    title={`${m.label} Quoted: ₹${m.quoted.toLocaleString('en-IN')}`}
                    style={{ height: `${m.quoted ? qH : 4}%` }}
                    className="w-3 rounded-t bg-primary/80 transition-all"
                  />
                  <div
                    title={`${m.label} Collected: ₹${m.collected.toLocaleString('en-IN')}`}
                    style={{ height: `${m.collected ? cH : 4}%` }}
                    className="w-3 rounded-t bg-antique-gold transition-all"
                  />
                </div>
                <span className="font-label text-[11px] text-on-surface-muted">{m.label}</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4 text-[11px] font-label text-on-surface-muted pt-1 border-t border-outline">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary/80" /> Quoted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-antique-gold" /> Collected
          </span>
        </div>
      </div>

      {/* Service Mix Breakdown */}
      <div className="xl:col-span-3 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
        <div className="border-b border-outline pb-2.5">
          <h2 className="font-headline text-headline-md text-on-surface">Service Mix</h2>
          <p className="font-body text-[12px] text-on-surface-muted">Active booking distribution</p>
        </div>

        <div className="flex flex-col gap-3.5 my-auto">
          {serviceMix.map((s) => (
            <div key={s.label} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-body-sm">
                <span className="font-label text-on-surface">{s.label}</span>
                <span className="font-mono text-primary tabular-nums">{s.count} ({s.pct}%)</span>
              </div>
              <div className="h-2.5 rounded-full bg-surface-container overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${Math.max(4, s.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Peak Season Wedding Dates Heatmap */}
      <div className="xl:col-span-4 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-outline pb-2.5">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">Peak Season Heatmap</h2>
            <p className="font-body text-[12px] text-on-surface-muted">Next 35 days demand density</p>
          </div>
          <span className="font-mono text-[11px] text-antique-gold-text">35D</span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {heatmapDays.map((d) => {
            let cellClass = 'bg-surface-container-low border-outline text-on-surface-muted';
            if (d.blocked) cellClass = 'bg-error-container border-error/40 text-error';
            else if (d.count >= maxCap) cellClass = 'bg-primary border-primary text-on-primary font-semibold';
            else if (d.count >= Math.max(1, maxCap - 1)) cellClass = 'bg-antique-gold/80 border-antique-gold text-plum-deep font-semibold';
            else if (d.count >= 1) cellClass = 'bg-gold-container border-antique-gold/50 text-on-gold-container';

            return (
              <div
                key={d.iso}
                title={`${d.iso} (${d.month} ${d.day}): ${d.blocked ? 'Blocked' : `${d.count}/${maxCap} booking(s)`}`}
                aria-label={`${d.month} ${d.day}: ${d.blocked ? 'Blocked' : `${d.count} of ${maxCap} bookings`}`}
                className={`h-9 rounded border flex flex-col items-center justify-center text-[11px] font-mono tabular-nums ${cellClass}`}
              >
                {d.day}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-label text-on-surface-muted pt-1 border-t border-outline">
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-gold-container border border-antique-gold/50" /> 1+</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-antique-gold/80" /> {Math.max(1, maxCap - 1)} Filling</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-primary" /> {maxCap}+ Peak</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-error-container border border-error/40" /> Blocked</span>
        </div>
      </div>
    </section>
  );
}
