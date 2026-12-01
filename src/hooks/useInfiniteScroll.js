import { useEffect, useRef, useState, useCallback } from 'react';

export default function useInfiniteScroll({ totalCount, batchSize = 6, delayMs = 320 }) {
  const [visibleCount, setVisibleCount] = useState(Math.min(batchSize, totalCount));
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef(null);

  const reset = useCallback(() => {
    setVisibleCount(Math.min(batchSize, totalCount));
    setIsLoadingMore(false);
  }, [batchSize, totalCount]);

  useEffect(() => {
    setVisibleCount((prev) => Math.min(Math.max(prev, batchSize), totalCount));
  }, [totalCount, batchSize]);

  const hasMore = visibleCount < totalCount;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || typeof IntersectionObserver === 'undefined') return undefined;

    let timer = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isLoadingMore) {
          setIsLoadingMore(true);
          timer = setTimeout(() => {
            setVisibleCount((prev) => Math.min(totalCount, prev + batchSize));
            setIsLoadingMore(false);
          }, delayMs);
        }
      },
      { rootMargin: '120px' }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [hasMore, isLoadingMore, totalCount, batchSize, delayMs]);

  return { visibleCount, isLoadingMore, hasMore, sentinelRef, reset };
}
