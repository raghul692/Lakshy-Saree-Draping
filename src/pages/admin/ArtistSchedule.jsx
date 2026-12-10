import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useToast } from '../../context/ToastContext';
import { buildMapsSearchUrl, sanitizeHttpUrl } from '../../lib/validation';
import ModalDialog from '../../components/common/ModalDialog';

const ARTIST_STATUS_FLOW = ['Confirmed', 'En Route', 'Arrived', 'In Progress', 'Completed'];

export default function ArtistSchedule() {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [confirmCompleteSess, setConfirmCompleteSess] = useState(null);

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

  const requestStatusChange = (sess, nextStatus) => {
    if (!nextStatus || nextStatus === sess.session_status) return;
    if (nextStatus === 'Completed') {
      setConfirmCompleteSess(sess);
      return;
    }
    handleStatusToggle(sess, nextStatus);
  };

  const handleCopyAddress = async (address) => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      showToast('Venue address copied to clipboard', 'success');
    } catch {
      showToast('Copy failed — select and copy address manually.', 'info');
    }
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
            className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface font-label text-label-sm text-primary hover:bg-surface-container"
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
                        const venueQuery = [sess.venue_name, sess.venue_address].filter(Boolean).join(', ');
                        const mapHref = sanitizeHttpUrl(sess.map_url) || (venueQuery ? buildMapsSearchUrl(venueQuery) : '');
                        return (
                          <div className="flex flex-wrap items-center gap-3 mt-1">
                            {mapHref && (
                              <a
                                href={mapHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[44px] inline-flex items-center gap-1 font-label text-label-sm text-primary underline"
                              >
                                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">location_on</span>
                                <span>Open Venue Map</span>
                              </a>
                            )}
                            {venueQuery && (
                              <button
                                type="button"
                                onClick={() => handleCopyAddress(venueQuery)}
                                className="min-h-[44px] px-2.5 rounded border border-outline bg-surface text-on-surface-muted hover:text-primary font-label text-label-sm inline-flex items-center gap-1"
                              >
                                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">content_copy</span>
                                <span>Copy Address</span>
                              </button>
                            )}
                          </div>
                        );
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

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline">
                    {(() => {
                      const currentIdx = ARTIST_STATUS_FLOW.indexOf(sess.session_status);
                      const nextStep =
                        currentIdx === -1
                          ? 'Confirmed'
                          : currentIdx < ARTIST_STATUS_FLOW.length - 1
                          ? ARTIST_STATUS_FLOW[currentIdx + 1]
                          : null;
                      return (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            {nextStep ? (
                              <button
                                type="button"
                                disabled={busyId === sess.session_id}
                                onClick={() => requestStatusChange(sess, nextStep)}
                                className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-60 inline-flex items-center gap-1.5"
                              >
                                <span>Advance to {nextStep}</span>
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-success-container text-on-success-container font-label text-label-sm">
                                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check_circle</span>
                                <span>Session Completed</span>
                              </span>
                            )}
                          </div>
                          <label className="flex items-center gap-2">
                            <span className="font-label text-label-sm text-on-surface-muted">Adjust Stage:</span>
                            <select
                              aria-label={`Adjust status for ${sess.session_label}`}
                              value={ARTIST_STATUS_FLOW.includes(sess.session_status) ? sess.session_status : ''}
                              disabled={busyId === sess.session_id}
                              onChange={(e) => requestStatusChange(sess, e.target.value)}
                              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-label text-label-sm text-on-surface"
                            >
                              {!ARTIST_STATUS_FLOW.includes(sess.session_status) && (
                                <option value="">{sess.session_status || 'Scheduled'}</option>
                              )}
                              {ARTIST_STATUS_FLOW.map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </label>
                        </>
                      );
                    })()}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ModalDialog
        open={Boolean(confirmCompleteSess)}
        onClose={() => setConfirmCompleteSess(null)}
        titleId="complete-session-title"
        maxWidthClass="max-w-md"
      >
        <h2 id="complete-session-title" className="font-headline text-headline-md text-on-surface">
          Mark Session Completed?
        </h2>
        <p className="font-body text-body-sm text-on-surface-muted">
          Confirm that draping for <strong>{confirmCompleteSess?.session_label}</strong> ({confirmCompleteSess?.booking_ref}) is finished.
        </p>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setConfirmCompleteSess(null)}
            className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface font-label text-label-md text-on-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busyId === confirmCompleteSess?.session_id}
            onClick={async () => {
              const target = confirmCompleteSess;
              setConfirmCompleteSess(null);
              if (target) await handleStatusToggle(target, 'Completed');
            }}
            className="min-h-[44px] px-5 rounded bg-success text-on-success font-label text-label-md hover:opacity-90 disabled:opacity-60"
          >
            Confirm Completed
          </button>
        </div>
      </ModalDialog>
    </AdminLayout>
  );
}
