// Board configuration — the seed from the project README. Kept as data so it
// can be swapped/persisted later without touching game logic.

import type { TileEvent } from '@/types';

export const BOARD_SIZE = 100;

export const LADDERS: Record<number, number> = {
  4: 23,
  13: 46,
  33: 49,
  42: 63,
  50: 69,
  62: 81,
  74: 92,
};

export const SNAKES: Record<number, number> = {
  27: 9,
  40: 19,
  54: 34,
  66: 45,
  76: 58,
  89: 53,
  95: 72,
};

export const EDU_TILES: number[] = [3, 7, 11, 17, 22, 31, 37, 45, 48, 57, 60, 65, 70, 78, 85, 92, 97];

const EDU_SET = new Set(EDU_TILES);

export type TileType = 'normal' | 'ladder' | 'snake' | 'edu' | 'finish';

/**
 * Classify a tile. Detection order matches the README: ladder → snake → edu.
 * Tile 100 is the finish tile.
 */
export function tileType(n: number): TileType {
  if (n >= BOARD_SIZE) return 'finish';
  if (LADDERS[n] != null) return 'ladder';
  if (SNAKES[n] != null) return 'snake';
  if (EDU_SET.has(n)) return 'edu';
  return 'normal';
}

/** Player-bonus when answering a quiz correctly. */
export const QUIZ_BONUS = 3;

/** Map a tile type to the narration/haptic event color domain. */
export function tileEventOf(n: number): TileEvent {
  switch (tileType(n)) {
    case 'finish':
      return 'finish';
    case 'ladder':
      return 'ladder';
    case 'snake':
      return 'snake';
    case 'edu':
      return 'edu';
    default:
      return 'move';
  }
}

/** Visual palette per tile type (matches the Gameplay prototype). */
export const TILE_PALETTE: Record<
  TileType,
  { bg: string; border: string; icon: string }
> = {
  normal: { bg: '#23233c', border: '#34344f', icon: '' },
  ladder: { bg: 'rgba(42,157,143,0.16)', border: '#2A9D8F', icon: '🪜' },
  snake: { bg: 'rgba(231,111,81,0.16)', border: '#E76F51', icon: '🐍' },
  edu: { bg: 'rgba(98,182,203,0.16)', border: '#62B6CB', icon: '📚' },
  finish: { bg: 'rgba(244,162,97,0.2)', border: '#F4A261', icon: '🏆' },
};

/** Player marker colors (P1..P4). */
export const PLAYER_COLORS = ['#F4A261', '#62B6CB', '#2A9D8F', '#E76F51'];

/** Context color for an event (rings, markers, narration accents). */
export const EVENT_COLOR: Record<TileEvent, string> = {
  idle: '#62B6CB',
  move: '#62B6CB',
  ladder: '#2A9D8F',
  snake: '#E76F51',
  edu: '#62B6CB',
  finish: '#F4A261',
};
