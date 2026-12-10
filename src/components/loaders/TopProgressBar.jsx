import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export default function TopProgressBar({ progress = null }) {
  const { pathname } = useLocation();
  const [routeProgress, setRouteProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (progress !== null) return undefined;
    setVisible(true);
    setRouteProgress(0.32);
    const t1 = setTimeout(() => setRouteProgress(0.85), 110);
    const t2 = setTimeout(() => setRouteProgress(1), 260);
    const t3 = setTimeout(() => {
      setVisible(false);
      setRouteProgress(0);
    }, 440);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [pathname, progress]);

  const activeScale = progress !== null ? Math.max(0, Math.min(1, progress / 100)) : routeProgress;
  const isShown = progress !== null || visible;

  if (!isShown) return null;

  return (
    <div
      aria-hidden="true"
      className={
        progress !== null
          ? 'w-full h-[3px] bg-surface-container-high overflow-hidden rounded-full'
          : 'fixed top-0 inset-x-0 z-50 h-[2.5px] pointer-events-none'
      }
    >
      <div
        className="h-full w-full origin-left bg-gradient-to-r from-antique-gold via-gold-container to-primary transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${activeScale})` }}
      />
    </div>
  );
}
