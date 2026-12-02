import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';

const TIME_SLOTS = ['ALL_DAY', 'Morning (5AM-12PM)', 'Afternoon (12PM-5PM)', 'Evening (5PM-10PM)'];

export default function CalendarConflicts() {
  const navigate = useNavigate();
  const { bookings } = useBooking();
  const { settings, blockedDates, blockDate, unblockDate, updateSettings } = useSiteConfig();
  const { showToast } = useToast();

  const now = new Date();
  const [yearMonth, setYearMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );
  const [selectedDate, setSelectedDate] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  );

  const [blockSlot, setBlockSlot] = useState('ALL_DAY');
  const [blockReason, setBlockReason] = useState('Muhurtham date fully booked');
  const [savingBlock, setSavingBlock] = useState(false);
  const [dailyCap, setDailyCap] = useState(settings.daily_max_bookings || 3);

  const activeBookings = useMemo(
    () =>
      bookings.filter(
        (b) => !b.archived && b.date && b.status !== 'Cancelled' && b.status !== 'Rejected'
      ),
    [bookings]
  );

  const byDate = useMemo(() => {
    const map = {};
    activeBookings.forEach((b) => {
      map[b.date] = map[b.date] || [];
      map[b.date].push(b);
    });
    return map;
  }, [activeBookings]);

  const blocksByDate = useMemo(() => {
    const map = {};
    blockedDates.forEach((bd) => {
      map[bd.block_date] = map[bd.block_date] || [];
      map[bd.block_date].push(bd);
    });
    return map;
  }, [blockedDates]);

  const [yr, mo] = yearMonth.split('-').map(Number);
  const daysInMonth = new Date(yr, mo, 0).getDate();
  const firstWeekday = new Date(yr, mo - 1, 1).getDay();
  const monthLabel = new Date(yr, mo - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta) => {
    const d = new Date(yr, mo - 1 + delta, 1);
    setYearMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    setSelectedDate(null);
  };

  const conflictDates = useMemo(
    () =>
      Object.entries(byDate)
        .filter(([, list]) => list.length >= 2)
        .sort(([a], [b]) => a.localeCompare(b)),
    [byDate]
  );

  const inspectedBookings = selectedDate ? byDate[selectedDate] || [] : [];
  const inspectedBlocks = selectedDate ? blocksByDate[selectedDate] || [] : [];

  const handleBlockSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDate) {
      showToast('Select a calendar date first.', 'error');
      return;
    }
    setSavingBlock(true);
    const res = await blockDate({
      blockDate: selectedDate,
      timeSlot: blockSlot,
      reason: blockReason,
    });
    setSavingBlock(false);
    if (!res.ok) {
      showToast(res.error || 'Could not block date', 'error');
      return;
    }
    showToast(`Blocked ${selectedDate} (${blockSlot}) — synced to public booking wizard.`, 'success');
  };

  const handleUnblock = async (row) => {
    const res = await unblockDate(row);
    if (!res.ok) {
      showToast(res.error || 'Failed to unblock date', 'error');
      return;
    }
    showToast(`Unblocked ${row.block_date} (${row.time_slot}).`, 'info');
  };

  const handleSaveCap = async () => {
    const num = Math.max(1, Math.min(20, Number(dailyCap) || 3));
    const res = await updateSettings({ daily_max_bookings: num });
    if (res.ok) showToast(`Daily booking capacity updated to ${num}.`, 'success');
    else showToast(res.error || 'Failed to update capacity', 'error');
  };

  return (
    <AdminLayout title="Calendar & Date Blackouts">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Calendar, Capacity &amp; Date Blackout Control
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Block dates/time slots or adjust daily booking capacity. Changes apply immediately to public booking forms.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-surface border border-outline rounded-lg px-3 py-2">
            <label htmlFor="daily-cap-input" className="font-label text-label-sm text-on-surface-muted">
              Daily Max Cap:
            </label>
            <input
              id="daily-cap-input"
              type="number"
              min={1}
              max={20}
              value={dailyCap}
              onChange={(e) => setDailyCap(e.target.value)}
              className="w-16 min-h-[36px] px-2 rounded border border-outline-strong bg-surface font-mono text-center tabular-nums"
            />
            <button
              type="button"
              onClick={handleSaveCap}
              className="min-h-[36px] px-3 rounded bg-primary text-on-primary font-label text-label-sm"
            >
              Save Cap
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Monthly Grid */}
          <section className="xl:col-span-7 bg-surface border border-outline rounded-lg p-3 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-md text-on-surface">{monthLabel}</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="w-9 h-9 rounded border border-outline bg-surface hover:bg-surface-container inline-flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="w-9 h-9 rounded border border-outline bg-surface hover:bg-surface-container inline-flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center font-label text-[11px] sm:text-label-sm text-on-surface-muted pb-2 border-b border-outline">
              <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
              {Array.from({ length: firstWeekday }, (_, i) => (
                <span key={`pad-${i}`} className="p-2" />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const iso = `${yearMonth}-${String(day).padStart(2, '0')}`;
                const list = byDate[iso] || [];
                const blocks = blocksByDate[iso] || [];
                const allDayBlocked = blocks.some((b) => b.time_slot === 'ALL_DAY');
                const isConflict = list.length >= 2;
                const hasAny = list.length >= 1;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    className={`min-h-[44px] sm:min-h-[54px] p-1 sm:p-1.5 rounded border font-mono text-body-sm tabular-nums flex flex-col items-center justify-center ${
                      allDayBlocked
                        ? 'border-2 border-error bg-error-container text-on-error-container font-semibold'
                        : isConflict
                          ? 'border-2 border-warning bg-warning-container text-on-warning-container font-semibold'
                          : blocks.length > 0 || hasAny
                            ? 'border-primary bg-gold-container/40 text-primary'
                            : 'border-outline hover:bg-surface-container'
                    } ${selectedDate === iso ? 'ring-2 ring-primary' : ''}`}
                  >
                    <span>{day}</span>
                    <span className="hidden sm:inline text-[10px] font-label leading-tight">
                      {allDayBlocked
                        ? 'Blocked'
                        : blocks.length > 0
                          ? 'Partial'
                          : list.length >= 2
                            ? `${list.length} overlap`
                            : list.length === 1
                              ? '1 booking'
                              : ''}
                    </span>
                    {(allDayBlocked || blocks.length > 0 || list.length > 0) && (
                      <span
                        className={`sm:hidden w-1.5 h-1.5 rounded-full mt-0.5 ${
                          allDayBlocked ? 'bg-error' : isConflict ? 'bg-warning' : 'bg-primary'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 text-[12px] font-body text-on-surface-muted pt-1">
              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-error-container border border-error inline-block" /> Full-Day Blocked</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-warning-container border border-warning inline-block" /> 2+ Overlap</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-gold-container/50 border border-primary inline-block" /> Booked / Partial</span>
            </div>
          </section>

          {/* Right Panel: Selected Date Controls & Bookings */}
          <div className="xl:col-span-5 flex flex-col gap-5">
            <section className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-outline pb-2.5">
                <h2 className="font-headline text-headline-md text-on-surface tabular-nums">
                  {selectedDate || 'Select a Date'}
                </h2>
                <span className="font-mono text-label-sm text-primary tabular-nums">
                  {inspectedBookings.length} / {settings.daily_max_bookings} booked
                </span>
              </div>

              {selectedDate && (
                <form onSubmit={handleBlockSubmit} className="bg-surface-container-low border border-outline rounded p-4 flex flex-col gap-3">
                  <span className="font-label text-label-sm uppercase text-antique-gold-text">
                    Block Date / Time Slot for Customers
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={blockSlot}
                      onChange={(e) => setBlockSlot(e.target.value)}
                      className="min-h-[40px] px-3 rounded border border-outline-strong bg-surface font-body text-body-sm"
                    >
                      {TIME_SLOTS.map((s) => (
                        <option key={s} value={s}>{s === 'ALL_DAY' ? 'Full Day Blackout' : s}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      placeholder="Reason (shown to public)"
                      className="min-h-[40px] px-3 rounded border border-outline-strong bg-surface font-body text-body-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingBlock}
                    className="min-h-[40px] px-4 rounded bg-error text-on-error font-label text-label-sm hover:opacity-90 disabled:opacity-60 self-start"
                  >
                    {savingBlock ? 'Blocking...' : `Block ${selectedDate}`}
                  </button>
                </form>
              )}

              {inspectedBlocks.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-sm uppercase text-error">Active Blackouts on {selectedDate}</span>
                  {inspectedBlocks.map((bd) => (
                    <div key={bd.id} className="rounded border border-error/50 bg-error-container/40 p-3 flex items-center justify-between gap-2 text-body-sm">
                      <div>
                        <strong className="text-on-error-container block">{bd.time_slot === 'ALL_DAY' ? 'Full Day Blocked' : bd.time_slot}</strong>
                        <span className="text-on-surface-muted">{bd.reason}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnblock(bd)}
                        className="min-h-[36px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {inspectedBookings.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-sm uppercase text-on-surface-muted">Active Bookings on {selectedDate}</span>
                  {inspectedBookings.map((b) => (
                    <div key={b.ref} className="border border-outline rounded p-3 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-mono-md text-primary tabular-nums">{b.ref}</span>
                        <span className="font-label text-label-sm text-antique-gold-text">{b.status}</span>
                      </div>
                      <p className="font-body text-body-sm text-on-surface">{b.name} · {b.serviceShort || b.service}</p>
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`)}
                        className="self-start font-label text-label-sm text-primary underline"
                      >
                        Open Record
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* All Blocked Dates & Overlaps Quick List */}
            <section className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-3">
              <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-2">
                Upcoming Blocked Dates ({blockedDates.length}) &amp; Overlaps ({conflictDates.length})
              </h2>
              {blockedDates.length === 0 && conflictDates.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-muted">No blackout dates or scheduling overlaps configured.</p>
              ) : (
                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                  {blockedDates.map((bd) => (
                    <div key={bd.id} className="flex items-center justify-between gap-2 p-2.5 rounded border border-outline text-body-sm">
                      <div>
                        <span className="font-mono text-error tabular-nums">{bd.block_date}</span> · <span>{bd.time_slot}</span>
                        <p className="text-on-surface-muted text-[12px]">{bd.reason}</p>
                      </div>
                      <button type="button" onClick={() => handleUnblock(bd)} className="text-label-sm font-label text-primary underline shrink-0">
                        Remove
                      </button>
                    </div>
                  ))}
                  {conflictDates.map(([dt, list]) => (
                    <div key={dt} className="flex items-center justify-between gap-2 p-2.5 rounded border border-warning bg-warning-container/40 text-body-sm">
                      <div>
                        <span className="font-mono tabular-nums font-semibold">{dt}</span> · {list.length} active bookings
                      </div>
                      <button type="button" onClick={() => setSelectedDate(dt)} className="text-label-sm font-label text-primary underline shrink-0">
                        Inspect
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
