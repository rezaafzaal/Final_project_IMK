// Gentle ambient background "music" generated with the Web Audio API — no audio
// asset needed, and it works fully offline. Two detuned oscillators through a
// low-pass filter with a slow volume LFO produce a calm pad suitable for a
// children's accessibility app. Honors the music toggle and master sound mute.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let nodes: { osc: OscillatorNode[]; lfo: OscillatorNode; lfoGain: GainNode } | null = null;
let running = false;

const TARGET_GAIN = 0.06; // intentionally quiet — ambience, not foreground

type AudioCtor = typeof AudioContext;

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor: AudioCtor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  return ctx;
}

function buildPad(audio: AudioContext, out: GainNode) {
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.6;
  filter.connect(out);

  // A soft major-ish chord (A2, E3, A3) detuned for warmth.
  const freqs = [110, 164.81, 220];
  const osc = freqs.map((f, i) => {
    const o = audio.createOscillator();
    o.type = i === 0 ? 'sine' : 'triangle';
    o.frequency.value = f;
    o.detune.value = i * 4 - 4;
    const g = audio.createGain();
    g.gain.value = i === 0 ? 0.5 : 0.28;
    o.connect(g).connect(filter);
    o.start();
    return o;
  });

  // Slow tremolo on the filter for movement.
  const lfo = audio.createOscillator();
  lfo.frequency.value = 0.08;
  const lfoGain = audio.createGain();
  lfoGain.gain.value = 220;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();

  return { osc, lfo, lfoGain };
}

/** Start (or resume) the ambient pad. Must be triggered by a user gesture. */
export function startMusic(): void {
  const audio = ensureContext();
  if (!audio || !master) return;
  if (audio.state === 'suspended') void audio.resume();

  if (!nodes) nodes = buildPad(audio, master);
  running = true;

  const now = audio.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(TARGET_GAIN, now + 1.4);
}

/** Fade the ambient pad out. */
export function stopMusic(): void {
  running = false;
  if (!ctx || !master) return;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(0, now + 0.6);
}

export function isMusicRunning(): boolean {
  return running;
}
