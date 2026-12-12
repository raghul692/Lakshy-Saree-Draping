import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { trackEvent, trackFirstPartyEvent } from '../lib/analytics';
import { getSupabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAdminAuth } from './AdminAuthContext';
import { useSiteConfig } from './SiteConfigContext';
import { logAdminAction } from '../lib/auditLogger';
import { parseInrAmount } from '../lib/validation';
import { buildWaUrl, DEFAULT_WHATSAPP_TEMPLATES, formatWaTemplate } from '../lib/whatsappTemplates';

const KEYS = {
  PP_DRAFT: 'lsd_pp_draft',
  DR_DRAFT: 'lsd_dr_draft',
  LAST_BOOKING: 'lsd_last_booking',
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

function mapDbRowToBooking(row) {
  if (!row) return null;
  const quotedNum = parseInrAmount(row.quoted_amount);
  const advanceNum = parseInrAmount(row.advance_amount);
  return {
    ...(row.details || {}),
    id: row.id,
    ref: row.ref,
    service: row.service,
    serviceMode: row.service_mode,
    name: row.name,
    cc: row.cc,
    phone: row.phone,
    email: row.email,
    contactMethod: row.contact_method,
    date: row.date,
    time: row.time,
    qtyLabel: row.qty_label,
    extra: row.extra,
    submittedAt: row.submitted_at,
    status: row.status,
    paymentStatus: row.payment_status,
    quotedAmount: row.quoted_amount || '',
    advanceAmount: row.advance_amount || '',
    balanceDue: typeof row.balance_due === 'number' ? row.balance_due : Math.max(0, quotedNum - advanceNum),
    archived: Boolean(row.archived),
    assignedArtist: row.assigned_artist || '',
    version: typeof row.version === 'number' ? row.version : 1,
    timeline: Array.isArray(row.timeline) ? row.timeline : [],
    source: row.source || 'website',
    updatedAt: row.updated_at || row.created_at,
  };
}

const BookingContext = createContext(null);

export function BookingProvider({ children }) {
  const { session, twoFaVerified, isOwner } = useAdminAuth();
  const { contentBlocks } = useSiteConfig();
  const [ppDraft, setPpDraft] = useState(() => readJson(KEYS.PP_DRAFT, {}));
  const [drDraft, setDrDraft] = useState(() => readJson(KEYS.DR_DRAFT, {}));
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingsError, setBookingsError] = useState('');
  const [lastBooking, setLastBooking] = useState(() => readJson(KEYS.LAST_BOOKING, null));

  const fetchAdminBookings = useCallback(async () => {
    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase || !session || !twoFaVerified || !isOwner) return;
    setLoadingBookings(true);
    setBookingsError('');
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        setBookingsError(error.message || 'Unable to load booking records.');
      } else if (Array.isArray(data)) {
        setBookings(data.map(mapDbRowToBooking).filter(Boolean));
      }
    } catch (err) {
      setBookingsError(err?.message || 'Unable to load booking records.');
    } finally {
      setLoadingBookings(false);
    }
  }, [session, twoFaVerified, isOwner]);

  // Clear privileged booking list on logout/unverified/non-owner + subscribe & fallback poll when owner verified
  useEffect(() => {
    if (!isSupabaseConfigured || !session || !twoFaVerified || !isOwner) {
      setBookings([]);
      return undefined;
    }

    fetchAdminBookings();

    let active = true;
    let channel = null;
    let supaRef = null;
    (async () => {
      const supabase = await getSupabase();
      if (!active || !supabase) return;
      supaRef = supabase;
      channel = supabase
        .channel('admin:bookings_realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'bookings' },
          (payload) => {
            if (payload.eventType === 'INSERT' && payload.new) {
              const rec = mapDbRowToBooking(payload.new);
              setBookings((prev) => (prev.some((b) => b.ref === rec.ref) ? prev : [rec, ...prev]));
            } else if (payload.eventType === 'UPDATE' && payload.new) {
              const rec = mapDbRowToBooking(payload.new);
              setBookings((prev) => prev.map((b) => (b.ref === rec.ref ? rec : b)));
            } else if (payload.eventType === 'DELETE' && payload.old) {
              setBookings((prev) => prev.filter((b) => b.id !== payload.old.id));
            }
          }
        )
        .subscribe();
    })();

    const onWake = () => {
      if (document.visibilityState === 'visible') fetchAdminBookings();
    };
    window.addEventListener('visibilitychange', onWake);
    window.addEventListener('online', fetchAdminBookings);
    const pollId = setInterval(fetchAdminBookings, 45000);

    return () => {
      active = false;
      window.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('online', fetchAdminBookings);
      clearInterval(pollId);
      if (supaRef && channel) supaRef.removeChannel(channel);
    };
  }, [session, twoFaVerified, isOwner, fetchAdminBookings]);

  const savePrePleatingDraft = useCallback((patch) => {
    setPpDraft((prev) => {
      const next = { ...prev, ...patch };
      writeJson(KEYS.PP_DRAFT, next);
      return next;
    });
  }, []);

  const clearPrePleatingDraft = useCallback(() => {
    setPpDraft({});
    try { localStorage.removeItem(KEYS.PP_DRAFT); } catch {}
  }, []);

  const saveDrapingDraft = useCallback((patch) => {
    setDrDraft((prev) => {
      const next = { ...prev, ...patch };
      writeJson(KEYS.DR_DRAFT, next);
      return next;
    });
  }, []);

  const clearDrapingDraft = useCallback(() => {
    setDrDraft({});
    try { localStorage.removeItem(KEYS.DR_DRAFT); } catch {}
  }, []);

  const generateUniqueRef = () => {
    const existing = new Set(bookings.map((b) => b.ref));
    let ref;
    do {
      const num = Math.floor(110 + Math.random() * 8890);
      ref = `LSD-2026-${String(num).padStart(4, '0')}`;
    } while (existing.has(ref));
    return ref;
  };

  const formatNowLabel = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const submitBooking = useCallback(async (payload) => {
    const ref = generateUniqueRef();
    const submittedAt = formatNowLabel();
    const initialTimeline = [
      {
        title: 'Request Submitted',
        desc: 'Submitted online · Status set to New',
        time: submittedAt,
      },
    ];
    const { turnstileToken = '', honeypot = '', idempotencyKey = '', ...cleanPayload } = payload || {};
    const record = {
      ref,
      status: 'New',
      paymentStatus: 'Unpaid',
      archived: false,
      assignedArtist: '',
      submittedAt,
      timeline: initialTimeline,
      source: 'website',
      ...cleanPayload,
    };

    const resolvedMode =
      record.serviceMode ||
      (String(record.service || '').toLowerCase().includes('drap') ? 'draping' : 'pre-pleating');

    if (isSupabaseConfigured) {
      const supabase = await getSupabase();
        if (!supabase) {
          throw new Error('Unable to connect to booking service right now. Please try again.');
        }
        const edgePayload = {
          ref: record.ref,
          service: record.service || 'Saree Service',
          serviceMode: resolvedMode,
          name: record.name || 'Customer',
          cc: record.cc || '+91',
          phone: record.phone || '',
          email: record.email || '',
          contactMethod: record.contactMethod || 'WhatsApp',
          date: record.date || '',
          time: record.time || '',
          qtyLabel: record.qtyLabel || '',
          extra: record.extra || '',
          submittedAt,
          turnstileToken,
          honeypot,
          idempotencyKey:
            idempotencyKey ||
            (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : ''),
          details: cleanPayload,
        };

        try {
          const { data: fnData, error: fnErr } = await supabase.functions.invoke('booking-submit', {
            body: edgePayload,
          });
          if (!fnErr && fnData?.ok) {
            if (fnData.ref) record.ref = fnData.ref;
          } else {
            let errBody = fnData;
            if (!errBody && fnErr?.context && typeof fnErr.context.json === 'function') {
              errBody = await fnErr.context.json().catch(() => null);
            }
            const httpStatus = fnErr?.context?.status || 0;
            const errMsg =
              errBody?.error ||
              (httpStatus >= 500
                ? 'Our booking server hit a temporary error. Your details are saved locally; please try again shortly.'
                : httpStatus
                ? `Booking submission could not be completed (HTTP ${httpStatus}).`
                : 'Unable to reach our booking server. Check your connection and try again.');
            const submitErr = new Error(errMsg);
            submitErr.status = httpStatus;
            submitErr.code =
              errBody?.code ||
              (httpStatus === 409 ? 'SLOT_CONFLICT' : httpStatus === 429 ? 'RATE_LIMITED' : 'SUBMIT_FAILED');
            if (errBody?.retryAfterSeconds) {
              submitErr.retryAfterSeconds = Number(errBody.retryAfterSeconds);
            }
            trackFirstPartyEvent(
              'booking_failed',
              { mode: resolvedMode, source: httpStatus ? `http_${httpStatus}` : 'network_error' },
              resolvedMode
            );
            throw submitErr;
          }
        } catch (err) {
          if (err?.status || err?.code) {
            throw err;
          }
          trackFirstPartyEvent('booking_failed', { mode: resolvedMode, source: 'network_error' }, resolvedMode);
          const netErr = new Error('Unable to reach our booking server right now. Your draft is saved locally.');
          netErr.status = 0;
          netErr.code = 'NETWORK_ERROR';
          throw netErr;
        }
      }

    writeJson(KEYS.LAST_BOOKING, record);
    setLastBooking(record);
    trackEvent('booking_submitted', {
      mode: resolvedMode,
      service_slug: resolvedMode,
    });
    return record;
  }, [bookings]);

  const createManualBooking = useCallback(
    async (payload, { sendEmail = false } = {}) => {
      const supabase = await getSupabase();
      if (!isSupabaseConfigured || !supabase) {
        return { ok: false, error: 'Supabase is not configured' };
      }
      const ref = generateUniqueRef();
      const submittedAt = formatNowLabel();
      const timeline = [
        {
          title: 'Manual Booking Logged',
          desc: `Created in Admin (${payload.source || 'phone'}) · Initial status: ${payload.status || 'Confirmed'}`,
          time: submittedAt,
        },
      ];
      const dbPayload = {
        ref,
        service: payload.service || 'Saree Pre-Pleating',
        service_mode: payload.serviceMode || 'pre-pleating',
        name: payload.name.trim(),
        cc: payload.cc || '+91',
        phone: payload.phone.trim(),
        email: (payload.email || '').trim(),
        contact_method: payload.contactMethod || 'WhatsApp',
        date: payload.date || '',
        time: payload.time || '',
        qty_label: payload.qtyLabel || '',
        extra: payload.extra || '',
        submitted_at: submittedAt,
        status: payload.status || 'Confirmed',
        payment_status: payload.paymentStatus || 'Unpaid',
        quoted_amount: payload.quotedAmount ? String(payload.quotedAmount) : '',
        advance_amount: payload.advanceAmount ? String(payload.advanceAmount) : '',
        archived: false,
        timeline,
        source: payload.source || 'phone',
        details: payload.details || {},
      };

      const { data, error } = await supabase.from('bookings').insert([dbPayload]).select().single();
      if (error || !data) {
        return { ok: false, error: error?.message || 'Failed to create booking' };
      }

      const mapped = mapDbRowToBooking(data);
      setBookings((prev) => [mapped, ...prev.filter((b) => b.ref !== mapped.ref)]);

      await logAdminAction({
        action: 'BOOKING_CREATED_MANUAL',
        targetType: 'bookings',
        targetId: ref,
        summary: `Created ${dbPayload.source} booking ${ref} for ${dbPayload.name} (${dbPayload.service})`,
        afterData: dbPayload,
      });

      if (sendEmail && dbPayload.email) {
        await supabase.functions
          .invoke('booking-notify', {
            body: {
              type: 'status_update',
              ref,
              name: dbPayload.name,
              email: dbPayload.email,
              service: dbPayload.service,
              date: dbPayload.date,
              newStatus: dbPayload.status,
            },
          })
          .catch(() => {});
      }

      return { ok: true, booking: mapped };
    },
    [bookings]
  );

  const mutateBooking = useCallback(
    async (ref, patch, dbFields, auditMeta) => {
      const supabase = await getSupabase();
      if (!ref || !isSupabaseConfigured || !supabase) {
        return { ok: false, error: 'Database connection unavailable' };
      }

      const prevBooking = bookings.find((b) => b.ref === ref) || null;
      const nextTimeline = auditMeta?.timelineEvent
        ? [auditMeta.timelineEvent, ...(prevBooking?.timeline || [])]
        : prevBooking?.timeline || [];

      const optimisticPatch = {
        ...patch,
        timeline: nextTimeline,
      };

      setBookings((prev) =>
        prev.map((b) => (b.ref === ref ? { ...b, ...optimisticPatch } : b))
      );

      const hasVersion = typeof prevBooking?.version === 'number';
      const nextVersion = hasVersion ? prevBooking.version + 1 : 2;
      const updateBody = { ...dbFields, timeline: nextTimeline, version: nextVersion };

      let query = supabase.from('bookings').update(updateBody).eq('ref', ref);
      if (hasVersion) {
        query = query.eq('version', prevBooking.version);
      }

      const { data, error } = await query.select().maybeSingle();

      if (error || !data) {
        // Rollback optimistic update on failure or optimistic lock conflict
        if (prevBooking) {
          setBookings((prev) => prev.map((b) => (b.ref === ref ? prevBooking : b)));
        }
        return {
          ok: false,
          error:
            error?.message ||
            'This booking was modified in another session. Refresh to load the latest state.',
        };
      }

      const synced = mapDbRowToBooking(data);
      setBookings((prev) => prev.map((b) => (b.ref === ref ? synced : b)));

      if (auditMeta) {
        await logAdminAction({
          action: auditMeta.action,
          targetType: 'bookings',
          targetId: ref,
          summary: auditMeta.summary,
          beforeData: auditMeta.beforeData,
          afterData: auditMeta.afterData,
        });
      }

      return { ok: true, booking: synced };
    },
    [bookings]
  );

  const updateBookingStatus = useCallback(
    async (ref, status, { notifyCustomer = false, reason = '' } = {}) => {
      const target = bookings.find((b) => b.ref === ref);
      const supabase = isSupabaseConfigured ? await getSupabase() : null;
      if (!ref || !supabase) {
        return { ok: false, error: 'Database connection unavailable' };
      }

      const { data, error } = await supabase.rpc('transition_booking_status', {
        p_ref: ref,
        p_target_status: status,
        p_reason: reason || '',
        p_expected_version: typeof target?.version === 'number' ? target.version : null,
      });

      if (error) {
        return { ok: false, error: error.message || 'Status transition failed' };
      }
      if (!data?.ok) {
        return {
          ok: false,
          error: data?.error || 'Transition rejected by server',
          stale: Boolean(data?.stale),
        };
      }

      await fetchAdminBookings();

      let notifyResult = null;
      if (notifyCustomer && target?.email) {
        const { data: fnData } = await supabase.functions
          .invoke('booking-notify', {
            body: {
              type: 'status_update',
              ref,
              name: target.name,
              email: target.email,
              service: target.service,
              date: target.date,
              newStatus: status,
              idempotencyKey: `status_${ref}_${status}_${data.version || Date.now()}`,
            },
          })
          .catch(() => ({ data: { ok: false, error: 'Edge function unreachable' } }));
        notifyResult = fnData || null;
      }

      return { ok: true, booking: target ? { ...target, status, version: data.version } : null, notifyResult };
    },
    [bookings, fetchAdminBookings]
  );

  const confirmBookingAtomic = useCallback(
    async (ref, overrideReason = '', { notifyCustomer = false } = {}) => {
      const target = bookings.find((b) => b.ref === ref);
      const supabase = isSupabaseConfigured ? await getSupabase() : null;
      if (!ref || !supabase) {
        return { ok: false, error: 'Database connection unavailable' };
      }

      const { data, error } = await supabase.rpc('confirm_booking_atomic', {
        p_booking_ref: ref,
        p_override_reason: overrideReason || null,
      });

      if (error) {
        return { ok: false, error: error.message || 'Atomic confirmation failed' };
      }
      if (!data?.ok) {
        return {
          ok: false,
          conflict: Boolean(data?.conflict),
          conflicts: data?.conflicts || [],
          error: data?.error || 'Schedule conflict prevented confirmation',
        };
      }

      await fetchAdminBookings();

      let notifyResult = null;
      if (notifyCustomer && target?.email) {
        const { data: fnData } = await supabase.functions
          .invoke('booking-notify', {
            body: {
              type: 'status_update',
              ref,
              name: target.name,
              email: target.email,
              service: target.service,
              date: target.date,
              newStatus: 'Confirmed',
              idempotencyKey: `confirm_${ref}_${data.version || Date.now()}`,
            },
          })
          .catch(() => ({ data: { ok: false, error: 'Edge function unreachable' } }));
        notifyResult = fnData || null;
      }

      return { ok: true, ...data, notifyResult };
    },
    [bookings, fetchAdminBookings]
  );

  const updatePaymentStatus = useCallback(
    async (ref, paymentStatus, quotedAmount = '', advanceAmount = '') => {
      const target = bookings.find((b) => b.ref === ref);
      const quotedNum = parseInrAmount(quotedAmount);
      const advanceNum = parseInrAmount(advanceAmount);
      const balanceDue = Math.max(0, quotedNum - advanceNum);
      const time = formatNowLabel();

      return mutateBooking(
        ref,
        {
          paymentStatus,
          quotedAmount: String(quotedAmount ?? ''),
          advanceAmount: String(advanceAmount ?? ''),
          balanceDue,
        },
        {
          payment_status: paymentStatus,
          quoted_amount: String(quotedAmount ?? ''),
          advance_amount: String(advanceAmount ?? ''),
        },
        {
          action: 'BOOKING_PAYMENT_UPDATED',
          summary: `Payment ${ref}: ${paymentStatus} (Quoted ₹${quotedNum}, Advance ₹${advanceNum}, Balance ₹${balanceDue})`,
          beforeData: {
            paymentStatus: target?.paymentStatus,
            quotedAmount: target?.quotedAmount,
            advanceAmount: target?.advanceAmount,
          },
          afterData: { paymentStatus, quotedAmount, advanceAmount, balanceDue },
          timelineEvent: {
            title: `Payment: ${paymentStatus}`,
            desc: `Quoted ₹${quotedNum.toLocaleString('en-IN')} · Advance ₹${advanceNum.toLocaleString('en-IN')} · Balance ₹${balanceDue.toLocaleString('en-IN')}`,
            time,
          },
        }
      );
    },
    [bookings, mutateBooking]
  );

  const updateBookingDetails = useCallback(
    async (ref, { date, timeSlot, extra, detailsPatch, reason }) => {
      const target = bookings.find((b) => b.ref === ref);
      const mergedDetails = { ...(target || {}), ...(detailsPatch || {}) };
      delete mergedDetails.id;
      delete mergedDetails.timeline;
      const time = formatNowLabel();

      return mutateBooking(
        ref,
        {
          date,
          time: timeSlot,
          extra,
          ...detailsPatch,
        },
        {
          date,
          time: timeSlot,
          extra,
          details: mergedDetails,
        },
        {
          action: 'BOOKING_EDITED',
          summary: `Edited ${ref} (${reason})`,
          beforeData: { date: target?.date, time: target?.time, extra: target?.extra },
          afterData: { date, time: timeSlot, extra, reason },
          timelineEvent: {
            title: 'Details Modified by Admin',
            desc: reason,
            time,
          },
        }
      );
    },
    [bookings, mutateBooking]
  );

  const archiveBooking = useCallback(
    async (ref, archived = true) => {
      const target = bookings.find((b) => b.ref === ref);
      const time = formatNowLabel();
      return mutateBooking(
        ref,
        { archived },
        { archived },
        {
          action: archived ? 'BOOKING_ARCHIVED' : 'BOOKING_RESTORED',
          summary: `${archived ? 'Archived' : 'Restored'} booking ${ref} (${target?.name || ''})`,
          beforeData: { archived: target?.archived },
          afterData: { archived },
          timelineEvent: {
            title: archived ? 'Record Archived' : 'Record Restored',
            desc: archived ? 'Moved to Archived Records' : 'Restored to active Bookings',
            time,
          },
        }
      );
    },
    [bookings, mutateBooking]
  );

  const bulkMutateBookings = useCallback(
    async (refs, { status, archived } = {}) => {
      if (!Array.isArray(refs) || refs.length === 0) return { ok: false, error: 'No bookings selected' };
      const supabase = await getSupabase();
      if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Database connection unavailable' };

      const dbPatch = {};
      if (status !== undefined) dbPatch.status = status;
      if (archived !== undefined) dbPatch.archived = Boolean(archived);
      if (Object.keys(dbPatch).length === 0) return { ok: false, error: 'Nothing to update' };

      const previous = bookings;
      const refSet = new Set(refs);
      setBookings((prev) => prev.map((b) => (refSet.has(b.ref) ? { ...b, ...dbPatch } : b)));

      // Route bulk status transitions through the state-machine RPC for transition & audit integrity
      if (status !== undefined) {
        let updatedCount = 0;
        const errors = [];

        for (const r of refs) {
          const prevItem = previous.find((b) => b.ref === r);
          const { data: rpcData, error: rpcErr } = await supabase.rpc('transition_booking_status', {
            p_ref: r,
            p_target_status: status,
            p_reason:
              status === 'Cancelled' || status === 'Rejected'
                ? 'Bulk status update by Owner'
                : 'Bulk status update',
            p_expected_version: typeof prevItem?.version === 'number' ? prevItem.version : null,
          });

          if (rpcErr || !rpcData?.ok) {
            errors.push(`${r}: ${rpcErr?.message || rpcData?.error || 'Transition rejected'}`);
            continue;
          }
          updatedCount += 1;
        }

        if (archived !== undefined && updatedCount > 0) {
          await supabase.from('bookings').update({ archived: Boolean(archived) }).in('ref', refs);
        }

        await fetchAdminBookings();

        if (errors.length > 0 && updatedCount === 0) {
          setBookings(previous);
          return { ok: false, error: errors[0] };
        }
        return {
          ok: errors.length === 0,
          count: updatedCount,
          error: errors.length > 0 ? errors.slice(0, 2).join(' · ') : undefined,
        };
      }

      const { data, error } = await supabase
        .from('bookings')
        .update(dbPatch)
        .in('ref', refs)
        .select();

      if (error || !Array.isArray(data)) {
        setBookings(previous);
        return { ok: false, error: error?.message || 'Batch update failed' };
      }

      const mappedByRef = new Map(data.map((r) => [r.ref, mapDbRowToBooking(r)]));
      setBookings((prev) => prev.map((b) => mappedByRef.get(b.ref) || b));

      await logAdminAction({
        action: archived !== undefined ? (archived ? 'BULK_ARCHIVE' : 'BULK_RESTORE') : 'BULK_STATUS_UPDATE',
        targetType: 'bookings',
        targetId: `${refs.length}-selected`,
        summary: `Bulk updated ${data.length} bookings (${Object.entries(dbPatch)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')})`,
        afterData: { refs, ...dbPatch },
      });

      return { ok: true, count: data.length };
    },
    [bookings, fetchAdminBookings]
  );

  const getBookingByRef = useCallback(
    (ref) => {
      if (!ref) return null;
      return bookings.find((b) => b.ref === ref) || null;
    },
    [bookings]
  );

  const getDateLoad = useCallback(
    (date) => {
      if (!date) return { count: 0, bookings: [] };
      const liveMatches = bookings.filter(
        (b) => !b.archived && b.date === date && b.status !== 'Cancelled' && b.status !== 'Rejected'
      );
      return { count: liveMatches.length, bookings: liveMatches };
    },
    [bookings]
  );

  const buildWhatsAppUrl = useCallback(
    (b, overridePhone = '918946092718') => {
      const tpl =
        contentBlocks?.whatsapp_templates?.booking_confirmation ||
        DEFAULT_WHATSAPP_TEMPLATES.booking_confirmation;
      if (!b) {
        return buildWaUrl(
          overridePhone,
          'Hello Lakshy Saree Draping, I would like to share my booking request.'
        );
      }
      const message = formatWaTemplate(tpl, {
        ref: b.ref || '',
        name: b.name || '',
        phone: `${b.cc || '+91'} ${b.phone || ''}`.trim(),
        service: b.service || '',
        date: b.date || 'To be confirmed',
        details: b.extra || b.qtyLabel || '',
      });
      return buildWaUrl(overridePhone, message);
    },
    [contentBlocks?.whatsapp_templates?.booking_confirmation]
  );

  const assignArtist = useCallback(
    async (ref, artistName) => {
      const target = bookings.find((b) => b.ref === ref);
      const time = formatNowLabel();
      return mutateBooking(
        ref,
        { assignedArtist: artistName },
        { assigned_artist: artistName },
        {
          action: 'BOOKING_ARTIST_ASSIGNED',
          summary: `Assigned ${artistName || 'Unassigned'} to ${ref}`,
          beforeData: { assignedArtist: target?.assignedArtist || '' },
          afterData: { assignedArtist: artistName },
          timelineEvent: {
            title: artistName ? `Artist Assigned: ${artistName}` : 'Artist Unassigned',
            desc: artistName ? `Scheduled with ${artistName}` : 'Artist assignment cleared',
            time,
          },
        }
      );
    },
    [bookings, mutateBooking]
  );

  return (
    <BookingContext.Provider
      value={{
        ppDraft,
        drDraft,
        bookings,
        loadingBookings,
        bookingsError,
        lastBooking,
        fetchAdminBookings,
        savePrePleatingDraft,
        clearPrePleatingDraft,
        saveDrapingDraft,
        clearDrapingDraft,
        submitBooking,
        createManualBooking,
        updateBookingStatus,
        confirmBookingAtomic,
        updatePaymentStatus,
        updateBookingDetails,
        assignArtist,
        archiveBooking,
        bulkMutateBookings,
        getBookingByRef,
        getDateLoad,
        buildWhatsAppUrl,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used within BookingProvider');
  return ctx;
}
