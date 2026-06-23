import { useSyncExternalStore } from 'react';
import { getSpeaking, subscribeSpeaking } from './tts';
import { getLiveState, subscribeLive } from './announce';

/** True while speechSynthesis is actively narrating — drives waveform UI. */
export function useIsSpeaking(): boolean {
  return useSyncExternalStore(subscribeSpeaking, getSpeaking, () => false);
}

/** Current ARIA live-region contents (polite + assertive). */
export function useLiveRegion() {
  return useSyncExternalStore(subscribeLive, getLiveState, getLiveState);
}
