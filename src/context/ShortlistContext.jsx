import React, { createContext, useContext, useState, useCallback } from 'react';
import { useToast } from './ToastContext';

const STORAGE_KEY = 'lsd_bridal_shortlist';

function readSavedKeys() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

const ShortlistContext = createContext(null);

export function ShortlistProvider({ children }) {
  const { showToast } = useToast();
  const [savedKeys, setSavedKeys] = useState(readSavedKeys);

  const persist = (next) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const isSaved = useCallback(
    (lookKey) => savedKeys.includes(String(lookKey)),
    [savedKeys]
  );

  const toggleSave = useCallback(
    (lookKey, title = 'Look') => {
      const key = String(lookKey);
      setSavedKeys((prev) => {
        const exists = prev.includes(key);
        const next = exists ? prev.filter((k) => k !== key) : [key, ...prev];
        persist(next);
        showToast(
          exists
            ? `Removed "${title}" from Shortlist (${next.length} saved)`
            : `Saved "${title}" to Bridal Shortlist (${next.length} saved)`,
          exists ? 'info' : 'success'
        );
        return next;
      });
    },
    [showToast]
  );

  const removeSaved = useCallback((lookKey) => {
    const key = String(lookKey);
    setSavedKeys((prev) => {
      const next = prev.filter((k) => k !== key);
      persist(next);
      return next;
    });
  }, []);

  const clearShortlist = useCallback(() => {
    setSavedKeys([]);
    persist([]);
    showToast('Cleared Bridal Shortlist', 'info');
  }, [showToast]);

  const importKeys = useCallback(
    (keys = []) => {
      const cleaned = Array.from(new Set(keys.map(String).filter(Boolean)));
      if (!cleaned.length) return;
      setSavedKeys((prev) => {
        const merged = Array.from(new Set([...cleaned, ...prev]));
        persist(merged);
        return merged;
      });
      showToast(`Loaded ${cleaned.length} shared look${cleaned.length === 1 ? '' : 's'} into your Shortlist`);
    },
    [showToast]
  );

  return (
    <ShortlistContext.Provider
      value={{
        savedKeys,
        savedCount: savedKeys.length,
        isSaved,
        toggleSave,
        removeSaved,
        clearShortlist,
        importKeys,
      }}
    >
      {children}
    </ShortlistContext.Provider>
  );
}

export function useShortlist() {
  const ctx = useContext(ShortlistContext);
  if (!ctx) throw new Error('useShortlist must be used within ShortlistProvider');
  return ctx;
}
