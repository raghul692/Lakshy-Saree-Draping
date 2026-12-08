import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { getSupabase, hasStoredSupabaseSession, isSupabaseConfigured, publicRestSelect } from '../lib/supabaseClient';
import { logAdminAction } from '../lib/auditLogger';

const ReviewsContext = createContext(null);

export function ReviewsProvider({ children }) {
  const [reviews, setReviews] = useState([]);
  const [helpfulIds, setHelpfulIds] = useState(() => {
    try {
      const raw = localStorage.getItem('lsd_helpful_reviews');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const loadReviews = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    try {
      const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
      if (isAdminPath || hasStoredSupabaseSession()) {
        const supabase = await getSupabase();
        if (!supabase) return;
        const { data, error } = await supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && Array.isArray(data)) {
          setReviews(data);
        }
        return;
      }

      const { data, error } = await publicRestSelect('reviews', 'select=*&order=created_at.desc');
      if (!error && Array.isArray(data)) {
        setReviews(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    let channel = null;
    let supaRef = null;
    let authSub = null;

    loadReviews();

    const attachRealtime = async () => {
      const supabase = await getSupabase();
      if (!active || !supabase) return;
      supaRef = supabase;
      channel = supabase
        .channel('public:reviews')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'reviews' },
          (payload) => {
            if (!active) return;
            if (payload.eventType === 'INSERT' && payload.new) {
              setReviews((prev) =>
                prev.some((r) => r.id === payload.new.id) ? prev : [payload.new, ...prev]
              );
            } else if (payload.eventType === 'UPDATE' && payload.new) {
              setReviews((prev) => prev.map((r) => (r.id === payload.new.id ? payload.new : r)));
            } else if (payload.eventType === 'DELETE' && payload.old) {
              setReviews((prev) => prev.filter((r) => r.id !== payload.old.id));
            }
          }
        )
        .subscribe();

      const authRes = supabase.auth.onAuthStateChange(() => {
        loadReviews();
      });
      authSub = authRes?.data?.subscription;
    };

    const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
    if (isAdminPath || hasStoredSupabaseSession()) {
      attachRealtime();
    }

    return () => {
      active = false;
      authSub?.unsubscribe?.();
      if (supaRef && channel) supaRef.removeChannel(channel);
    };
  }, [loadReviews]);

  const visibleReviews = useMemo(
    () =>
      reviews
        .filter((r) => !r.is_hidden && (!r.status || r.status === 'Approved'))
        .sort((a, b) => Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured))),
    [reviews]
  );

  const stats = useMemo(() => {
    const total = visibleReviews.length;
    const sum = visibleReviews.reduce((acc, r) => acc + Number(r.rating || 5), 0);
    const avg = total > 0 ? (sum / total).toFixed(1) : '0.0';
    const verifiedCount = visibleReviews.filter((r) => r.verified_booking).length;
    const breakdown = [5, 4, 3, 2, 1].map((star) => {
      const count = visibleReviews.filter((r) => Number(r.rating) === star).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return { star, count, pct };
    });
    return { total, avg, verifiedCount, breakdown };
  }, [visibleReviews]);

  const addReview = useCallback(async (payload) => {
    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Reviews database is unavailable right now.');
    }

    const cleanRef = (payload.booking_ref || '').trim().toUpperCase();
    let verifiedBooking = false;
    if (cleanRef) {
      const { data: exists } = await supabase.rpc('verify_booking_ref_exists', { p_ref: cleanRef });
      verifiedBooking = Boolean(exists);
    }

    const insertPayload = {
      name: payload.name.trim(),
      occasion_city: payload.occasion_city.trim(),
      service_type: payload.service_type,
      booking_ref: cleanRef,
      verified_booking: verifiedBooking,
      rating: Number(payload.rating),
      headline: payload.headline.trim(),
      review_text: payload.review_text.trim(),
      helpful_count: 0,
      is_hidden: false,
      is_featured: false,
      owner_reply: '',
    };

    const { data, error } = await supabase
      .from('reviews')
      .insert([insertPayload])
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Could not publish review');
    }

    setReviews((prev) => (prev.some((r) => r.id === data.id) ? prev : [data, ...prev]));
    return data;
  }, []);

  const toggleHelpful = useCallback(
    async (id) => {
      const already = helpfulIds.includes(id);
      const delta = already ? -1 : 1;

      setHelpfulIds((prev) => {
        const next = already ? prev.filter((x) => x !== id) : [...prev, id];
        try { localStorage.setItem('lsd_helpful_reviews', JSON.stringify(next)); } catch {}
        return next;
      });

      setReviews((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, helpful_count: Math.max(0, Number(r.helpful_count || 0) + delta) } : r
        )
      );

      if (isSupabaseConfigured) {
        const supabase = await getSupabase();
        await supabase?.rpc('increment_review_helpful', {
          p_review_id: id,
          p_delta: delta,
        });
      }
    },
    [helpfulIds]
  );

  const mutateReview = useCallback(
    async (id, patch, auditMeta) => {
      const supabase = await getSupabase();
      if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Database unavailable' };
      const prevRow = reviews.find((r) => r.id === id) || null;
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

      const { data, error } = await supabase
        .from('reviews')
        .update(patch)
        .eq('id', id)
        .select()
        .single();

      if (error || !data) {
        if (prevRow) setReviews((prev) => prev.map((r) => (r.id === id ? prevRow : r)));
        return { ok: false, error: error?.message || 'Review update failed' };
      }

      setReviews((prev) => prev.map((r) => (r.id === id ? data : r)));
      if (auditMeta) {
        await logAdminAction({
          action: auditMeta.action,
          targetType: 'reviews',
          targetId: id,
          summary: auditMeta.summary,
          beforeData: auditMeta.beforeData,
          afterData: patch,
        });
      }
      return { ok: true, review: data };
    },
    [reviews]
  );

  const toggleHideReview = useCallback(
    (id, nextHidden, reason = '') =>
      mutateReview(
        id,
        {
          is_hidden: nextHidden,
          status: nextHidden ? 'Hidden' : 'Approved',
          moderation_reason: reason || (nextHidden ? 'Hidden by owner' : 'Approved by owner'),
          moderated_at: new Date().toISOString(),
        },
        {
          action: nextHidden ? 'REVIEW_HIDDEN' : 'REVIEW_RESTORED',
          summary: `${nextHidden ? 'Hid' : 'Approved'} review ${id}${reason ? ` (${reason})` : ''}`,
        }
      ),
    [mutateReview]
  );

  const moderateReview = useCallback(
    (id, status, reason = '') =>
      mutateReview(
        id,
        {
          status,
          is_hidden: status !== 'Approved',
          moderation_reason: reason,
          moderated_at: new Date().toISOString(),
        },
        {
          action: `REVIEW_${String(status).toUpperCase()}`,
          summary: `Moderated review ${id} -> ${status}${reason ? `: ${reason}` : ''}`,
        }
      ),
    [mutateReview]
  );

  const toggleFeaturedReview = useCallback(
    (id, nextFeatured) =>
      mutateReview(
        id,
        { is_featured: nextFeatured },
        {
          action: 'REVIEW_FEATURED_TOGGLED',
          summary: `${nextFeatured ? 'Featured' : 'Unfeatured'} review ${id}`,
        }
      ),
    [mutateReview]
  );

  const postOwnerReply = useCallback(
    (id, replyText) =>
      mutateReview(
        id,
        {
          owner_reply: replyText.trim(),
          owner_replied_at: replyText.trim() ? new Date().toISOString() : null,
        },
        {
          action: 'REVIEW_REPLIED',
          summary: replyText.trim()
            ? `Posted owner reply on review ${id}`
            : `Cleared owner reply on review ${id}`,
        }
      ),
    [mutateReview]
  );

  const verifyBookingRefOnReview = useCallback(
    async (id, bookingRef) => {
      const cleanRef = String(bookingRef || '').trim().toUpperCase();
      const supabase = isSupabaseConfigured ? await getSupabase() : null;
      if (!cleanRef || !supabase) return { ok: false, error: 'Enter a booking reference' };
      const { data: exists } = await supabase.rpc('verify_booking_ref_exists', { p_ref: cleanRef });
      if (!exists) {
        return { ok: false, error: `No booking matching ${cleanRef} found in Supabase.` };
      }
      return mutateReview(
        id,
        { booking_ref: cleanRef, verified_booking: true },
        {
          action: 'REVIEW_VERIFIED',
          summary: `Verified booking ref ${cleanRef} on review ${id}`,
        }
      );
    },
    [mutateReview]
  );

  const deleteReview = useCallback(
    async (id) => {
      const supabase = isSupabaseConfigured ? await getSupabase() : null;
      if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Database unavailable' };
      const prevRow = reviews.find((r) => r.id === id) || null;
      setReviews((prev) => prev.filter((r) => r.id !== id));

      const { error } = await supabase.from('reviews').delete().eq('id', id);
      if (error) {
        if (prevRow) setReviews((prev) => [prevRow, ...prev]);
        return { ok: false, error: error.message };
      }
      await logAdminAction({
        action: 'REVIEW_DELETED',
        targetType: 'reviews',
        targetId: id,
        summary: `Deleted review by ${prevRow?.name || id}`,
        beforeData: prevRow,
      });
      return { ok: true };
    },
    [reviews]
  );

  return (
    <ReviewsContext.Provider
      value={{
        reviews,
        visibleReviews,
        helpfulIds,
        stats,
        loading,
        isLiveBackend: isSupabaseConfigured,
        loadReviews,
        addReview,
        toggleHelpful,
        toggleHideReview,
        moderateReview,
        toggleFeaturedReview,
        postOwnerReply,
        verifyBookingRefOnReview,
        deleteReview,
      }}
    >
      {children}
    </ReviewsContext.Provider>
  );
}

export function useReviews() {
  const ctx = useContext(ReviewsContext);
  if (!ctx) throw new Error('useReviews must be used within ReviewsProvider');
  return ctx;
}
