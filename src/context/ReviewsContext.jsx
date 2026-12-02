import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const STORAGE_KEY = 'lsd_reviews';
const HELPFUL_KEY = 'lsd_helpful_reviews';

const SEED_REVIEWS = [
  {
    id: 'rev-1',
    name: 'Priyadharshini S.',
    occasion_city: 'Muhurtham Bride · Chengalpattu',
    service_type: 'Bridal Draping',
    booking_ref: 'LSD-2026-0106',
    verified_booking: true,
    rating: 5,
    headline: 'Crisp Kanjeevaram pleats from 5:30 AM until reception!',
    review_text:
      'Mrs. Poonguzhali arrived right on time for my 5:30 AM Muhurtham. My heavy zari Kanjeevaram stayed comfortable and breathable through the entire wedding ceremony with zero pin marks.',
    helpful_count: 18,
    is_hidden: false,
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 'rev-2',
    name: 'Nandhini R.',
    occasion_city: 'Trousseau Pre-Pleating · Kancheepuram',
    service_type: 'Saree Pre-Pleating',
    booking_ref: 'LSD-2026-0108',
    verified_booking: true,
    rating: 5,
    headline: 'Wore 6 silk sarees in under 3 minutes each while travelling',
    review_text:
      'Got 6 trousseau silk sarees pre-pleated and box-folded before travelling. Every shoulder pallu and waist pleat stayed razor-sharp inside the suitcase with zero crease marks.',
    helpful_count: 14,
    is_hidden: false,
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
  {
    id: 'rev-3',
    name: 'Subhashini K.',
    occasion_city: 'Family & Reception · Chennai',
    service_type: 'Wedding & Event Draping',
    booking_ref: '',
    verified_booking: false,
    rating: 5,
    headline: 'Coordinated 8 family drapes on schedule',
    review_text:
      'Coordinated draping for 8 family members across our engagement and reception. Gentle pin-safe handling on delicate pastel organza and heirloom zari silks.',
    helpful_count: 11,
    is_hidden: false,
    created_at: new Date(Date.now() - 9 * 86400000).toISOString(),
  },
  {
    id: 'rev-4',
    name: 'Aishwarya V.',
    occasion_city: '9-Yard Madisar · Madurantakam',
    service_type: 'Bridal Draping',
    booking_ref: 'LSD-2026-0109',
    verified_booking: true,
    rating: 4,
    headline: 'Authentic Madisar comfort for long morning rituals',
    review_text:
      'Very patient and neat 9-yard Madisar draping. Felt completely secure sitting and standing throughout the rituals without any tightness.',
    helpful_count: 7,
    is_hidden: false,
    created_at: new Date(Date.now() - 14 * 86400000).toISOString(),
  },
];

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota errors
  }
}

const ReviewsContext = createContext(null);

export function ReviewsProvider({ children }) {
  const [reviews, setReviews] = useState(() => readLocal(STORAGE_KEY, SEED_REVIEWS));
  const [helpfulIds, setHelpfulIds] = useState(() => readLocal(HELPFUL_KEY, []));
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    let active = true;

    const loadReviews = async () => {
      try {
        const { data, error } = await supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data && active) {
          setReviews(data.length > 0 ? data : SEED_REVIEWS);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadReviews();

    const channel = supabase
      .channel('public:reviews')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reviews' },
        (payload) => {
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

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const visibleReviews = useMemo(
    () => reviews.filter((r) => !r.is_hidden),
    [reviews]
  );

  const stats = useMemo(() => {
    const total = visibleReviews.length;
    const sum = visibleReviews.reduce((acc, r) => acc + Number(r.rating || 5), 0);
    const avg = total > 0 ? (sum / total).toFixed(1) : '5.0';
    const verifiedCount = visibleReviews.filter((r) => r.verified_booking).length;
    const breakdown = [5, 4, 3, 2, 1].map((star) => {
      const count = visibleReviews.filter((r) => Number(r.rating) === star).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return { star, count, pct };
    });
    return { total, avg, verifiedCount, breakdown };
  }, [visibleReviews]);

  const addReview = useCallback(async (payload) => {
    const record = {
      id: `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: payload.name.trim(),
      occasion_city: payload.occasion_city.trim(),
      service_type: payload.service_type,
      booking_ref: (payload.booking_ref || '').trim().toUpperCase(),
      verified_booking: Boolean(payload.verified_booking),
      rating: Number(payload.rating),
      headline: payload.headline.trim(),
      review_text: payload.review_text.trim(),
      helpful_count: 0,
      is_hidden: false,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      const { id: _ignore, ...insertPayload } = record;
      const { data, error } = await supabase
        .from('reviews')
        .insert([insertPayload])
        .select()
        .single();
      if (!error && data) {
        setReviews((prev) => (prev.some((r) => r.id === data.id) ? prev : [data, ...prev]));
        return data;
      }
    }

    setReviews((prev) => {
      const next = [record, ...prev];
      writeLocal(STORAGE_KEY, next);
      return next;
    });
    return record;
  }, []);

  const toggleHelpful = useCallback(
    async (id) => {
      const already = helpfulIds.includes(id);
      const delta = already ? -1 : 1;

      setHelpfulIds((prev) => {
        const next = already ? prev.filter((x) => x !== id) : [...prev, id];
        writeLocal(HELPFUL_KEY, next);
        return next;
      });

      let updatedCount = 0;
      setReviews((prev) => {
        const next = prev.map((r) => {
          if (r.id !== id) return r;
          updatedCount = Math.max(0, Number(r.helpful_count || 0) + delta);
          return { ...r, helpful_count: updatedCount };
        });
        if (!isSupabaseConfigured) writeLocal(STORAGE_KEY, next);
        return next;
      });

      if (isSupabaseConfigured && supabase) {
        await supabase.rpc('increment_review_helpful', {
          p_review_id: id,
          p_delta: delta,
        });
      }
    },
    [helpfulIds]
  );

  const toggleHideReview = useCallback(async (id, nextHidden) => {
    setReviews((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, is_hidden: nextHidden } : r));
      if (!isSupabaseConfigured) writeLocal(STORAGE_KEY, next);
      return next;
    });
    if (isSupabaseConfigured && supabase) {
      await supabase.from('reviews').update({ is_hidden: nextHidden }).eq('id', id);
    }
  }, []);

  const deleteReview = useCallback(async (id) => {
    setReviews((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (!isSupabaseConfigured) writeLocal(STORAGE_KEY, next);
      return next;
    });
    if (isSupabaseConfigured && supabase) {
      await supabase.from('reviews').delete().eq('id', id);
    }
  }, []);

  return (
    <ReviewsContext.Provider
      value={{
        reviews,
        visibleReviews,
        helpfulIds,
        stats,
        loading,
        isLiveBackend: isSupabaseConfigured,
        addReview,
        toggleHelpful,
        toggleHideReview,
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
