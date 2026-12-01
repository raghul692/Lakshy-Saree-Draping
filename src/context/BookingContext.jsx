import React, { createContext, useContext, useState, useCallback } from 'react';
import { trackEvent } from '../lib/analytics';

const KEYS = {
  PP_DRAFT: 'lsd_pp_draft',
  DR_DRAFT: 'lsd_dr_draft',
  BOOKINGS: 'lsd_bookings',
  LAST_BOOKING: 'lsd_last_booking',
  DEMO_OVERRIDES: 'lsd_demo_overrides',
};

const SEEDED_DATES = [
  { ref: 'LSD-2026-0109', date: '2026-12-18', name: 'Ananya Krishnan (DEMO DATA)', service: 'Bridal & Event Draping' },
  { ref: 'LSD-2026-0108', date: '2026-12-13', name: 'Meera Sundaram (DEMO DATA)', service: 'Saree Pre-Pleating' },
  { ref: 'LSD-2026-0106', date: '2026-12-18', name: 'Divya Nair (DEMO DATA)', service: 'Bridal & Event Draping' },
];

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

const BookingContext = createContext(null);

export function BookingProvider({ children }) {
  const [ppDraft, setPpDraft] = useState(() => readJson(KEYS.PP_DRAFT, {}));
  const [drDraft, setDrDraft] = useState(() => readJson(KEYS.DR_DRAFT, {}));
  const [bookings, setBookings] = useState(() => readJson(KEYS.BOOKINGS, []));
  const [lastBooking, setLastBooking] = useState(() => readJson(KEYS.LAST_BOOKING, null));
  const [demoOverrides, setDemoOverrides] = useState(() => readJson(KEYS.DEMO_OVERRIDES, {}));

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

  const submitBooking = useCallback((payload) => {
    const existing = new Set(readJson(KEYS.BOOKINGS, []).map((b) => b.ref));
    let ref;
    do {
      const num = Math.floor(110 + Math.random() * 8890);
      ref = `LSD-2026-${String(num).padStart(4, '0')}`;
    } while (existing.has(ref));

    const now = new Date();
    const submittedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const record = {
      ref,
      status: 'New',
      paymentStatus: 'Unpaid',
      archived: false,
      submittedAt,
      ...payload,
    };

    const nextList = [record, ...readJson(KEYS.BOOKINGS, [])];
    writeJson(KEYS.BOOKINGS, nextList);
    writeJson(KEYS.LAST_BOOKING, record);
    setBookings(nextList);
    setLastBooking(record);
    trackEvent('booking_submitted', {
      service_type: record.service,
      booking_ref: record.ref,
    });
    return record;
  }, []);

  const mutateBooking = useCallback((ref, patch) => {
    if (!ref) return;
    const current = readJson(KEYS.BOOKINGS, []);
    const idx = current.findIndex((b) => b.ref === ref);
    if (idx >= 0) {
      const updated = current.map((b) => (b.ref === ref ? { ...b, ...patch } : b));
      writeJson(KEYS.BOOKINGS, updated);
      setBookings(updated);
      setLastBooking((prev) => (prev && prev.ref === ref ? { ...prev, ...patch } : prev));
    } else {
      setDemoOverrides((prev) => {
        const next = { ...prev, [ref]: { ...(prev[ref] || {}), ...patch } };
        writeJson(KEYS.DEMO_OVERRIDES, next);
        return next;
      });
    }
  }, []);

  const updateBookingStatus = useCallback(
    (ref, status) => mutateBooking(ref, { status }),
    [mutateBooking]
  );

  const updatePaymentStatus = useCallback(
    (ref, paymentStatus, quotedAmount = '', advanceAmount = '') =>
      mutateBooking(ref, { paymentStatus, quotedAmount, advanceAmount }),
    [mutateBooking]
  );

  const archiveBooking = useCallback(
    (ref, archived = true) => mutateBooking(ref, { archived }),
    [mutateBooking]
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
      const liveMatches = bookings.filter((b) => !b.archived && b.date === date);
      const seedMatches = SEEDED_DATES.filter((s) => s.date === date);
      const combined = [...liveMatches, ...seedMatches];
      return { count: combined.length, bookings: combined };
    },
    [bookings]
  );

  const buildWhatsAppUrl = useCallback((b) => {
    if (!b) {
      return 'https://wa.me/918946092718?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20would%20like%20to%20share%20my%20booking%20request.';
    }
    const lines = [
      'Hello Lakshy Saree Draping, here is my booking request summary:',
      `Ref: ${b.ref}`,
      `Name: ${b.name} (${b.cc || '+91'} ${b.phone})`,
      `Service: ${b.service}`,
      `Requested Date: ${b.date || 'To be confirmed'}`,
      `Details: ${b.extra || b.qtyLabel || ''}`,
    ].filter(Boolean);
    return `https://wa.me/918946092718?text=${encodeURIComponent(lines.join('\n'))}`;
  }, []);

  return (
    <BookingContext.Provider
      value={{
        ppDraft,
        drDraft,
        bookings,
        lastBooking,
        demoOverrides,
        savePrePleatingDraft,
        clearPrePleatingDraft,
        saveDrapingDraft,
        clearDrapingDraft,
        submitBooking,
        updateBookingStatus,
        updatePaymentStatus,
        archiveBooking,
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
