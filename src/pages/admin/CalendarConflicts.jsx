import React, { useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import { useBooking } from '../../context/BookingContext';

export default function CalendarConflicts() {
  const navigate = useNavigate();
  const { bookings } = useBooking();
  const [selectedDay, setSelectedDay] = useState(null);
  const day13Ref = useRef(null);
  const day18Ref = useRef(null);

  const liveByDecDay = useMemo(() => {
    const map = {};
    bookings
      .filter((b) => !b.archived && b.date && b.date.startsWith('2026-12-'))
      .forEach((b) => {
        const d = parseInt(b.date.slice(8, 10), 10);
        if (!isNaN(d)) {
          map[d] = map[d] || [];
          map[d].push(b);
        }
      });
    return map;
  }, [bookings]);

  const handleDayClick = (day) => {
    setSelectedDay(day);
    if (day === 13) day13Ref.current?.scrollIntoView({ behavior: 'smooth' });
    if (day === 18) day18Ref.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <AdminLayout title="Calendar">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Calendar &amp; Conflict Review</h1>
        <p className="font-body text-body-sm text-on-surface-muted">
          <span className="font-label uppercase text-antique-gold-text mr-1.5">DEMO DATA</span> Surfaces potential overlaps and daily saree counts for manual owner review. Bookings are never silently blocked.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-surface border border-outline rounded-lg p-3 sm:p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">December 2026</h2>
            <span className="font-label text-label-sm text-on-surface-muted">Tap a date to inspect</span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center font-label text-[11px] sm:text-label-sm text-on-surface-muted pb-2 border-b border-outline">
            <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
            <span className="p-1.5 sm:p-2 rounded bg-surface-container-low text-on-surface-muted font-mono text-body-sm">29</span>
            <span className="p-1.5 sm:p-2 rounded bg-surface-container-low text-on-surface-muted font-mono text-body-sm">30</span>
            {Array.from({ length: 19 }, (_, i) => i + 1).map((day) => {
              if (day === 13) {
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleDayClick(13)}
                    className={`min-h-[44px] sm:min-h-[48px] p-1 sm:p-1.5 rounded border border-info bg-info-container font-mono text-body-sm flex flex-col items-center justify-center ${
                      selectedDay === 13 ? 'ring-2 ring-primary' : ''
                    }`}
                  >
                    <span>13</span>
                    <span className="sm:hidden w-1.5 h-1.5 rounded-full bg-info mt-0.5" aria-hidden="true" />
                    <span className="hidden sm:inline text-[10px] font-label text-on-info-container">3 sarees</span>
                  </button>
                );
              }
              if (day === 18) {
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleDayClick(18)}
                    className={`min-h-[44px] sm:min-h-[48px] p-1 sm:p-1.5 rounded border-2 border-warning bg-warning-container font-mono text-body-sm flex flex-col items-center justify-center ${
                      selectedDay === 18 ? 'ring-2 ring-primary' : ''
                    }`}
                  >
                    <span className="font-semibold">18</span>
                    <span className="sm:hidden w-1.5 h-1.5 rounded-full bg-warning mt-0.5" aria-hidden="true" />
                    <span className="hidden sm:inline text-[10px] font-label text-on-warning-container">Overlap</span>
                  </button>
                );
              }
              const liveForDay = liveByDecDay[day] || [];
              const hasLive = liveForDay.length > 0;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleDayClick(day)}
                  className={`min-h-[44px] sm:min-h-[48px] p-1 sm:p-1.5 rounded border font-mono text-body-sm flex flex-col items-center justify-center ${
                    hasLive ? 'border-primary bg-gold-container/40' : 'border-outline hover:bg-surface-container'
                  } ${selectedDay === day ? 'ring-2 ring-primary' : ''}`}
                >
                  <span>{day}</span>
                  {hasLive && (
                    <>
                      <span className="sm:hidden w-1.5 h-1.5 rounded-full bg-primary mt-0.5" aria-hidden="true" />
                      <span className="hidden sm:inline text-[10px] font-label text-primary">
                        {liveForDay.length} live
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="xl:col-span-5 flex flex-col gap-5">
          <div ref={day18Ref} className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-3">
              <h2 className="font-headline text-headline-sm sm:text-headline-md text-on-surface">18 Dec 2026 — Schedule</h2>
              <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                Overlap Warning
              </span>
            </div>

            <div className="bg-warning-container border border-warning rounded p-3.5 text-body-sm text-on-warning-container">
              <strong>Owner Review Needed:</strong> Two morning draping venues in different areas (Jayanagar vs Indiranagar) have close requested times. No travel buffer is assumed automatically.
            </div>

            <div className="flex flex-col gap-3">
              <article
                onClick={() => navigate('/admin/booking-details')}
                className="border border-outline rounded p-4 flex flex-col gap-1.5 cursor-pointer hover:border-primary"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-md text-primary">LSD-2026-0109 · 06:00 AM</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-gold-container text-on-gold-container font-label text-label-sm">New</span>
                </div>
                <p className="font-title text-title-md text-on-surface">Ananya Krishnan (DEMO DATA) — Wedding</p>
                <p className="font-body text-body-sm text-on-surface-muted">Venue: Jayanagar 4th Block (Muhurtham 08:15 AM)</p>
              </article>

              <article
                onClick={() => navigate('/admin/booking-details')}
                className="border border-outline rounded p-4 flex flex-col gap-1.5 cursor-pointer hover:border-primary"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-md text-primary">LSD-2026-0106 · 07:30 AM</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">Confirmed</span>
                </div>
                <p className="font-title text-title-md text-on-surface">Divya Nair (DEMO DATA) — Bridal Draping</p>
                <p className="font-body text-body-sm text-on-surface-muted">Venue: Indiranagar 100ft Rd</p>
              </article>
            </div>
          </div>

          <div ref={day13Ref} className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-3">
            <h2 className="font-headline text-headline-sm sm:text-headline-md text-on-surface">13 Dec 2026 — Pre-Pleating Volume</h2>
            <div className="flex items-center justify-between bg-surface-container-low border border-outline rounded p-4">
              <div>
                <span className="font-label text-label-sm uppercase text-on-surface-muted block">Total Sarees Requested</span>
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">3 Sarees</span>
              </div>
              <span className="font-body text-body-sm text-on-surface-muted text-right">
                Daily capacity threshold:<br />[Not Configured]
              </span>
            </div>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
