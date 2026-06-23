// Real haptic feedback via navigator.vibrate(). Patterns follow the README
// "Pola haptic" table. No-ops gracefully when unsupported or muted.

import { useSettings } from '@/store/settingsStore';

export type HapticEvent =
  | 'tap' // touch-to-hear: first single tap (highlight)
  | 'confirm' // double-tap confirmation of an action
  | 'navigate' // step/screen change
  | 'dice' // dice roll burst
  | 'empty' // landed on an empty tile
  | 'ladder' // climbed a ladder (rising)
  | 'snake' // hit a snake (falling)
  | 'quiz' // education tile / quiz appears (rhythmic)
  | 'correct' // right answer
  | 'wrong' // wrong answer (one soft buzz)
  | 'win' // reached tile 100
  | 'error'; // disallowed action / wrong PIN

// Vibration patterns in milliseconds. Values from the README where specified.
const PATTERNS: Record<HapticEvent, number | number[]> = {
  tap: 14,
  confirm: [22, 40, 22],
  navigate: [18, 30, 18],
  dice: [12, 50, 12, 50, 12, 50, 30],
  empty: [40],
  ladder: [30, 40, 60, 40, 90], // rising
  snake: [90, 40, 60, 40, 30], // falling
  quiz: [50, 60, 50, 60, 50], // rhythmic
  correct: [40, 30, 40],
  wrong: [120], // one soft buzz
  win: [40, 30, 40, 30, 120, 60, 200],
  error: [60, 40, 60],
};

export function hapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

/** Fire a named haptic pattern (respects the user's haptic toggle). */
export function vibrate(event: HapticEvent): void {
  if (!hapticsSupported()) return;
  if (!useSettings.getState().hapticOn) return;
  try {
    navigator.vibrate(PATTERNS[event]);
  } catch {
    /* ignore — some browsers throw on certain patterns */
  }
}

/** Stop any ongoing vibration. */
export function stopVibration(): void {
  if (hapticsSupported()) {
    try {
      navigator.vibrate(0);
    } catch {
      /* ignore */
    }
  }
}

/** Expose the raw pattern (used by Scan Mode to visualize the rhythm). */
export function patternFor(event: HapticEvent): number[] {
  const p = PATTERNS[event];
  return Array.isArray(p) ? p : [p];
}
