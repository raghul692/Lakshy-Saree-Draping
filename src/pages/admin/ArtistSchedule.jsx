import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useToast } from '../../context/ToastContext';
import { sanitizeHttpUrl } from '../../lib/validation';

const ARTIST_STATUS_FLOW = ['Confirmed', 'En Route', 'Arrived', 'In Progress', 'Completed'];

export default function ArtistSchedule() {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadSchedule = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const supabase = await getSupabase();
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase.rpc('get_artist_assigned_sessions');
    if (error) {
      showToast(error.message || 'Could not load assigned schedule', 'error');
    } else if (Array.isArray(data)) {
      setSessions(data);
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const handleStatusToggle = async (sess, nextStatus) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    setBusyId(sess.session_id);
    const { error } = await supabase.rpc('update_artist_session_status', {
      p_session_id: sess.session_id,
      p_next_status: nextStatus,
      p_checklist: null,
      p_prep_notes: null,
    });
    setBusyId(null);
    if (error) {
      showToast(error.message || 'Could not update session status', 'error');
      return;
    }
    showToast(`${sess.session_label} marked ${nextStatus}`, 'success');
    await loadSchedule();
  };

  const handleChecklistToggle = async (sess, itemIdx) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    const list = Array.isArray(sess.draping_checklist) ? sess.draping_checklist : [];
    const nextList = list.map((item, i) => (i === itemIdx ? { ...item, done: !item.done } : item));
    setSessions((prev) =>
      prev.map((s) => (s.session_id === sess.session_id ? { ...s, draping_checklist: nextList } : s))
    );
    const { error } = await supabase.rpc('update_artist_session_status', {
      p_session_id: sess.session_id,
      p_next_status: sess.session_status,
      p_checklist: nextList,
      p_prep_notes: null,
    });
    if (error) {
      showToast(error.message || 'Checklist update failed', 'error');
      await loadSchedule();
    }
  };

  return (
    <AdminLayout title="Artist Schedule">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              My Assigned Draping Sessions
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Assigned Muhurtham &amp; event sessions, venue map links, travel buffers, and bridal checklist. (Financials &amp; unassigned bookings hidden by RBAC.)
            </p>
          </div>
          <button
            type="button"
            onClick={loadSchedule}
            className="min-h-[40px] px-4 rounded border border-outline-strong bg-surface font-label text-label-sm text-primary hover:bg-surface-container"
          >
            Refresh Schedule
          </button>
        </div>

        {loading ? (
          <div className="bg-surface border border-outline rounded-lg p-8 text-center text-on-surface-muted">
            Loading assigned sessions...
          </div>
        ) : sessions.length === 0 ? (
          <div className="bg-surface border border-outline rounded-lg p-10 text-center text-on-surface-muted">
            No bridal or event sessions assigned to your profile right now.
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {sessions.map((sess) => {
              const checklist = Array.isArray(sess.draping_checklist) ? sess.draping_checklist : [];
              return (
                <article key={sess.session_id} className="bg-surface border border-antique-gold/50 rounded-lg p-5 sm:p-6 flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-title-md text-primary font-semibold tabular-nums">
                          {sess.booking_ref}
                        </span>
                        <span className="font-title text-title-md text-on-surface">
                          · {sess.session_label}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Client: <strong className="text-on-surface">{sess.customer_display_name}</strong> · {sess.people_count}{' '}
                        {sess.people_count === 1 ? 'person' : 'people'} · {sess.service}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-gold-container text-on-gold-container font-label text-label-sm">
                      {sess.session_status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-surface-container-low border border-outline rounded-lg p-4 text-body-sm">
                    <div>
                      <span className="font-label text-[11px] uppercase text-on-surface-muted block">Date &amp; Arrival Window</span>
                      <p className="font-mono text-mono-md text-primary tabular-nums">
                        {sess.session_date} · {sess.start_time} – {sess.end_time}
                      </p>
                      {sess.muhurtham_time && (
                        <p className="font-mono text-[12px] text-antique-gold-text">
                          Muhurtham: {sess.muhurtham_time}
                        </p>
                      )}
                    </div>
                    <div>
                      <span className="font-label text-[11px] uppercase text-on-surface-muted block">Travel Buffer</span>
                      <p className="font-mono text-body-md text-on-surface tabular-nums">
                        {sess.travel_buffer_mins} mins buffer
                      </p>
                    </div>
                    <div>
                      <span className="font-label text-[11px] uppercase text-on-surface-muted block">Venue</span>
                      <p className="font-body text-on-surface">
                        {[sess.venue_name, sess.venue_address].filter(Boolean).join(' · ') || 'Venue TBD'}
                      </p>
                      {(() => {
                        const safeMapUrl = sanitizeHttpUrl(sess.map_url);
                        return safeMapUrl ? (
                          <a
                            href={safeMapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-label text-label-sm text-primary underline mt-1"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">location_on</span>
                            <span>Open Venue Map</span>
                          </a>
                        ) : null;
                      })()}
                    </div>
                  </div>

                  {sess.prep_notes && (
                    <div className="rounded bg-silk-warm/60 border border-antique-gold/40 p-3 text-body-sm">
                      <span className="font-label text-[11px] uppercase text-antique-gold-text block">Preparation Notes</span>
                      <p className="text-on-surface">{sess.prep_notes}</p>
                    </div>
                  )}

                  {checklist.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <span className="font-label text-label-sm uppercase text-on-surface-muted">
                        Draping Readiness Checklist
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {checklist.map((item, idx) => (
                          <label
                            key={item.id || idx}
                            className="flex items-center gap-2.5 p-2.5 rounded border border-outline bg-surface-container-low cursor-pointer min-h-[44px]"
                          >
                            <input
                              type="checkbox"
                              disabled={busyId === sess.session_id}
                              checked={Boolean(item.done)}
                              onChange={() => handleChecklistToggle(sess, idx)}
                              className="w-4 h-4 rounded text-primary disabled:opacity-50"
                            />
                            <span className={`font-body text-body-sm ${item.done ? 'line-through text-on-surface-muted' : 'text-on-surface'}`}>
                              {item.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline">
                    <span className="font-label text-label-sm text-on-surface-muted mr-1">Update Progress:</span>
                    {ARTIST_STATUS_FLOW.map((st) => (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={sess.session_status === st}
                        disabled={busyId === sess.session_id}
                        onClick={() => handleStatusToggle(sess, st)}
                        className={`min-h-[44px] px-3.5 rounded font-label text-label-sm border transition-colors disabled:opacity-60 ${
                          sess.session_status === st
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface border-outline-strong text-on-surface hover:border-antique-gold'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
