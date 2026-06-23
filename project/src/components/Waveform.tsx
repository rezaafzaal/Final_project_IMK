// Animated audio waveform — the design's "sedang berbicara" indicator.
// Bars animate via scaleY so the visual size is independent of the keyframe.

import type { CSSProperties } from 'react';

interface WaveformProps {
  color?: string;
  bars?: number;
  height?: number;
  barWidth?: number;
  gap?: number;
  /** Per-bar animation duration. */
  speed?: number;
  /** When false the bars sit still (no audio playing). */
  active?: boolean;
  anim?: 'ts-wave' | 'ts-eqbar';
  style?: CSSProperties;
}

export function Waveform({
  color = '#62B6CB',
  bars = 4,
  height = 22,
  barWidth = 3,
  gap = 2.5,
  speed = 0.7,
  active = true,
  anim = 'ts-wave',
  style,
}: WaveformProps) {
  return (
    <div
      aria-hidden
      style={{ display: 'flex', alignItems: 'flex-end', gap: `${gap}px`, height: `${height}px`, ...style }}
    >
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          style={{
            width: `${barWidth}px`,
            height: `${height}px`,
            background: color,
            borderRadius: '2px',
            transformOrigin: 'bottom',
            transform: active ? undefined : 'scaleY(0.4)',
            animation: active ? `${anim} ${speed}s ease-in-out ${i * 0.13}s infinite` : 'none',
          }}
        />
      ))}
    </div>
  );
}

/** Compact 3-bar equalizer used as the background-music indicator. */
export function EqualizerBars({ color = '#62B6CB', height = 18 }: { color?: string; height?: number }) {
  return <Waveform color={color} bars={3} height={height} barWidth={3} gap={3} speed={0.9} anim="ts-eqbar" />;
}
