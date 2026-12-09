import React, { useState, useEffect, useCallback } from 'react';
import ModalDialog from '../common/ModalDialog';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useToast } from '../../context/ToastContext';
import { sanitizeHttpUrl } from '../../lib/validation';

const SESSION_STATUSES = ['Scheduled', 'Confirmed', 'En Route', 'Arrived', 'In Progress', 'Completed', 'Cancelled'];

export default function BridalSessionsPanel({ bookingId, bookingRef, defaultDate = '', defaultVenue = '' }) {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [addOpen, setAddOpen] = useState(false);
  const [label, setLabel] = useState('Muhurtham Ceremony');
  const [sDate, setSDate] = useState(defaultDate || '');
  const [startTime, setStartTime] = useState('05:30');
  const [endTime, setEndTime] = useState('08:30');
  const [muhurthamTime, setMuhurthamTime] = useState('07:30');
  const [peopleCount, setPeopleCount] = useState(1);
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState(defaultVenue || '');
  const [mapUrl, setMapUrl] = useState('');
  const [travelBuffer, setTravelBuffer] = useState(45);
  const [artistId, setArtistId] = useState('');
  const [prepNotes, setPrepNotes] = useState('');
  const [conflictReport, setConflictReport] = useState(null);
  const [saving, setSaving] = useState(false);

  const [sessionConflicts, setSessionConflicts] = useState({});

  const loadData = useCallback(async () => {
    if (!isSupabaseConfigured || !bookingRef) {
      setLoading(false);
      return;
    }
    const supabase = await getSupabase();
    if (!supabase) return;
    setLoading(true);
    const [sessRes, artRes] = await Promise.all([
      supabase
        .from('booking_sessions')
        .select('*')
        .eq('booking_ref', bookingRef)
        .order('session_date', { ascending: true })
        .order('start_time', { ascending: true }),
      supabase
        .from('team_artists')
        .select('id, name, role, specialties, default_travel_buffer_mins, is_active')
        .eq('is_active', true)
        .order('name', { ascending: true }),
    ]);
    if (!sessRes.error && Array.isArray(sessRes.data)) {
      setSessions(sessRes.data);
    }
    if (!artRes.error && Array.isArray(artRes.data)) {
      setArtists(artRes.data);
    }
    setLoading(false);
  }, [bookingRef]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const runConflictCheck = async ({
    sessionDate,
    start,
    end,
    buffer,
    targetArtistId,
    excludeSessionId = null,
  }) => {
    const supabase = await getSupabase();
    if (!supabase || !sessionDate) return null;
    const { data, error } = await supabase.rpc('check_session_conflicts', {
      p_session_date: sessionDate,
      p_start_time: start || '06:00',
      p_end_time: end || '09:00',
      p_travel_buffer_mins: Number(buffer) || 45,
      p_artist_id: targetArtistId || null,
      p_exclude_session_id: excludeSessionId,
      p_exclude_booking_ref: bookingRef,
    });
    if (error) return null;
    return data;
  };

  const handlePreviewNewConflicts = async () => {
    const report = await runConflictCheck({
      sessionDate: sDate,
      start: startTime,
      end: endTime,
      buffer: travelBuffer,
      targetArtistId: artistId || null,
    });
    setConflictReport(report);
  };

  const handleAddSession = async (e) => {
    e.preventDefault();
    const supabase = await getSupabase();
    if (!supabase || saving || !bookingId || !sDate) {
      showToast('Select a valid session date first.', 'error');
      return;
    }
    setSaving(true);
    const art = artists.find((a) => a.id === artistId);
    const { error } = await supabase.from('booking_sessions').insert([
      {
        booking_id: bookingId,
        booking_ref: bookingRef,
        session_label: label.trim() || 'Bridal Session',
        session_date: sDate,
        start_time: startTime || '06:00',
        end_time: endTime || '09:00',
        muhurtham_time: muhurthamTime || null,
        people_count: Math.max(1, Number(peopleCount) || 1),
        venue_name: venueName.trim(),
        venue_address: venueAddress.trim(),
        map_url: mapUrl.trim(),
        travel_buffer_mins: Math.max(0, Number(travelBuffer) || 45),
        artist_id: artistId || null,
        assigned_artist_name: art?.name || '',
        prep_notes: prepNotes.trim(),
      },
    ]);
    setSaving(false);
    if (error) {
      showToast(error.message || 'Could not add session', 'error');
      return;
    }
    showToast(`Added session "${label.trim()}"`, 'success');
    setAddOpen(false);
    setConflictReport(null);
    await loadData();
  };

  const handleAssignSessionArtist = async (sess, nextArtistId) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    setBusyId(sess.id);

    if (nextArtistId) {
      const report = await runConflictCheck({
        sessionDate: sess.session_date,
        start: String(sess.start_time || '').slice(0, 5),
        end: String(sess.end_time || '').slice(0, 5),
        buffer: sess.travel_buffer_mins,
        targetArtistId: nextArtistId,
        excludeSessionId: sess.id,
      });
      setSessionConflicts((prev) => ({ ...prev, [sess.id]: report }));
      if (report?.artist_conflicts?.length > 0) {
        showToast(
          `Travel/time conflict detected with ${report.artist_conflicts.map((c) => c.booking_ref).join(', ')}`,
          'warning'
        );
      }
    }

    const art = artists.find((a) => a.id === nextArtistId);
    const { error } = await supabase
      .from('booking_sessions')
      .update({
        artist_id: nextArtistId || null,
        assigned_artist_name: art?.name || '',
        updated_at: new Date().toISOString(),
      })
      .eq('id', sess.id);

    setBusyId(null);
    if (error) {
      showToast(error.message || 'Could not assign artist to session', 'error');
      return;
    }
    showToast(art ? `Assigned ${art.name} to ${sess.session_label}` : 'Session artist cleared', 'success');
    await loadData();
  };

  const handleSessionStatus = async (sess, nextStatus) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    setBusyId(sess.id);
    const { error } = await supabase.rpc('update_artist_session_status', {
      p_session_id: sess.id,
      p_next_status: nextStatus,
      p_checklist: null,
      p_prep_notes: null,
    });
    setBusyId(null);
    if (error) {
      showToast(error.message || 'Failed to update session status', 'error');
      return;
    }
    showToast(`${sess.session_label} → ${nextStatus}`, 'success');
    await loadData();
  };

  const handleCheckRowConflict = async (sess) => {
    const report = await runConflictCheck({
      sessionDate: sess.session_date,
      start: String(sess.start_time || '').slice(0, 5),
      end: String(sess.end_time || '').slice(0, 5),
      buffer: sess.travel_buffer_mins,
      targetArtistId: sess.artist_id,
      excludeSessionId: sess.id,
    });
    setSessionConflicts((prev) => ({ ...prev, [sess.id]: report }));
  };

  return (
    <section aria-label="Multi-Session Bridal Events & Conflict Engine" className="bg-surface border border-antique-gold/50 rounded-lg p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">
            Multi-Session Event Schedule &amp; Conflict Engine ({sessions.length})
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted">
            Assign draping artists per session with travel buffers and live overlap verification.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSDate(defaultDate || new Date().toISOString().slice(0, 10));
            setVenueAddress(defaultVenue || '');
            setAddOpen(true);
          }}
          className="min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary inline-flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">event_available</span>
          <span>Add Event Session</span>
        </button>
      </div>

      {loading ? (
        <p className="font-body text-body-sm text-on-surface-muted">Loading event sessions...</p>
      ) : sessions.length === 0 ? (
        <div className="rounded border border-dashed border-outline-strong bg-surface-container-low p-6 text-center">
          <p className="font-body text-body-sm text-on-surface-muted">
            No event sessions recorded yet. Add Muhurtham, Reception, or Bridal Portrait sessions to enable per-session artist assignment &amp; travel-buffer conflict checks.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {sessions.map((sess) => {
            const rep = sessionConflicts[sess.id];
            return (
              <article key={sess.id} className="rounded-lg border border-outline bg-surface-container-low p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-title text-title-md text-primary">{sess.session_label}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-gold-container text-on-gold-container font-label text-[11px]">
                        {sess.session_status}
                      </span>
                      <span className="font-mono text-[12px] text-on-surface-muted tabular-nums">
                        {sess.people_count} {sess.people_count === 1 ? 'person' : 'people'} · {sess.travel_buffer_mins}m buffer
                      </span>
                    </div>
                    <p className="font-mono text-body-sm text-on-surface tabular-nums">
                      {sess.session_date} · {String(sess.start_time || '').slice(0, 5)} – {String(sess.end_time || '').slice(0, 5)}
                      {sess.muhurtham_time ? ` · Muhurtham ${String(sess.muhurtham_time).slice(0, 5)}` : ''}
                    </p>
                    {(sess.venue_name || sess.venue_address) && (
                      <p className="font-body text-[12px] text-on-surface-muted">
                        {[sess.venue_name, sess.venue_address].filter(Boolean).join(' · ')}
                        {(() => {
                          const safeMapUrl = sanitizeHttpUrl(sess.map_url);
                          return safeMapUrl ? (
                            <>
                              {' · '}
                              <a href={safeMapUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                                Map Link
                              </a>
                            </>
                          ) : null;
                        })()}
                      </p>
                    )}
                    {sess.prep_notes && (
                      <p className="font-body text-[12px] text-on-surface">{sess.prep_notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Assign artist for ${sess.session_label}`}
                      value={sess.artist_id || ''}
                      disabled={busyId === sess.id}
                      onChange={(e) => handleAssignSessionArtist(sess, e.target.value)}
                      className="min-h-[38px] px-2.5 rounded border border-outline-strong bg-surface font-label text-[12px]"
                    >
                      <option value="">Unassigned Artist</option>
                      {artists.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>

                    <select
                      aria-label={`Status for ${sess.session_label}`}
                      value={sess.session_status}
                      disabled={busyId === sess.id}
                      onChange={(e) => handleSessionStatus(sess, e.target.value)}
                      className="min-h-[38px] px-2.5 rounded border border-outline-strong bg-surface font-label text-[12px]"
                    >
                      {SESSION_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleCheckRowConflict(sess)}
                      className="min-h-[38px] px-3 rounded border border-outline-strong bg-surface font-label text-[12px] text-primary hover:bg-surface-container"
                    >
                      Check Conflicts
                    </button>
                  </div>
                </div>

                {rep && (
                  <div
                    role="status"
                    className={`rounded p-3 text-[12px] border ${
                      rep.has_conflict
                        ? 'bg-error-container border-error text-on-error-container'
                        : 'bg-success-container/60 border-success/40 text-on-success-container'
                    }`}
                  >
                    {!rep.has_conflict ? (
                      <span>
                        ✓ Clear: No blocked slots, capacity OK ({rep.capacity_used}/{rep.capacity_max}), zero artist travel-buffer overlaps.
                      </span>
                    ) : (
                      <div className="flex flex-col gap-1">
                        <strong>⚠ Conflict Report:</strong>
                        {rep.is_blocked && <span>Blocked: {(rep.block_reasons || []).join('; ')}</span>}
                        {rep.capacity_exceeded && (
                          <span>Capacity full: {rep.capacity_used}/{rep.capacity_max} bookings on {rep.session_date}</span>
                        )}
                        {(rep.artist_conflicts || []).map((ac) => (
                          <span key={ac.session_id}>
                            Artist overlap with <strong>{ac.booking_ref}</strong> ({ac.session_label}: {ac.start_time}–{ac.end_time} ±{ac.travel_buffer_mins}m travel buffer)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Add Session Modal */}
      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)} titleId="add-session-title" maxWidthClass="max-w-lg">
        <h2 id="add-session-title" className="font-headline text-headline-md text-on-surface">
          Add Event Session ({bookingRef})
        </h2>
        <form onSubmit={handleAddSession} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Session Label *</span>
              <input type="text" required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g., Muhurtham / Reception" className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Session Date *</span>
              <input type="date" required value={sDate} onChange={(e) => setSDate(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface font-mono" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Start Time *</span>
              <input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface font-mono" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">End Time *</span>
              <input type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface font-mono" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Muhurtham Time (Optional)</span>
              <input type="time" value={muhurthamTime} onChange={(e) => setMuhurthamTime(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface font-mono" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">People Count</span>
              <input type="number" min={1} max={30} value={peopleCount} onChange={(e) => setPeopleCount(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface font-mono" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Assign Artist</span>
              <select value={artistId} onChange={(e) => setArtistId(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface">
                <option value="">Select Artist...</option>
                {artists.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Travel Buffer (mins)</span>
              <input type="number" min={0} max={240} value={travelBuffer} onChange={(e) => setTravelBuffer(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface font-mono" />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Venue Name</span>
            <input type="text" value={venueName} onChange={(e) => setVenueName(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Full Venue Address</span>
            <input type="text" value={venueAddress} onChange={(e) => setVenueAddress(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Google Maps URL (Optional)</span>
            <input type="url" value={mapUrl} onChange={(e) => setMapUrl(e.target.value)} placeholder="https://maps.google.com/..." className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Prep / Draping Notes</span>
            <input type="text" value={prepNotes} onChange={(e) => setPrepNotes(e.target.value)} className="min-h-[42px] px-3 rounded border border-outline-strong bg-surface" />
          </label>

          {conflictReport && (
            <div className={`rounded p-3 text-[12px] border ${conflictReport.has_conflict ? 'bg-error-container border-error text-on-error-container' : 'bg-success-container/60 border-success/40 text-on-success-container'}`}>
              {conflictReport.has_conflict
                ? `⚠ Conflict detected (${conflictReport.capacity_used}/${conflictReport.capacity_max} capacity, ${(conflictReport.artist_conflicts || []).length} artist overlap(s), ${(conflictReport.block_reasons || []).join('; ')})`
                : `✓ Slot & artist travel buffer clear (${conflictReport.capacity_used}/${conflictReport.capacity_max} used)`}
            </div>
          )}

          <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-outline">
            <button type="button" onClick={handlePreviewNewConflicts} className="min-h-[42px] px-3.5 rounded border border-antique-gold text-primary font-label text-label-sm">
              Pre-Check Conflicts
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAddOpen(false)} className="min-h-[42px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
              <button type="submit" disabled={saving} className="min-h-[42px] px-5 rounded bg-primary text-on-primary font-label text-label-md">
                {saving ? 'Saving...' : 'Save Session'}
              </button>
            </div>
          </div>
        </form>
      </ModalDialog>
    </section>
  );
}
