import { useRef, useState, type TouchEvent } from 'react';
import { useGame } from '@/store/gameStore';
import { BOARD_SIZE, EVENT_COLOR, PLAYER_COLORS, TILE_PALETTE, tileType } from '@/data/board';
import { useSwipe, useShake, requestMotionPermission } from '@/lib/gestures';
import { narrate } from '@/lib/announce';
import { vibrate } from '@/lib/haptics';
import { PhoneShake } from '@/components/icons';
import { NarrationBar } from '@/components/NarrationBar';
import { ScanModeOverlay } from './ScanModeScreen';
import { KuisScreen } from './KuisScreen';

const TILE = 88;
const GAP = 12;
const HALF = 179;
const DICE_DOTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function GameplayScreen() {
  const players = useGame((s) => s.players);
  const currentPlayer = useGame((s) => s.currentPlayer);
  const dice = useGame((s) => s.dice);
  const phase = useGame((s) => s.phase);
  const event = useGame((s) => s.event);
  const scanOpen = useGame((s) => s.scanOpen);
  const quizOpen = useGame((s) => s.quiz !== null);
  const rollDice = useGame((s) => s.rollDice);
  const openScan = useGame((s) => s.openScan);
  const announceStatus = useGame((s) => s.announceStatus);

  const [diceArmed, setDiceArmed] = useState(false);
  const lastDiceTap = useRef(0);

  const cur = players[currentPlayer]?.position ?? 1;
  const evColor = EVENT_COLOR[event] ?? '#62B6CB';
  const isRolling = phase === 'rolling';

  useShake(() => {
    if (phase === 'idle' && !scanOpen && !quizOpen) rollDice();
  }, true);

  const swipe = useSwipe({
    onSwipeUp: () => {
      if (phase === 'idle' && !scanOpen && !quizOpen) openScan();
    },
  });

  const onTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 2) {
      announceStatus();
    }
  };

  const handleDiceTap = (keyboard: boolean) => {
    if (isRolling || phase !== 'idle' || scanOpen || quizOpen) return;
    // First dice interaction is a user gesture — a good moment to ask for
    // motion access so "shake to roll" can work on iOS.
    void requestMotionPermission();
    if (keyboard) {
      rollDice();
      setDiceArmed(false);
      return;
    }
    const now = Date.now();
    if (now - lastDiceTap.current < 700) {
      lastDiceTap.current = 0;
      setDiceArmed(false);
      rollDice();
    } else {
      lastDiceTap.current = now;
      setDiceArmed(true);
      vibrate('tap');
      narrate('Lingkaran dadu aktif. Ketuk sekali lagi untuk melempar dadu.');
    }
  };

  const tx = HALF - TILE / 2 - (cur - 1) * (TILE + GAP);
  const turnColor = PLAYER_COLORS[currentPlayer] ?? '#62B6CB';

  return (
    <div
      {...swipe}
      onTouchStart={onTouchStart}
      style={{ position: 'relative', minHeight: '100dvh', background: 'linear-gradient(180deg,#1A1A2E 0%,#16162a 100%)', display: 'flex', flexDirection: 'column', padding: '16px 16px 18px', overflow: 'hidden', touchAction: 'pan-y' }}
    >
      {/* STATUS BAR */}
      <div style={{ flex: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {players.map((p, i) => (
              <div key={p.id} style={tokenStyle(p.color, currentPlayer === i)}>{p.id}</div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '999px', color: turnColor, background: `${turnColor}1f`, border: `1.5px solid ${turnColor}`, whiteSpace: 'nowrap', animation: 'ts-glow 2s ease-in-out infinite' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'currentColor' }} />
            <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '15px' }}>Giliran: {players[currentPlayer]?.name}</span>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            announceStatus();
          }}
          aria-label="Dengar status lengkap"
          style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '12px', width: '100%', background: 'transparent', border: 'none', padding: 0, cursor: 'pointer' }}
        >
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(255,255,255,0.75)', whiteSpace: 'nowrap' }}>Petak {cur} dari 100</span>
          <span style={{ flex: 1, height: '7px', borderRadius: '4px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
            <span style={{ display: 'block', width: `${(cur / BOARD_SIZE) * 100}%`, height: '100%', borderRadius: '4px', background: 'linear-gradient(90deg,#62B6CB,#F4A261)', transition: 'width .6s ease' }} />
          </span>
        </button>
      </div>

      {/* BOARD */}
      <div style={{ flex: 'none', position: 'relative', height: '148px', margin: '18px 0 6px', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: `${GAP}px`, transform: `translateX(${tx}px)`, transition: 'transform .6s cubic-bezier(.4,0,.2,1)', willChange: 'transform' }}>
          {Array.from({ length: BOARD_SIZE }, (_, idx) => {
            const n = idx + 1;
            const type = tileType(n);
            const pal = TILE_PALETTE[type];
            const dist = Math.abs(n - cur);
            const op = dist > 3 ? 0.28 : 1 - dist * 0.2;
            const here = players.filter((p) => p.position === n);
            return (
              <div
                key={n}
                style={{ width: `${TILE}px`, height: `${TILE}px`, flex: 'none', borderRadius: '18px', background: pal.bg, border: `2px solid ${pal.border}`, opacity: op, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', position: 'relative', transition: 'opacity .4s ease' }}
              >
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '22px', color: '#fff' }}>{n}</span>
                {pal.icon && <span aria-hidden style={{ fontSize: '20px', lineHeight: 1 }}>{pal.icon}</span>}
                <div style={{ position: 'absolute', bottom: '6px', display: 'flex', gap: '4px' }}>
                  {here.map((p) => (
                    <span key={p.id} style={{ width: '13px', height: '13px', borderRadius: '50%', background: p.color, border: '2px solid #1A1A2E', boxShadow: `0 0 8px ${p.color}` }} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* center focus marker */}
        <div style={{ position: 'absolute', left: '50%', top: '50%', width: '100px', height: '100px', marginLeft: '-50px', marginTop: '-50px', borderRadius: '24px', border: `3px solid ${evColor}`, boxShadow: `0 0 26px ${evColor}, inset 0 0 16px ${evColor}55`, pointerEvents: 'none', zIndex: 3, transition: 'border-color .3s ease, box-shadow .3s ease' }} />

        {event === 'ladder' && <Particles dir="up" />}
        {event === 'snake' && <Particles dir="down" />}
      </div>

      {/* DICE AREA */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '14px', position: 'relative' }}>
        <div style={{ position: 'relative', width: '160px', height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isRolling && (
            <>
              <span style={{ position: 'absolute', width: '160px', height: '160px', borderRadius: '50%', border: '2px solid #F4A261', animation: 'ts-pulse 1s ease-out infinite' }} />
              <span style={{ position: 'absolute', width: '160px', height: '160px', borderRadius: '50%', border: '2px solid #F4A261', animation: 'ts-pulse 1s ease-out .5s infinite' }} />
            </>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDiceTap(e.detail === 0);
            }}
            aria-label="Lingkaran dadu. Ketuk dua kali untuk melempar."
            style={{ width: '160px', height: '160px', borderRadius: '50%', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', background: 'radial-gradient(circle at 50% 38%, #2c2c48, #1e1e34)', boxShadow: diceArmed ? `0 0 0 4px ${evColor}88, 0 0 44px ${evColor}aa` : '0 10px 30px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(255,255,255,0.06)', transition: 'box-shadow .2s ease' }}
          >
            <div style={{ width: '96px', height: '96px', borderRadius: '22px', background: '#F8F9FA', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 16px rgba(0,0,0,0.45)', animation: isRolling ? 'ts-spin .35s linear infinite' : 'none' }}>
              {dice != null ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gridTemplateRows: 'repeat(3,1fr)', width: '64px', height: '64px' }}>
                  {Array.from({ length: 9 }, (_, i) => (
                    <span key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {(DICE_DOTS[dice] ?? []).includes(i) && <span style={{ width: '13px', height: '13px', borderRadius: '50%', background: '#1B4965' }} />}
                    </span>
                  ))}
                </div>
              ) : (
                <span aria-hidden style={{ fontSize: '50px', lineHeight: 1 }}>🎲</span>
              )}
            </div>
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span aria-hidden style={{ display: 'inline-flex', animation: 'ts-shake-rot 1.4s ease-in-out infinite' }}>
            <PhoneShake size={20} />
          </span>
          <span style={{ fontSize: '14px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>Ketuk dua kali atau goyangkan HP untuk melempar dadu</span>
        </div>
      </div>

      {/* ACTION HINTS */}
      <div style={{ flex: 'none', display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: '12px' }}>
        <span style={hintChip}>↑ Geser atas: Mode Pindai</span>
        <span style={hintChip}>👆👆 Dua jari: Status</span>
      </div>

      <NarrationBar />

      {scanOpen && <ScanModeOverlay />}
      {quizOpen && <KuisScreen />}
    </div>
  );
}

function tokenStyle(color: string, active: boolean) {
  return {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'Nunito, sans-serif',
    fontWeight: 800,
    fontSize: '18px',
    color: '#fff',
    background: color,
    border: '2px solid ' + (active ? '#fff' : 'transparent'),
    boxShadow: active ? `0 0 16px ${color}` : 'none',
    transform: active ? 'scale(1.08)' : 'scale(1)',
    opacity: active ? 1 : 0.5,
    transition: 'all .25s ease',
  };
}

const hintChip = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '7px 12px',
  borderRadius: '999px',
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.1)',
  fontSize: '12.5px',
  fontWeight: 600,
  color: 'rgba(255,255,255,0.75)',
} as const;

function Particles({ dir }: { dir: 'up' | 'down' }) {
  const anim = dir === 'up' ? 'ts-up' : 'ts-down';
  const glyph = dir === 'up' ? '⬆' : '⬇';
  const parts = [
    { left: 0, size: 18, dur: 0.9, delay: 0, char: glyph },
    { left: 22, size: 14, dur: 1.1, delay: 0.1, char: '✦' },
    { left: 44, size: 18, dur: 0.8, delay: 0.15, char: glyph },
    { left: 13, size: 13, dur: 1, delay: 0.2, char: '✦' },
    { left: 34, size: 13, dur: 1.2, delay: 0.05, char: '✦' },
  ];
  return (
    <div aria-hidden style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: '-30px', marginTop: '-30px', pointerEvents: 'none', zIndex: 4 }}>
      {parts.map((p, i) => (
        <span key={i} style={{ position: 'absolute', left: `${p.left}px`, fontSize: `${p.size}px`, animation: `${anim} ${p.dur}s ease-out ${p.delay}s forwards` }}>{p.char}</span>
      ))}
    </div>
  );
}
