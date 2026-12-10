import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { buildWaUrl, DEFAULT_WHATSAPP_TEMPLATES, formatWaTemplate } from '../../lib/whatsappTemplates';
import { getTodayIST } from '../../lib/validation';

const STATUS_PILL = {
  delivered: 'bg-success-container text-on-success-container',
  sent: 'bg-info-container text-on-info-container',
  queued: 'bg-warning-container text-on-warning-container',
  pending: 'bg-warning-container text-on-warning-container',
  failed: 'bg-error-container text-on-error-container',
  bounced: 'bg-error-container text-on-error-container',
  skipped: 'bg-surface-container text-on-surface-muted border border-outline',
  whatsapp_link_opened: 'bg-gold-container text-on-gold-container border border-antique-gold/50',
};

const STATUS_LABEL = {
  delivered: 'Email Delivered',
  sent: 'Email Sent (Provider)',
  queued: 'Email Queued',
  pending: 'Email Pending',
  failed: 'Email Failed',
  bounced: 'Email Bounced',
  skipped: 'Skipped',
  whatsapp_link_opened: 'WhatsApp Link Opened',
};

export default function Notifications() {
  const { bookings } = useBooking();
  const { contentBlocks } = useSiteConfig();
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [retryingId, setRetryingId] = useState(null);

  const loadLogs = useCallback(async () => {
    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    setLoadErr('');
    const { data, error } = await supabase
      .from('notification_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) {
      setLoadErr(error.message || 'Could not load notification logs.');
    } else if (Array.isArray(data)) {
      setLogs(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadLogs();
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    let ch = null;
    let supaRef = null;
    (async () => {
      const supabase = await getSupabase();
      if (!active || !supabase) return;
      supaRef = supabase;
      ch = supabase
        .channel('admin:notification_logs')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notification_logs' }, () => loadLogs())
        .subscribe();
    })();
    return () => {
      active = false;
      if (supaRef && ch) supaRef.removeChannel(ch);
    };
  }, [loadLogs]);

  const unreadCount = useMemo(() => logs.filter((l) => !l.is_read).length, [logs]);

  const tomorrowIso = useMemo(() => {
    const todayIst = getTodayIST();
    const [y, m, dayNum] = todayIst.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1, dayNum + 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }, []);

  const tomorrowBookings = useMemo(
    () => bookings.filter((b) => !b.archived && b.date === tomorrowIso && b.status !== 'Cancelled' && b.status !== 'Rejected'),
    [bookings, tomorrowIso]
  );

  const markRead = async (id) => {
    setLogs((prev) => prev.map((l) => (l.id === id ? { ...l, is_read: true } : l)));
    const supabase = await getSupabase();
    await supabase?.from('notification_logs').update({ is_read: true }).eq('id', id);
  };

  const markAllRead = async () => {
    setLogs((prev) => prev.map((l) => ({ ...l, is_read: true })));
    const supabase = await getSupabase();
    await supabase?.from('notification_logs').update({ is_read: true }).eq('is_read', false);
    showToast('All notifications marked as read.', 'info');
  };

  const handleRetryEmail = async (log) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    setRetryingId(log.id);
    const { data, error } = await supabase.functions.invoke('booking-notify', {
      body: { retryOutboxId: log.id },
    });
    setRetryingId(null);
    await loadLogs();
    if (!error && data?.ok) {
      showToast(`Email sent via Resend (${log.booking_ref || 'outbox'}).`, 'success');
    } else {
      showToast(data?.error || 'Retry failed — use WhatsApp fallback link.', 'error');
    }
  };

  const handleLogWaOpen = async (bookingRef, template, phoneDigits) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    await supabase
      .rpc('log_whatsapp_link_open', {
        p_booking_ref: bookingRef || '',
        p_template: template || 'manual_chat',
        p_recipient_phone: phoneDigits || '',
      })
      .catch(() => {});
    setTimeout(loadLogs, 400);
  };

  return (
    <AdminLayout title="Notifications Center">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Real-Time Notifications &amp; Email Telemetry
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Live delivery tracking from Resend Edge Functions, unread alerts ({unreadCount}), and WhatsApp fallbacks.
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface font-label text-label-sm hover:bg-surface-container"
            >
              Mark All Read ({unreadCount})
            </button>
          )}
        </div>

        {/* Tomorrow Reminder Card */}
        <section className="bg-silk-warm/60 border border-antique-gold/50 rounded-lg p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">
              Tomorrow&apos;s Scheduled Reminders ({tomorrowIso})
            </h2>
            <span className="font-mono text-label-md text-primary tabular-nums">{tomorrowBookings.length} due</span>
          </div>
          {tomorrowBookings.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-muted">No appointments scheduled for tomorrow.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tomorrowBookings.map((b) => {
                const digits = `${b.cc || '+91'}${b.phone || ''}`.replace(/\D/g, '');
                const tpl =
                  contentBlocks.whatsapp_templates?.appointment_reminder ||
                  DEFAULT_WHATSAPP_TEMPLATES.appointment_reminder;
                const msg = formatWaTemplate(tpl, {
                  name: b.name,
                  ref: b.ref,
                  date: b.date,
                  time: b.time ? ` at ${b.time}` : '',
                  service: b.service,
                });
                const waUrl = buildWaUrl(digits, msg);
                return (
                  <div key={b.ref} className="bg-surface border border-outline rounded p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-mono text-label-md text-primary tabular-nums block">{b.ref}</span>
                      <span className="font-body text-body-sm text-on-surface truncate block">{b.name} · {b.service}</span>
                    </div>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleLogWaOpen(b.ref, 'appointment_reminder', digits)}
                      className="min-h-[44px] px-3.5 rounded bg-success text-on-success font-label text-label-sm inline-flex items-center shrink-0"
                    >
                      WhatsApp Reminder
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {loadErr && (
          <div role="alert" className="bg-error-container border border-error rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="font-body text-body-sm text-on-error-container">{loadErr}</span>
            <button
              type="button"
              onClick={loadLogs}
              className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-sm"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <SkeletonLoader rows={5} />
        ) : logs.length === 0 ? (
          <div className="bg-surface border border-outline rounded-lg p-10 text-center text-on-surface-muted">
            No notification logs recorded yet. New bookings, status emails, and WhatsApp links log here automatically.
          </div>
        ) : (
          <>
          <div className="hidden md:block bg-surface border border-outline rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container border-b border-outline">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Time</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Event</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Ref / Recipient</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Delivery Status</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {logs.map((log) => {
                  const match = log.booking_ref ? bookings.find((b) => b.ref === log.booking_ref) : null;
                  const cleanDigits = match ? `${match.cc || '+91'}${match.phone || ''}`.replace(/\D/g, '') : '';
                  return (
                    <tr key={log.id} className={!log.is_read ? 'bg-gold-container/20' : 'hover:bg-surface-container-low'}>
                      <td className="px-4 py-3 font-mono text-[12px] text-on-surface-muted tabular-nums whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 font-label text-label-sm">
                        {log.event_type}
                        {!log.is_read && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-primary" title="Unread" />}
                      </td>
                      <td className="px-4 py-3 text-body-sm">
                        {log.booking_ref && (
                          <Link to={`/admin/booking-details?ref=${encodeURIComponent(log.booking_ref)}`} className="font-mono text-primary underline inline-flex items-center min-h-[44px] -my-2 tabular-nums">
                            {log.booking_ref}
                          </Link>
                        )}
                        <span className="block font-mono text-[12px] text-on-surface-muted">{log.recipient_email || '-'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full font-label text-[11px] uppercase ${STATUS_PILL[log.status] || STATUS_PILL.pending}`}>
                          {STATUS_LABEL[log.status] || log.status}
                        </span>
                        <span className="block font-mono text-[11px] text-on-surface-muted mt-1">
                          Attempt {log.attempt_count || 1}/{log.max_attempts || 3}
                          {log.provider_message_id ? ` · ${log.provider_message_id.slice(0, 12)}` : ''}
                        </span>
                        {log.error_message && (
                          <span className="block text-[11px] text-error mt-0.5 max-w-xs truncate" title={log.error_message}>
                            {log.error_message}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 flex flex-wrap items-center gap-2">
                        {!log.is_read && (
                          <button type="button" onClick={() => markRead(log.id)} className="min-h-[44px] px-2 text-label-sm font-label text-primary hover:underline">
                            Mark Read
                          </button>
                        )}
                        {(log.status === 'failed' || log.status === 'queued') && log.channel === 'email' && (
                          <button
                            type="button"
                            disabled={retryingId === log.id}
                            onClick={() => handleRetryEmail(log)}
                            className="min-h-[44px] px-3 rounded border border-outline-strong text-label-sm font-label text-primary"
                          >
                            {retryingId === log.id ? 'Retrying...' : 'Retry Email'}
                          </button>
                        )}
                        {cleanDigits && (
                          <a
                            href={`https://wa.me/${cleanDigits}?text=${encodeURIComponent(`Hello ${match.name}, regarding your booking ${match.ref}.`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => handleLogWaOpen(match.ref, 'outbox_fallback', cleanDigits)}
                            className="min-h-[44px] px-2 inline-flex items-center text-label-sm font-label text-success hover:underline"
                          >
                            WhatsApp
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden flex flex-col gap-3">
            {logs.map((log) => {
              const match = log.booking_ref ? bookings.find((b) => b.ref === log.booking_ref) : null;
              const cleanDigits = match ? `${match.cc || '+91'}${match.phone || ''}`.replace(/\D/g, '') : '';
              return (
                <article key={log.id} className={`rounded-lg border p-4 flex flex-col gap-2.5 ${!log.is_read ? 'border-antique-gold bg-gold-container/15' : 'border-outline bg-surface'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-on-surface">{log.event_type}</span>
                    <span className={`px-2.5 py-0.5 rounded-full font-label text-[10px] uppercase ${STATUS_PILL[log.status] || STATUS_PILL.pending}`}>
                      {STATUS_LABEL[log.status] || log.status}
                    </span>
                  </div>
                  <p className="font-mono text-[12px] text-on-surface-muted tabular-nums">
                    {new Date(log.created_at).toLocaleString('en-IN')}
                    {log.recipient_email ? ` · ${log.recipient_email}` : ''}
                  </p>
                  {log.error_message && <p className="text-[11px] text-error">{log.error_message}</p>}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline">
                    {log.booking_ref && (
                      <Link to={`/admin/booking-details?ref=${encodeURIComponent(log.booking_ref)}`} className="min-h-[44px] px-3 rounded border border-outline-strong font-mono text-label-sm text-primary inline-flex items-center">
                        {log.booking_ref}
                      </Link>
                    )}
                    {!log.is_read && (
                      <button type="button" onClick={() => markRead(log.id)} className="min-h-[44px] px-3 rounded border border-outline font-label text-label-sm text-primary">
                        Mark Read
                      </button>
                    )}
                    {(log.status === 'failed' || log.status === 'queued') && log.channel === 'email' && (
                      <button
                        type="button"
                        disabled={retryingId === log.id}
                        onClick={() => handleRetryEmail(log)}
                        className="min-h-[44px] px-3 rounded bg-primary text-on-primary font-label text-label-sm"
                      >
                        {retryingId === log.id ? 'Retrying...' : 'Retry Email'}
                      </button>
                    )}
                    {cleanDigits && (
                      <a
                        href={`https://wa.me/${cleanDigits}?text=${encodeURIComponent(`Hello ${match.name}, regarding your booking ${match.ref}.`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleLogWaOpen(match.ref, 'outbox_fallback', cleanDigits)}
                        className="min-h-[44px] px-3 rounded bg-success text-on-success font-label text-label-sm inline-flex items-center"
                      >
                        WhatsApp
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
