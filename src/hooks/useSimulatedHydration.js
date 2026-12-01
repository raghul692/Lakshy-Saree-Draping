import { useEffect, useState } from 'react';

export default function useSimulatedHydration(deps = [], durationMs = 240) {
  const [isHydrating, setIsHydrating] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setIsHydrating(false);
      return undefined;
    }
    setIsHydrating(true);
    const timer = setTimeout(() => setIsHydrating(false), durationMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return isHydrating;
}
