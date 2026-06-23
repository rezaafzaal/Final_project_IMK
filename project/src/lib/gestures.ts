import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';

export interface SwipeHandlers {
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  /** Minimum travel in px to count as a swipe (default 40). */
  threshold?: number;
}

/**
 * Pointer-based swipe detection. Returns props to spread onto the element.
 * Used for: swipe ↑ (Scan Mode), swipe ←/→ (choose / change value).
 */
export function useSwipe(handlers: SwipeHandlers) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const threshold = handlers.threshold ?? 40;

  const onPointerDown = (e: ReactPointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) handlers.onSwipeRight?.();
      else handlers.onSwipeLeft?.();
    } else {
      if (dy > 0) handlers.onSwipeDown?.();
      else handlers.onSwipeUp?.();
    }
  };

  return { onPointerDown, onPointerUp };
}

type MotionEventWithPermission = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

export function motionPermissionNeeded(): boolean {
  return (
    typeof DeviceMotionEvent !== 'undefined' &&
    typeof (DeviceMotionEvent as MotionEventWithPermission).requestPermission === 'function'
  );
}

/** iOS 13+ requires an explicit, user-gesture-triggered permission request. */
export async function requestMotionPermission(): Promise<boolean> {
  if (!motionPermissionNeeded()) return true;
  try {
    const res = await (DeviceMotionEvent as MotionEventWithPermission).requestPermission!();
    return res === 'granted';
  } catch {
    return false;
  }
}

/**
 * Detect a physical shake via devicemotion (README: "shake → lempar dadu").
 * Debounced so one shake fires once.
 */
export function useShake(onShake: () => void, enabled = true, sensitivity = 16) {
  const lastShake = useRef(0);
  const cb = useRef(onShake);
  cb.current = onShake;

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;

    const handler = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const magnitude = Math.hypot(acc.x ?? 0, acc.y ?? 0, acc.z ?? 0);
      // gravity baseline ~9.8; require a clear spike past it.
      if (magnitude > sensitivity + 9.8) {
        const now = Date.now();
        if (now - lastShake.current > 1000) {
          lastShake.current = now;
          cb.current();
        }
      }
    };

    window.addEventListener('devicemotion', handler);
    return () => window.removeEventListener('devicemotion', handler);
  }, [enabled, sensitivity]);
}
