import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    const t = timersRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const scheduleDismiss = useCallback((id, durationMs) => {
    const existing = timersRef.current.get(id);
    if (existing) clearTimeout(existing);
    if (durationMs <= 0) return;
    const timer = setTimeout(() => dismiss(id), durationMs);
    timersRef.current.set(id, timer);
  }, [dismiss]);

  const showToast = useCallback((message, variant = 'success') => {
    const id = Date.now() + Math.random();
    const durationMs = variant === 'error' ? 7000 : 3800;
    setToasts((prev) => [...prev, { id, message, variant, durationMs }]);
    scheduleDismiss(id, durationMs);
  }, [scheduleDismiss]);

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 md:bottom-6 right-4 left-4 md:left-auto z-50 flex flex-col gap-2.5 md:max-w-sm pointer-events-none"
        >
          {toasts.map((t) => {
            const styles =
              t.variant === 'error'
                ? 'bg-error-container text-on-error-container border-error'
                : t.variant === 'warning'
                ? 'bg-warning-container text-on-warning-container border-warning'
                : t.variant === 'info'
                ? 'bg-info-container text-on-info-container border-info'
                : 'bg-plum-deep text-on-primary border-antique-gold';
            const icon =
              t.variant === 'error'
                ? 'error'
                : t.variant === 'warning'
                ? 'warning'
                : t.variant === 'info'
                ? 'info'
                : 'check_circle';

            return (
              <div
                key={t.id}
                role={t.variant === 'error' ? 'alert' : 'status'}
                onMouseEnter={() => {
                  const timer = timersRef.current.get(t.id);
                  if (timer) clearTimeout(timer);
                }}
                onMouseLeave={() => scheduleDismiss(t.id, t.durationMs)}
                onFocus={() => {
                  const timer = timersRef.current.get(t.id);
                  if (timer) clearTimeout(timer);
                }}
                onBlur={() => scheduleDismiss(t.id, t.durationMs)}
                className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg border shadow-md font-body text-body-sm transition-all duration-surface-enter ${styles}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                    {icon}
                  </span>
                  <span>{t.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss notification"
                  className="min-w-[44px] min-h-[44px] -my-2 -mr-2 inline-flex items-center justify-center opacity-80 hover:opacity-100 shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
