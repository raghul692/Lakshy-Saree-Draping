import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { getTodayIST } from '../../lib/validation';

function formatIso(d) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function addDays(base, days) {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export default function SlotAvailabilityPreview({
  selectedDate = '',
  onSelectDate = null,
  daysCount = 28,
  compact = false,
}) {
  const { blockedDates, settings } = useSiteConfig();
  const [slotMap, setSlotMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [rpcError, setRpcError] = useState('');

  const maxCap = Math.max(1, Number(settings?.daily_max_bookings || 3));

  const days = useMemo(() => {
    const todayIst = getTodayIST();
    const [y, m, dayNum] = todayIst.split('-').map(Number);
    const start = new Date(Date.UTC(y, m - 1, dayNum));
    return Array.from({ length: daysCount }, (_, i) => {
      const d = addDays(start, i);
      return {
        iso: formatIso(d),
        dayName: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
        dayNum: d.getUTCDate(),
        monthName: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      };
    });
  }, [daysCount]);

  const loadAvailability = useCallback(async (signalObj = { active: true }) => {
    if (!isSupabaseConfigured || !days.length) return;
    const startIso = days[0].iso;
    const endIso = days[days.length - 1].iso;
    setLoading(true);
    setRpcError('');
    try {
      const supabase = await getSupabase();
      if (!supabase || !signalObj.active) return;
      const { data, error } = await supabase.rpc('get_public_slot_availability', {
        p_start_date: startIso,
        p_end_date: endIso,
      });
      if (error) {
        if (signalObj.active) setRpcError('Could not sync live slot counts. Showing studio blocked dates only.');
        return;
      }
      if (Array.isArray(data) && signalObj.active) {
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
      if (signalObj.active) {
        setRpcError('Could not sync live slot counts. Showing studio blocked dates only.');
      }
    } finally {
      if (signalObj.active) setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    const signalObj = { active: true };
    loadAvailability(signalObj);
    return () => {
      signalObj.active = false;
    };
  }, [loadAvailability]);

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
            <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
            Available
          </span>
          <span className="inline-flex items-center gap-1 text-warning">
            <span className="w-2.5 h-2.5 rounded-full bg-warning" aria-hidden="true" />
            Filling Fast
          </span>
          <span className="inline-flex items-center gap-1 text-error">
            <span className="w-2.5 h-2.5 rounded-full bg-error" aria-hidden="true" />
            Blocked / Full
          </span>
        </div>
      </div>

      {rpcError && (
        <div
          role="alert"
          className="bg-warning-container/60 border border-warning/40 rounded-md px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-body-sm text-on-surface"
        >
          <span>{rpcError}</span>
          <button
            type="button"
            onClick={() => loadAvailability({ active: true })}
            className="min-h-[44px] px-3 py-1 rounded border border-outline bg-surface font-label text-label-sm uppercase text-primary hover:bg-surface-container-low"
          >
            Retry Sync
          </button>
        </div>
      )}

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
          const isFull = !isBlocked && bookedCount >= maxCap;
          const isUnavailable = isBlocked || isFull;
          const isFillingFast = !isUnavailable && bookedCount >= Math.max(1, maxCap - 1);
          const isSelected = selectedDate === d.iso;

          let toneClass =
            'bg-surface-container-low border-outline hover:border-antique-gold text-on-surface';
          if (isUnavailable) {
            toneClass =
              'bg-error-container/75 border-error/50 text-on-error-container cursor-not-allowed line-through';
          } else if (isSelected) {
            toneClass = 'bg-primary border-primary text-on-primary ring-2 ring-antique-gold/50';
          } else if (isFillingFast) {
            toneClass =
              'bg-warning-container/70 border-warning/40 hover:border-warning text-on-surface';
          }

          const statusText = isBlocked
            ? `Unavailable (${blockedReason || 'Studio Blocked'})`
            : isFull
            ? 'Fully Booked'
            : isFillingFast
            ? `${bookedCount} bookings logged, Filling fast`
            : 'Available';

          return (
            <button
              key={d.iso}
              type="button"
              disabled={isUnavailable || loading || !onSelectDate}
              aria-pressed={onSelectDate ? isSelected : undefined}
              onClick={() => !isUnavailable && onSelectDate?.(d.iso)}
              title={`${d.iso} - ${statusText}`}
              className={`min-h-[54px] rounded-md border px-1.5 py-1.5 flex flex-col items-center justify-center gap-0.5 transition-colors ${toneClass} ${
                !onSelectDate && !isUnavailable ? 'cursor-default' : ''
              }`}
            >
              <span className="font-label text-[10px] uppercase opacity-80 leading-none">
                {d.dayName}{' '}
              </span>
              <span className="font-mono text-body-md font-semibold leading-tight tabular-nums">
                {d.dayNum}{' '}
              </span>
              <span className="font-label text-[10px] opacity-80 leading-none">
                {d.monthName}
              </span>
              <span className="sr-only"> - {statusText}</span>
            </button>
          );
        })}
      </div>

      <p className="font-body text-body-sm text-on-surface-muted flex items-center justify-between gap-2">
        <span>
          {onSelectDate
            ? 'Tap any available date to pre-fill your booking schedule.'
            : 'Dates marked in amber have limited Muhurtham slots remaining; final confirmation is verified by Mrs. Poonguzhali.'}
        </span>
        {loading && <span className="font-mono text-[11px] text-antique-gold-text">Syncing...</span>}
      </p>
    </section>
  );
}
