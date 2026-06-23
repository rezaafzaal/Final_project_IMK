// Real Indonesian (id-ID) text-to-speech via window.speechSynthesis.
// Exposes a tiny "is speaking" external store so the narration UI can show its
// live waveform only while audio is actually playing.

import { useSettings } from '@/store/settingsStore';

let voices: SpeechSynthesisVoice[] = [];
let idVoice: SpeechSynthesisVoice | null = null;

let speaking = false;
const speakingListeners = new Set<() => void>();

function setSpeaking(next: boolean) {
  if (speaking === next) return;
  speaking = next;
  speakingListeners.forEach((cb) => cb());
}

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function refreshVoices() {
  if (!ttsSupported()) return;
  voices = window.speechSynthesis.getVoices();
  idVoice =
    voices.find((v) => v.lang?.toLowerCase() === 'id-id') ??
    voices.find((v) => v.lang?.toLowerCase().startsWith('id')) ??
    null;
}

let initialized = false;
/** Prime the voice list. Safe to call repeatedly. */
export function initTTS(): void {
  if (!ttsSupported() || initialized) return;
  initialized = true;
  refreshVoices();
  // Voices often load asynchronously on first use.
  window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
}

export interface SpeakOptions {
  /** Cancel any in-flight utterance first (default true). */
  interrupt?: boolean;
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
}

/**
 * Speak `text` in Indonesian. No-ops (but still fires onEnd) when speech is
 * unsupported or sound is muted, so callers can chain narration safely.
 */
export function speak(text: string, opts: SpeakOptions = {}): void {
  const { interrupt = true, rate = 0.98, pitch = 1.05, onEnd } = opts;

  const clean = stripForSpeech(text);
  if (!clean) {
    onEnd?.();
    return;
  }

  if (!ttsSupported() || !useSettings.getState().soundOn) {
    onEnd?.();
    return;
  }

  initTTS();
  const synth = window.speechSynthesis;
  if (interrupt) synth.cancel();

  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'id-ID';
  if (idVoice) u.voice = idVoice;
  u.rate = rate;
  u.pitch = pitch;
  u.volume = 1;

  u.onstart = () => setSpeaking(true);
  u.onend = () => {
    setSpeaking(false);
    onEnd?.();
  };
  u.onerror = () => {
    setSpeaking(false);
    onEnd?.();
  };

  // Some engines never fire onstart reliably; mark speaking optimistically.
  setSpeaking(true);
  synth.speak(u);
}

/** Stop all speech immediately. */
export function cancelSpeech(): void {
  if (ttsSupported()) window.speechSynthesis.cancel();
  setSpeaking(false);
}

/** Remove emoji and collapse whitespace so the engine reads clean Indonesian. */
function stripForSpeech(text: string): string {
  return text
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}️‍]/gu, ' ')
    .replace(/[•·▶◀✦⬆⬇🪜🐍📚🏆⭐🎲🎮📖⚙️🔍❓🔒🚪👆🎧]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---- external store for React (useIsSpeaking) ----
export function subscribeSpeaking(cb: () => void): () => void {
  speakingListeners.add(cb);
  return () => speakingListeners.delete(cb);
}
export function getSpeaking(): boolean {
  return speaking;
}
