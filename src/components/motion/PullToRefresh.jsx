import React, { useEffect, useRef, useState } from 'react';
import { useToast } from '../../context/ToastContext';

export default function PullToRefresh({
  onRefresh,
  toastMessage = 'Latest availability & bookings synced',
  children,
}) {
  const { showToast } = useToast();
  const startY = useRef(null);
  const timerRef = useRef(null);
  const [pullDist, setPullDist] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const THRESHOLD = 64;

  const beginPull = (clientY) => {
    if (window.scrollY > 4 || refreshing) return;
    startY.current = clientY;
  };

  const movePull = (clientY) => {
    if (startY.current === null || refreshing) return;
    const delta = clientY - startY.current;
    if (delta > 0) {
      setPullDist(Math.min(88, delta * 0.5));
    } else {
      setPullDist(0);
    }
  };

  const endPull = async () => {
    if (startY.current === null) return;
    startY.current = null;
    if (pullDist >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPullDist(52);
      try {
        await onRefresh?.();
        showToast(toastMessage, 'success');
      } catch {
        showToast('Could not refresh right now.', 'error');
      } finally {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setRefreshing(false);
          setPullDist(0);
        }, 420);
      }
    } else {
      setPullDist(0);
    }
  };

  return (
    <div
      onTouchStart={(e) => beginPull(e.touches[0]?.clientY ?? 0)}
      onTouchMove={(e) => movePull(e.touches[0]?.clientY ?? 0)}
      onTouchEnd={endPull}
      className="relative"
    >
      {(pullDist > 6 || refreshing) && (
        <div
          aria-live="polite"
          className="flex items-center justify-center overflow-hidden transition-all duration-200"
          style={{ height: `${pullDist}px` }}
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-antique-gold/60 shadow-sm">
            <span
              className={`w-4 h-4 rounded-full border-2 border-antique-gold border-t-primary ${
                refreshing ? 'animate-spin' : ''
              }`}
              style={!refreshing ? { transform: `rotate(${pullDist * 3}deg)` } : undefined}
              aria-hidden="true"
            />
            <span className="font-label text-label-sm text-primary">
              {refreshing ? 'Syncing...' : pullDist >= THRESHOLD ? 'Release to sync' : 'Pull to refresh'}
            </span>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
