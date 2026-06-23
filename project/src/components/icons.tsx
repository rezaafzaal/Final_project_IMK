// Shared SVG icons recreated from the design prototypes. Decorative by default
// (aria-hidden); pass `title` when an icon must be announced on its own.

import type { CSSProperties } from 'react';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: CSSProperties;
  className?: string;
  title?: string;
}

function base(size: number, title?: string) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    'aria-hidden': title ? undefined : true,
    role: title ? ('img' as const) : undefined,
  };
}

/** Speaker / audio icon. `waves` controls how many sound arcs (0–2). */
export function Speaker({ size = 24, color = '#62B6CB', strokeWidth = 2.2, waves = 2, style, title }: IconProps & { waves?: number }) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill={color} stroke={color} />
      {waves >= 1 && <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />}
      {waves >= 2 && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
    </svg>
  );
}

export function SpeakerOff({ size = 24, color = 'rgba(255,255,255,0.55)', strokeWidth = 2.2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill={color} stroke={color} />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  );
}

export function Check({ size = 18, color = '#fff', strokeWidth = 3, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function Cross({ size = 18, color = '#fff', strokeWidth = 3, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function ChevronLeft({ size = 24, color = 'currentColor', strokeWidth = 2.4, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

export function ChevronRight({ size = 24, color = 'currentColor', strokeWidth = 2.4, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

export function ChevronDown({ size = 22, color = 'currentColor', strokeWidth = 2.2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function ChevronUp({ size = 22, color = 'currentColor', strokeWidth = 2.2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <polyline points="18 15 12 9 6 15" />
    </svg>
  );
}

export function Plus({ size = 22, color = 'currentColor', strokeWidth = 2.8, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function Trash({ size = 17, color = 'currentColor', strokeWidth = 2.2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

export function Edit({ size = 16, color = 'currentColor', strokeWidth = 2.2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
    </svg>
  );
}

export function Logout({ size = 16, color = 'currentColor', strokeWidth = 2.2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function User({ size = 26, color = '#fff', strokeWidth = 2.2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
    </svg>
  );
}

/** Phone-with-motion icon used for the "shake to roll" hint. */
export function PhoneShake({ size = 20, color = '#F4A261', strokeWidth = 2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <line x1="3" y1="9" x2="3" y2="13" />
      <line x1="21" y1="9" x2="21" y2="13" />
    </svg>
  );
}

/** Vibration / haptic icon used in Scan Mode. */
export function HapticWaves({ size = 20, color = '#62B6CB', strokeWidth = 2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <path d="m2 8 2 2-2 2 2 2-2 2" />
      <path d="m22 8-2 2 2 2-2 2 2 2" />
      <rect x="8" y="5" width="8" height="14" rx="1" />
    </svg>
  );
}

export function Search({ size = 22, color = 'currentColor', strokeWidth = 2.2, style, title }: IconProps) {
  return (
    <svg {...base(size, title)} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={style}>
      {title && <title>{title}</title>}
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
