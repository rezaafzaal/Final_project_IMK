// Signature element — the Audio Pulse Ring. Concentric rings expand from the
// center while a core gently breathes; ring/glow color reflects context
// (orange=reward, teal=benar, coral=ular, sky=narasi).

import type { CSSProperties, ReactNode } from 'react';

interface AudioPulseRingProps {
  /** Outer container size (px). */
  size?: number;
  /** Base diameter of the (pre-scale) rings (px). */
  ringSize?: number;
  /** Core diameter (px). */
  coreSize?: number;
  /** Colors for each concentric ring (also sets stagger count). */
  ringColors?: string[];
  /** Core background gradient. */
  coreGradient?: string;
  /** Glow tint for the breathing core (drives currentColor box-shadow). */
  glowColor?: string;
  pulseDuration?: number;
  children?: ReactNode;
  style?: CSSProperties;
}

export function AudioPulseRing({
  size = 200,
  ringSize = 120,
  coreSize = 104,
  ringColors = ['rgba(98,182,203,0.55)', 'rgba(98,182,203,0.45)', 'rgba(244,162,97,0.4)'],
  coreGradient = 'radial-gradient(circle at 36% 30%, #62B6CB 0%, #1B4965 78%)',
  glowColor = 'rgba(98,182,203,0.6)',
  pulseDuration = 3.4,
  children,
  style,
}: AudioPulseRingProps) {
  const stagger = pulseDuration / ringColors.length;
  return (
    <div
      aria-hidden
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
    >
      {ringColors.map((c, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            width: ringSize,
            height: ringSize,
            border: `2px solid ${c}`,
            borderRadius: '50%',
            animation: `ts-pulse ${pulseDuration}s ease-out ${i * stagger}s infinite`,
          }}
        />
      ))}
      <div
        style={{
          position: 'relative',
          width: coreSize,
          height: coreSize,
          borderRadius: '50%',
          background: coreGradient,
          color: glowColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: `ts-core ${pulseDuration}s ease-in-out infinite`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
