import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';

export default function CalendarConflicts() {
  const navigate = useNavigate();
  const { bookings } = useBooking();
  const now = new Date();
  const [yearMonth, setYearMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );
  const [selectedDate, setSelectedDate] = useState(null);

  const activeBookings = useMemo(() => bookings.filter((b) => !b.archived && b.date), [bookings]);

  const byDate = useMemo(() => {
    const map = {};
    activeBookings.forEach((b) => {
      map[b.date] = map[b.date] || [];
      map[b.date].push(b);
    });
    return map;
  }, [activeBookings]);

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
    () => Object.entries(byDate).filter(([, list]) => list.length >= 2).sort(([a], [b]) => a.localeCompare(b)),
    [byDate]
  );

  const inspectedList = selectedDate ? byDate[selectedDate] || [] : [];

  return (
    <AdminLayout title="Calendar & Conflicts">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Calendar &amp; Conflict Review</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Live schedule view across all active bookings. Dates with 2+ bookings are flagged for manual owner review.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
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
                const isConflict = list.length >= 2;
                const hasAny = list.length === 1;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    className={`min-h-[44px] sm:min-h-[50px] p-1 sm:p-1.5 rounded border font-mono text-body-sm tabular-nums flex flex-col items-center justify-center ${
                      isConflict
                        ? 'border-2 border-warning bg-warning-container text-on-warning-container font-semibold'
                        : hasAny
                          ? 'border-primary bg-gold-container/40 text-primary'
                          : 'border-outline hover:bg-surface-container'
                    } ${selectedDate === iso ? 'ring-2 ring-primary' : ''}`}
                  >
                    <span>{day}</span>
                    {list.length > 0 && (
                      <>
                        <span
                          className={`sm:hidden w-1.5 h-1.5 rounded-full mt-0.5 ${isConflict ? 'bg-warning' : 'bg-primary'}`}
                          aria-hidden="true"
                        />
                        <span className="hidden sm:inline text-[10px] font-label">
                          {isConflict ? `${list.length} overlap` : '1 booking'}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="xl:col-span-5 flex flex-col gap-5">
            {selectedDate ? (
              <div className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-3">
                  <h2 className="font-headline text-headline-sm sm:text-headline-md text-on-surface font-mono tabular-nums">
                    {selectedDate} — Schedule
                  </h2>
                  {inspectedList.length >= 2 && (
                    <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                      Overlap Warning
                    </span>
                  )}
                </div>
                {inspectedList.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-muted">
                    No active bookings scheduled for {selectedDate}.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {inspectedList.map((b) => (
                      <article
                        key={b.ref}
                        onClick={() => navigate(`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`)}
                        className="border border-outline rounded p-4 flex flex-col gap-1.5 cursor-pointer hover:border-primary"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-mono-md text-primary tabular-nums">
                            {b.ref}{b.time ? ` · ${b.time}` : ''}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-gold-container text-on-gold-container font-label text-label-sm">
                            {b.status}
                          </span>
                        </div>
                        <p className="font-title text-title-md text-on-surface">{b.name} — {b.service}</p>
                        <p className="font-body text-body-sm text-on-surface-muted">{b.extra || b.qtyLabel}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-3">
                <h2 className="font-headline text-headline-md text-on-surface">Detected Date Overlaps</h2>
                {conflictDates.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Zero scheduling overlaps detected. Select any highlighted date on the calendar to inspect its bookings.
                  </p>
                ) : (
                  conflictDates.map(([dt, list]) => (
                    <button
                      key={dt}
                      type="button"
                      onClick={() => setSelectedDate(dt)}
                      className="w-full text-left bg-warning-container border border-warning rounded p-3.5 flex items-center justify-between gap-2"
                    >
                      <span className="font-mono text-mono-md text-on-warning-container tabular-nums">{dt}</span>
                      <span className="font-label text-label-sm text-on-warning-container">{list.length} bookings · Tap to inspect</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
