import React, { useState } from 'react';
import { getAnonymousSessionHash, trackEvent } from '../../lib/analytics';
import { isSupabaseConfigured, publicRestRpc } from '../../lib/supabaseClient';

const OPTIONS = [
  { id: 'seamless', icon: 'sentiment_very_satisfied', label: 'Seamless' },
  { id: 'good', icon: 'sentiment_satisfied', label: 'Good' },
  { id: 'polish', icon: 'sentiment_neutral', label: 'Needs Polish' },
];

export default function BookingCsatWidget({ bookingRef = '', source = 'booking_success' }) {
  const storageKey = `lsd_csat_${bookingRef || source}`;
  const [saved, setSaved] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [choice, setChoice] = useState('');
  const [note, setNote] = useState('');

  const handleSave = (selectedId) => {
    const payload = {
      rating: selectedId,
      note: note.trim(),
      ref: bookingRef || '',
      source,
      savedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
    setSaved(payload);
    if (isSupabaseConfigured) {
      publicRestRpc('submit_booking_csat', {
        p_booking_ref: bookingRef || '',
        p_rating: selectedId,
        p_note: note.trim(),
        p_source: source,
        p_session_hash: getAnonymousSessionHash(),
      }).catch(() => {});
    }
    trackEvent('booking_csat_submitted', { rating: selectedId, source });
  };

  if (saved) {
    return (
      <div className="rounded-lg border border-antique-gold/40 bg-silk-warm/45 px-4 py-3 text-center">
        <p className="font-body text-body-sm text-on-surface">
          Thank you for rating your experience — your feedback helps Mrs. Poonguzhali refine every bridal touchpoint.
        </p>
      </div>
    );
  }

  return (
    <section
      aria-label="Quick Booking Feedback"
      className="rounded-lg border border-outline bg-surface-container-low p-4 flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-label text-label-sm text-on-surface">
          How smooth was your booking experience today?
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={choice === opt.id}
              onClick={() => {
                setChoice(opt.id);
                if (opt.id === 'seamless') handleSave(opt.id);
              }}
              className={`min-h-[44px] px-3.5 rounded-full border font-label text-label-sm inline-flex items-center gap-1.5 transition-colors ${
                choice === opt.id
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface border-outline-strong text-on-surface hover:border-antique-gold'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{opt.icon}</span>
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {choice && choice !== 'seamless' && (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional: what could we make smoother?"
            aria-label="Optional feedback note"
            className="flex-1 min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-body-sm"
          />
          <button
            type="button"
            onClick={() => handleSave(choice)}
            className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary shrink-0"
          >
            Send Feedback
          </button>
        </div>
      )}
    </section>
  );
}
