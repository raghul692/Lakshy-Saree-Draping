let lockCount = 0;
let prevOverflow = '';

/**
 * Reference-counted body scroll lock for modals, drawers, and palettes.
 * Guarantees document.body.style.overflow is restored when the last lock releases.
 */
export function acquireBodyScrollLock() {
  if (typeof document === 'undefined') return () => {};
  if (lockCount === 0) {
    prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  lockCount += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) {
      document.body.style.overflow = prevOverflow;
      prevOverflow = '';
    }
  };
}
