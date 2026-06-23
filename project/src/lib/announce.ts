// Central "redundant coding" helper: every important message is delivered three
// ways at once (README design philosophy) —
//   1. visually   → screens render the same text
//   2. audibly    → speechSynthesis (id-ID)
//   3. as ARIA    → a live region screen readers announce
//   (+ optional haptic pulse)
//
// This module owns a global ARIA live region store; <LiveRegion> renders it.

import { speak } from './tts';
import { vibrate, type HapticEvent } from './haptics';

type Politeness = 'polite' | 'assertive';

interface LiveState {
  polite: string;
  assertive: string;
}

let state: LiveState = { polite: '', assertive: '' };
const listeners = new Set<() => void>();

function emit(next: LiveState) {
  state = next;
  listeners.forEach((cb) => cb());
}

/** Push text to the ARIA live region only (no speech). */
export function announce(text: string, politeness: Politeness = 'polite'): void {
  // Toggling through empty string guarantees screen readers re-announce even
  // when the same text repeats.
  if (politeness === 'assertive') {
    emit({ ...state, assertive: '' });
    requestAnimationFrame(() => emit({ ...state, assertive: text }));
  } else {
    emit({ ...state, polite: '' });
    requestAnimationFrame(() => emit({ ...state, polite: text }));
  }
}

export interface NarrateOptions {
  haptic?: HapticEvent;
  assertive?: boolean;
  interrupt?: boolean;
  onEnd?: () => void;
}

/** Speak + announce (+ optional haptic) in one call. */
export function narrate(text: string, opts: NarrateOptions = {}): void {
  const { haptic, assertive = false, interrupt = true, onEnd } = opts;
  if (haptic) vibrate(haptic);
  announce(text, assertive ? 'assertive' : 'polite');
  speak(text, { interrupt, onEnd });
}

// ---- external store for React ----
export function subscribeLive(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
export function getLiveState(): LiveState {
  return state;
}
