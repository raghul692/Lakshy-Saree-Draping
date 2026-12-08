import React, { useEffect, useMemo, useState } from 'react';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useSiteConfig } from '../../context/SiteConfigContext';

function formatIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(base, days) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

export default function SlotAvailabilityPreview({
  selectedDate = '',
  onSelectDate = null,
  daysCount = 28,
  compact = false,
}) {
  const { blockedDates } = useSiteConfig();
  const [slotMap, setSlotMap] = useState({});
  const [loading, setLoading] = useState(false);

  const days = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return Array.from({ length: daysCount }, (_, i) => {
      const d = addDays(start, i);
      return {
        iso: formatIso(d),
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        monthName: d.toLocaleDateString('en-US', { month: 'short' }),
      };
    });
  }, [daysCount]);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured || !days.length) return undefined;
    const startIso = days[0].iso;
    const endIso = days[days.length - 1].iso;

    (async () => {
      setLoading(true);
      try {
        const supabase = await getSupabase();
        if (!supabase || !active) return;
        const { data, error } = await supabase.rpc('get_public_slot_availability', {
          p_start_date: startIso,
          p_end_date: endIso,
        });
        if (!error && Array.isArray(data) && active) {
          const map = {};
          data.forEach((row) => {
            if (row?.slot_date) {
              map[row.slot_date] = {
                bookedCount: Number(row.booked_count || 0),
                isBlocked: Boolean(row.is_blocked),
              };
            }
          });
          setSlotMap(map);
        }
      } catch {
        // Fallback silently to blockedDates from SiteConfigContext
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [days]);

  const blockedSet = useMemo(() => {
    const map = new Map();
    (blockedDates || []).forEach((b) => {
      const dt = b?.block_date || b?.date;
      if (dt) map.set(dt, b.reason || 'Studio Closed / Fully Booked');
    });
    return map;
  }, [blockedDates]);

  return (
    <section
      aria-label="Real-Time Slot Availability Preview"
      className="bg-surface border border-antique-gold/45 rounded-lg p-4 sm:p-5 flex flex-col gap-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-label text-[11px] uppercase tracking-[0.18em] text-antique-gold-text block">
            Live Atelier Calendar
          </span>
          <h3 className="font-headline text-headline-sm text-on-surface">
            Real-Time Slot Availability (Next {daysCount} Days)
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-label">
          <span className="inline-flex items-center gap-1 text-success">
            <span className="w-2.5 h-2.5 rounded-full bg-success" />
            Available
          </span>
          <span className="inline-flex items-center gap-1 text-warning">
            <span className="w-2.5 h-2.5 rounded-full bg-warning" />
            Filling Fast
          </span>
          <span className="inline-flex items-center gap-1 text-error">
            <span className="w-2.5 h-2.5 rounded-full bg-error" />
            Blocked / Full
          </span>
        </div>
      </div>

      <div
        className={`grid gap-2 ${
          compact ? 'grid-cols-4 sm:grid-cols-7' : 'grid-cols-4 sm:grid-cols-7 md:grid-cols-7'
        }`}
      >
        {days.map((d) => {
          const info = slotMap[d.iso];
          const blockedReason = blockedSet.get(d.iso);
          const isBlocked = Boolean(blockedReason) || Boolean(info?.isBlocked);
          const bookedCount = info?.bookedCount || 0;
          const isFillingFast = !isBlocked && bookedCount >= 2;
          const isSelected = selectedDate === d.iso;

          let toneClass =
            'bg-surface-container-low border-outline hover:border-antique-gold text-on-surface';
          if (isBlocked) {
            toneClass =
              'bg-error-container/60 border-error/30 text-on-surface-muted opacity-65 cursor-not-allowed line-through';
          } else if (isSelected) {
            toneClass = 'bg-primary border-primary text-on-primary ring-2 ring-antique-gold/50';
          } else if (isFillingFast) {
            toneClass =
              'bg-warning-container/70 border-warning/40 hover:border-warning text-on-surface';
          }

          return (
            <button
              key={d.iso}
              type="button"
              disabled={isBlocked || !onSelectDate}
              onClick={() => !isBlocked && onSelectDate?.(d.iso)}
              title={
                isBlocked
                  ? `${d.iso} — Unavailable (${blockedReason || 'Blocked'})`
                  : isFillingFast
                  ? `${d.iso} — ${bookedCount} bookings logged · Filling fast`
                  : `${d.iso} — Available`
              }
              className={`min-h-[54px] rounded-md border px-1.5 py-1.5 flex flex-col items-center justify-center gap-0.5 transition-colors ${toneClass} ${
                !onSelectDate && !isBlocked ? 'cursor-default' : ''
              }`}
            >
              <span className="font-label text-[10px] uppercase opacity-75 leading-none">
                {d.dayName}
              </span>
              <span className="font-mono text-body-md font-semibold leading-tight">
                {d.dayNum}
              </span>
              <span className="font-label text-[10px] opacity-75 leading-none">
                {d.monthName}
              </span>
            </button>
          );
        })}
      </div>

      <p className="font-body text-body-sm text-on-surface-muted flex items-center justify-between gap-2">
        <span>
          {onSelectDate
            ? 'Tap any available date to pre-fill your booking schedule.'
            : 'Dates marked in amber have multiple Muhurtham bookings; final slot confirmation is verified by Mrs. Poonguzhali.'}
        </span>
        {loading && <span className="font-mono text-[11px] text-antique-gold-text">Syncing…</span>}
      </p>
    </section>
  );
}
