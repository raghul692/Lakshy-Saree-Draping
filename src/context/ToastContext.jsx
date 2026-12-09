import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, variant = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-6 right-4 left-4 md:left-auto z-50 flex flex-col gap-2.5 md:max-w-sm pointer-events-none"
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
                role="status"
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
