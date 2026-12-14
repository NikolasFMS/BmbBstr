import { useEffect, useRef, useState } from 'react';

/**
 * Keeps the phone screen awake via the Screen Wake Lock API (iOS 16.4+ Safari/PWA & Android/Desktop).
 * Automatically re-acquires the lock when returning from background or on first user gesture.
 */
export function useWakeLock(enabled: boolean) {
  const isSupported =
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    typeof navigator.wakeLock?.request === 'function';

  const [isActive, setIsActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinel | null>(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    if (!isSupported) {
      setIsActive(false);
      return;
    }

    let cancelled = false;

    const releaseLock = async () => {
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current && !current.released) {
        try {
          await current.release();
        } catch {
          // ignore release errors
        }
      }
      if (!cancelled) {
        setIsActive(false);
      }
    };

    const requestLock = async () => {
      if (cancelled || !enabledRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (sentinelRef.current && !sentinelRef.current.released) {
        setIsActive(true);
        return;
      }

      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled || !enabledRef.current) {
          await sentinel.release().catch(() => {});
          return;
        }
        sentinelRef.current = sentinel;
        setIsActive(true);

        const handleRelease = () => {
          sentinel.removeEventListener('release', handleRelease);
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null;
          }
          if (!cancelled) {
            setIsActive(false);
          }
        };
        sentinel.addEventListener('release', handleRelease);
      } catch {
        // iOS Safari may reject before first user gesture or in Low Power Mode
        if (!cancelled) {
          setIsActive(false);
        }
      }
    };

    if (!enabled) {
      void releaseLock();
      return () => {
        cancelled = true;
      };
    }

    void requestLock();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && enabledRef.current) {
        void requestLock();
      }
    };

    const handleUserGesture = () => {
      if (enabledRef.current && (!sentinelRef.current || sentinelRef.current.released)) {
        void requestLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('pointerdown', handleUserGesture, { passive: true });
    window.addEventListener('touchstart', handleUserGesture, { passive: true });

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('pointerdown', handleUserGesture);
      window.removeEventListener('touchstart', handleUserGesture);
      void releaseLock();
    };
  }, [enabled, isSupported]);

  return { isSupported, isActive };
}
