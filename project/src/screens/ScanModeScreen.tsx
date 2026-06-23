import { useState } from 'react';
import { useGame } from '@/store/gameStore';
import { BOARD_SIZE, LADDERS, SNAKES, tileType, type TileType } from '@/data/board';
import { useSwipe } from '@/lib/gestures';
import { narrate } from '@/lib/announce';
import { vibrate, type HapticEvent } from '@/lib/haptics';
import { Cross, HapticWaves, Search, Speaker, ChevronDown } from '@/components/icons';
import { Waveform } from '@/components/Waveform';

interface ScanCard {
  step: number;
  number: number;
  type: TileType;
  icon: string;
  label: string;
  detail: string;
  narration: string;
  accent: string;
  bars: number[];
  dots: string;
  haptic: string;
  hapticEvent: HapticEvent;
}

const TYPE_CFG: Record<
  Exclude<TileType, 'finish'>,
  { icon: string; label: string; accent: string; bars: number[]; dots: string; haptic: string; hapticEvent: HapticEvent }
> = {
  normal: { icon: '', label: 'Kosong', accent: '#6C757D', bars: [13], dots: '•', haptic: 'Getar pendek 1×', hapticEvent: 'empty' },
  ladder: { icon: '🪜', label: 'Tangga!', accent: '#2A9D8F', bars: [8, 13, 18, 24], dots: '• •• •••', haptic: 'Getar naik', hapticEvent: 'ladder' },
  snake: { icon: '🐍', label: 'Ular!', accent: '#E76F51', bars: [24, 18, 13, 8], dots: '••• •• •', haptic: 'Getar turun', hapticEvent: 'snake' },
  edu: { icon: '📚', label: 'Kuis Edukasi', accent: '#62B6CB', bars: [16, 16, 16, 16], dots: '• • • •', haptic: 'Getar berirama', hapticEvent: 'quiz' },
};

function buildCards(cur: number): ScanCard[] {
  const cards: ScanCard[] = [];
  for (let i = 1; i <= 6; i++) {
    const n = cur + i;
    if (n > BOARD_SIZE) break;
    const type = tileType(n);
    const cfgKey: Exclude<TileType, 'finish'> = type === 'finish' ? 'edu' : type;
    const cfg = TYPE_CFG[cfgKey];

    let detail = '';
    let narration = '';
    if (type === 'ladder') {
      const dest = LADDERS[n];
      detail = `Naik ke petak ${dest}`;
      narration = `Di depanmu petak ${n} ada tangga, naik ke petak ${dest}.`;
    } else if (type === 'snake') {
      const dest = SNAKES[n];
      detail = `Turun ke petak ${dest}`;
      narration = `Hati-hati, petak ${n} ada ular, turun ke petak ${dest}.`;
    } else if (type === 'edu') {
      detail = 'Jawab benar untuk bonus maju tiga petak';
      narration = `Petak ${n} ada kuis edukasi, jawab benar untuk bonus.`;
    } else if (type === 'finish') {
      detail = 'Garis akhir!';
      narration = `Petak ${n} adalah garis akhir. Capai petak seratus untuk menang.`;
    } else {
      narration = `Petak ${n} kosong dan aman.`;
    }

    cards.push({
      step: i,
      number: n,
      type,
      icon: cfg.icon,
      label: cfg.label,
      detail,
      narration,
      accent: cfg.accent,
      bars: cfg.bars,
      dots: cfg.dots,
      haptic: cfg.haptic,
      hapticEvent: cfg.hapticEvent,
    });
  }
  return cards;
}

export function ScanModeOverlay() {
  const cur = useGame((s) => s.players[s.currentPlayer]?.position ?? 1);
  const closeScan = useGame((s) => s.closeScan);
  const [focused, setFocused] = useState<number | null>(null);

  const cards = buildCards(cur);
  const swipe = useSwipe({ onSwipeDown: () => closeScan() });

  const focusCard = (c: ScanCard, idx: number) => {
    setFocused((f) => (f === idx ? null : idx));
    vibrate(c.hapticEvent);
    narrate(c.narration);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mode Pindai"
      style={{ position: 'absolute', inset: 0, zIndex: 20, display: 'flex', flexDirection: 'column', padding: '14px 16px 18px', background: 'rgba(20,20,36,0.97)', backdropFilter: 'blur(10px)', animation: 'ts-sheet .35s cubic-bezier(.4,0,.2,1) both' }}
    >
      {/* grab handle + header */}
      <div {...swipe} style={{ flex: 'none', cursor: 'grab' }}>
        <div style={{ width: '44px', height: '5px', borderRadius: '3px', background: 'rgba(255,255,255,0.25)', margin: '0 auto 14px' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Search size={24} color="#62B6CB" />
            <div>
              <h1 style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '24px', color: '#fff' }}>Scan Mode</h1>
              <p style={{ margin: '2px 0 0', fontSize: '13.5px', color: 'rgba(255,255,255,0.6)' }}>Petak di depanmu · 1–6 langkah</p>
            </div>
          </div>
          <button onClick={() => closeScan()} aria-label="Tutup mode pindai" style={{ width: '44px', height: '44px', flex: 'none', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.07)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
            <Cross size={22} color="currentColor" strokeWidth={2.4} />
          </button>
        </div>
      </div>

      {/* legend */}
      <div style={{ flex: 'none', display: 'flex', gap: '14px', margin: '14px 0 12px', paddingBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        {[
          ['#2A9D8F', 'Tangga'],
          ['#E76F51', 'Ular'],
          ['#62B6CB', 'Kuis'],
          ['#6C757D', 'Kosong'],
        ].map(([c, label]) => (
          <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: 'rgba(255,255,255,0.65)' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: c }} />
            {label}
          </span>
        ))}
      </div>

      {/* scan cards */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', padding: '2px 2px 8px' }}>
        {cards.map((c, idx) => {
          const isEvent = c.type !== 'normal';
          const isFocus = focused === idx;
          return (
            <button
              key={c.number}
              onClick={() => focusCard(c, idx)}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'stretch',
                gap: '12px',
                padding: '14px',
                borderRadius: '16px',
                textAlign: 'left',
                width: '100%',
                background: isEvent ? `${c.accent}22` : '#22223a',
                border: `2px solid ${isFocus ? c.accent : isEvent ? `${c.accent}88` : '#33334d'}`,
                opacity: isEvent ? 1 : 0.72,
                cursor: 'pointer',
                transition: 'all .2s ease',
                transform: isFocus ? 'scale(1.02)' : 'scale(1)',
                boxShadow: isFocus ? `0 0 0 3px ${c.accent}44, 0 8px 22px ${c.accent}33` : 'none',
              }}
            >
              {/* step badge */}
              <div style={{ flex: 'none', width: '30px', height: '30px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '14px', color: isEvent ? '#fff' : 'rgba(255,255,255,0.6)', background: isEvent ? c.accent : 'rgba(255,255,255,0.08)', alignSelf: 'flex-start' }}>{c.step}</div>

              {/* content */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '5px', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {isEvent && c.icon && <span aria-hidden style={{ fontSize: '21px', lineHeight: 1 }}>{c.icon}</span>}
                  <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '19px', color: '#fff', whiteSpace: 'nowrap' }}>Petak {c.number}</span>
                  <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '15px', color: c.accent }}>{c.label}</span>
                </div>
                {c.detail && <span style={{ fontSize: '14.5px', fontWeight: 600, color: 'rgba(255,255,255,0.78)' }}>{c.detail}</span>}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                  <Speaker size={15} color="rgba(255,255,255,0.5)" waves={1} />
                  <Waveform color="rgba(255,255,255,0.4)" bars={3} height={15} barWidth={2.5} gap={2} speed={0.8} />
                  <span style={{ fontSize: '12.5px', fontStyle: 'italic', color: 'rgba(255,255,255,0.55)', lineHeight: 1.3 }}>"{c.narration}"</span>
                </div>
              </div>

              {/* haptic visualization */}
              <div style={{ flex: 'none', width: '84px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '7px', paddingLeft: '12px', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>
                <HapticWaves size={20} color={c.accent} />
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '26px' }}>
                  {c.bars.map((h, bi) => (
                    <span key={bi} style={{ width: '4px', height: `${h}px`, background: c.accent, borderRadius: '2px', transformOrigin: 'bottom', animation: `ts-wave .9s ease-in-out ${bi * 0.12}s infinite` }} />
                  ))}
                </div>
                <span style={{ color: c.accent, fontSize: '14px', fontWeight: 800, letterSpacing: '1px', lineHeight: 1 }}>{c.dots}</span>
                <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'rgba(255,255,255,0.5)', textAlign: 'center', lineHeight: 1.2 }}>{c.haptic}</span>
              </div>
            </button>
          );
        })}
        {cards.length === 0 && (
          <p style={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', padding: '24px' }}>Kamu sudah dekat garis akhir!</p>
        )}
      </div>

      {/* bottom hints */}
      <div style={{ flex: 'none', paddingTop: '14px', textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: 'rgba(255,255,255,0.7)' }}>
          <span style={{ display: 'inline-flex', animation: 'ts-arrow 1.4s ease-in-out infinite' }}>
            <ChevronDown size={18} color="currentColor" />
          </span>
          <span style={{ fontSize: '14px', fontWeight: 600 }}>Geser ke bawah untuk kembali bermain</span>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: '12.5px', color: 'rgba(255,255,255,0.4)' }}>Ketuk petak untuk dengar detail lebih lanjut</p>
      </div>
    </div>
  );
}
