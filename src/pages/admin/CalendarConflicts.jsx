import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';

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
  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week' | 'list'
  const [artistFilter, setArtistFilter] = useState('ALL');
  const [artists, setArtists] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [dateConflictReport, setDateConflictReport] = useState(null);

  const loadSessionsAndArtists = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const supabase = await getSupabase();
    if (!supabase) return;
    const [artRes, sessRes] = await Promise.all([
      supabase.from('team_artists').select('id, name, is_active').order('name'),
      supabase
        .from('booking_sessions')
        .select('*')
        .neq('session_status', 'Cancelled')
        .order('session_date', { ascending: true }),
    ]);
    if (!artRes.error && Array.isArray(artRes.data)) setArtists(artRes.data);
    if (!sessRes.error && Array.isArray(sessRes.data)) setSessions(sessRes.data);
  }, []);

  useEffect(() => {
    loadSessionsAndArtists();
  }, [loadSessionsAndArtists]);

  useEffect(() => {
    let active = true;
    if (!selectedDate || !isSupabaseConfigured) {
      setDateConflictReport(null);
      return undefined;
    }
    (async () => {
      const supabase = await getSupabase();
      if (!supabase) return;
      const { data } = await supabase.rpc('check_session_conflicts', {
        p_session_date: selectedDate,
        p_start_time: '06:00',
        p_end_time: '09:00',
        p_travel_buffer_mins: 45,
        p_artist_id: artistFilter !== 'ALL' ? artistFilter : null,
      });
      if (active && data) setDateConflictReport(data);
    })();
    return () => {
      active = false;
    };
  }, [selectedDate, artistFilter]);

  const activeBookings = useMemo(() => {
    const artistName = artistFilter === 'ALL' ? null : artists.find((a) => a.id === artistFilter)?.name;
    return bookings.filter((b) => {
      if (b.archived || !b.date || b.status === 'Cancelled' || b.status === 'Rejected') return false;
      if (artistName && b.assignedArtist !== artistName) {
        const hasSessionWithArtist = sessions.some(
          (s) => s.booking_ref === b.ref && s.artist_id === artistFilter
        );
        return hasSessionWithArtist;
      }
      return true;
    });
  }, [bookings, artistFilter, artists, sessions]);

  const weekDates = useMemo(() => {
    const anchor = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    const dayOfWeek = anchor.getDay();
    const sunday = new Date(anchor);
    sunday.setDate(anchor.getDate() - dayOfWeek);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
  }, [selectedDate]);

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
              Monthly, Weekly, and accessible List views with artist filter and travel-buffer conflict checks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded border border-outline-strong bg-surface p-0.5">
              {[
                ['month', 'Monthly'],
                ['week', 'Weekly'],
                ['list', 'List View'],
              ].map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={viewMode === id}
                  onClick={() => setViewMode(id)}
                  className={`min-h-[44px] px-3 rounded font-label text-label-sm ${
                    viewMode === id ? 'bg-primary text-on-primary' : 'text-on-surface-muted hover:text-primary'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <select
              aria-label="Filter calendar by draping artist"
              value={artistFilter}
              onChange={(e) => setArtistFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-label text-label-sm"
            >
              <option value="ALL">All Artists</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
            <div className="flex items-center gap-2 bg-surface border border-outline rounded-lg px-3 py-1.5">
              <label htmlFor="daily-cap-input" className="font-label text-label-sm text-on-surface-muted">
                Daily Max Cap:
              </label>
              <input
                id="daily-cap-input"
                type="number"
                inputMode="numeric"
                min={1}
                max={20}
                value={dailyCap}
                onChange={(e) => setDailyCap(e.target.value)}
                className="w-16 min-h-[44px] px-2 rounded border border-outline-strong bg-surface font-mono text-center tabular-nums"
              />
              <button
                type="button"
                onClick={handleSaveCap}
                className="min-h-[44px] px-3 rounded bg-primary text-on-primary font-label text-label-sm"
              >
                Save Cap
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Calendar View (Monthly / Weekly / Accessible List) */}
          <section className="xl:col-span-7 bg-surface border border-outline rounded-lg p-3 sm:p-5 flex flex-col gap-4">
            {viewMode === 'month' && (
              <>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-md text-on-surface">{monthLabel}</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="w-11 h-11 rounded border border-outline bg-surface hover:bg-surface-container inline-flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="w-11 h-11 rounded border border-outline bg-surface hover:bg-surface-container inline-flex items-center justify-center"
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
                const capLimit = Math.max(2, Number(settings?.daily_max_bookings || 3));
                const isConflict = list.length >= capLimit;
                const hasAny = list.length >= 1;
                const statusWord = allDayBlocked
                  ? 'Full-day blocked'
                  : blocks.length > 0
                    ? 'Partially blocked'
                    : isConflict
                      ? `${list.length} bookings (at or over capacity)`
                      : list.length >= 1
                        ? `${list.length} booking(s)`
                        : 'Available';
                return (
                  <button
                    key={iso}
                    type="button"
                    aria-pressed={selectedDate === iso}
                    aria-label={`${iso}, ${statusWord}`}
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
            </>
            )}

            {viewMode === 'week' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Week of {weekDates[0]}
                  </h2>
                  <span className="font-mono text-[12px] text-on-surface-muted">7-Day Agenda</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
                  {weekDates.map((iso) => {
                    const list = byDate[iso] || [];
                    const blocks = blocksByDate[iso] || [];
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setSelectedDate(iso)}
                        className={`p-3 rounded border text-left flex flex-col gap-1 min-h-[92px] ${
                          selectedDate === iso ? 'border-2 border-primary bg-silk-warm/60' : 'border-outline bg-surface-container-low'
                        }`}
                      >
                        <span className="font-mono text-[12px] text-primary font-semibold tabular-nums">{iso.slice(5)}</span>
                        <span className="font-body text-[11px] text-on-surface-muted">{list.length} booking(s)</span>
                        {blocks.length > 0 && (
                          <span className="font-label text-[10px] text-error">{blocks.length} block(s)</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {viewMode === 'list' && (
              <div className="flex flex-col gap-3">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Accessible Upcoming Schedule List ({activeBookings.length})
                </h2>
                {activeBookings.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-muted">No active bookings match this filter.</p>
                ) : (
                  <div className="flex flex-col gap-2 max-h-[460px] overflow-y-auto">
                    {activeBookings
                      .slice()
                      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
                      .map((b) => (
                        <div key={b.ref} className="rounded border border-outline bg-surface-container-low p-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono text-[12px] text-primary font-semibold tabular-nums">{b.date}</span>
                            <span className="mx-2 text-on-surface-muted">·</span>
                            <span className="font-mono text-[12px]">{b.ref}</span>
                            <p className="font-body text-body-sm text-on-surface">
                              {b.name} · {b.service} {b.assignedArtist ? `· Artist: ${b.assignedArtist}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedDate(b.date)}
                              className="min-h-[44px] px-3 rounded border border-outline-strong font-label text-[12px]"
                            >
                              Inspect Date
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`)}
                              className="min-h-[44px] px-3 rounded bg-primary text-on-primary font-label text-[12px]"
                            >
                              Manage
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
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
                  {inspectedBookings.some((b) => b.status === 'Confirmed') && (
                    <div role="alert" className="rounded border border-warning bg-warning-container p-2.5 text-[12px] text-on-warning-container">
                      Warning: This date already has {inspectedBookings.filter((b) => b.status === 'Confirmed').length} confirmed booking(s). Blocking prevents new public submissions while preserving existing confirmed sessions.
                    </div>
                  )}
                  {dateConflictReport && dateConflictReport.has_conflict && (
                    <div className="rounded border border-error/40 bg-error-container/50 p-2.5 text-[12px] text-on-error-container">
                      Conflict Engine: {dateConflictReport.capacity_used}/{dateConflictReport.capacity_max} capacity · {(dateConflictReport.artist_conflicts || []).length} artist overlap(s)
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      aria-label="Time slot to block"
                      value={blockSlot}
                      onChange={(e) => setBlockSlot(e.target.value)}
                      className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-body text-body-sm"
                    >
                      {TIME_SLOTS.map((s) => (
                        <option key={s} value={s}>{s === 'ALL_DAY' ? 'Full Day Blackout' : s}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      aria-label="Block reason"
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      placeholder="Reason (shown to public)"
                      className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-body text-body-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingBlock}
                    className="min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-sm hover:opacity-90 disabled:opacity-60 self-start"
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
                        className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm"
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
                        className="min-h-[44px] self-start px-2 -mx-2 font-label text-label-sm text-primary underline"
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
                      <button type="button" onClick={() => handleUnblock(bd)} className="min-h-[44px] px-2 -my-1 text-label-sm font-label text-primary underline shrink-0">
                        Remove
                      </button>
                    </div>
                  ))}
                  {conflictDates.map(([dt, list]) => (
                    <div key={dt} className="flex items-center justify-between gap-2 p-2.5 rounded border border-warning bg-warning-container/40 text-body-sm">
                      <div>
                        <span className="font-mono tabular-nums font-semibold">{dt}</span> · {list.length} active bookings
                      </div>
                      <button type="button" onClick={() => setSelectedDate(dt)} className="min-h-[44px] px-2 -my-1 text-label-sm font-label text-primary underline shrink-0">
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
