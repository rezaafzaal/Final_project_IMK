import { useRef, useState } from 'react';
import { useUI, type Screen } from '@/store/uiStore';
import { useSettings } from '@/store/settingsStore';
import { useTouchToHear } from '@/lib/useTouchToHear';
import { narrate } from '@/lib/announce';
import { vibrate } from '@/lib/haptics';
import { AudioPulseRing } from '@/components/AudioPulseRing';
import { EqualizerBars, Waveform } from '@/components/Waveform';
import { Speaker, SpeakerOff } from '@/components/icons';

interface HomeButton {
  id: string;
  emoji: string;
  label: string;
  accent: string;
  fg: string;
  background: string;
  border?: string;
  toast: string;
  go: Screen;
}

const BUTTONS: HomeButton[] = [
  {
    id: 'play',
    emoji: '🎮',
    label: 'Mulai Bermain',
    accent: '#F4A261',
    fg: '#1B2A3A',
    background: 'linear-gradient(135deg,#F6AE72 0%,#F4A261 55%,#ec8f4c 100%)',
    toast: '▶ Memulai permainan…',
    go: 'setup',
  },
  {
    id: 'tutorial',
    emoji: '📖',
    label: 'Tutorial',
    accent: '#62B6CB',
    fg: '#0c2a36',
    background: 'linear-gradient(135deg,#7AC4D6 0%,#62B6CB 55%,#4ea3ba 100%)',
    toast: '📖 Membuka tutorial…',
    go: 'tutorial',
  },
  {
    id: 'settings',
    emoji: '⚙️',
    label: 'Pengaturan',
    accent: '#FFFFFF',
    fg: '#fff',
    background: 'rgba(255,255,255,0.05)',
    border: '2px solid rgba(255,255,255,0.32)',
    toast: '⚙️ Membuka pengaturan…',
    go: 'settings',
  },
];

export function HomeScreen() {
  const go = useUI((s) => s.go);
  const musicOn = useSettings((s) => s.musicOn);
  const toggleMusic = useSettings((s) => s.toggleMusic);
  const { focusedId, tap, clear } = useTouchToHear();
  const [toast, setToast] = useState<HomeButton | null>(null);
  const navTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const confirm = (b: HomeButton) => {
    vibrate('confirm');
    setToast(b);
    narrate(`${b.label}.`, { assertive: true });
    if (navTimer.current) clearTimeout(navTimer.current);
    navTimer.current = setTimeout(() => go(b.go), 650);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) clear();
      }}
      style={{
        position: 'relative',
        minHeight: '100dvh',
        background: 'linear-gradient(180deg,#1B4965 0%,#163d56 42%,#1A1A2E 100%)',
        display: 'flex',
        flexDirection: 'column',
        padding: '22px 22px 26px',
        overflow: 'hidden',
      }}
    >
      {/* Toast confirmation */}
      {toast && (
        <div
          style={{
            position: 'absolute',
            top: '64px',
            left: '22px',
            right: '22px',
            zIndex: 5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '14px 18px',
            borderRadius: '16px',
            background: toast.accent,
            color: toast.fg,
            fontFamily: 'Nunito, sans-serif',
            fontWeight: 800,
            fontSize: '17px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
            animation: 'ts-toast .25s ease-out both',
          }}
        >
          {toast.toast}
        </div>
      )}

      {/* TOP BAR */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '52px', zIndex: 2 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '7px 13px',
            borderRadius: '999px',
            background: 'rgba(255,255,255,0.07)',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#2A9D8F', boxShadow: '0 0 8px #2A9D8F' }} />
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'rgba(255,255,255,0.78)', letterSpacing: '0.2px' }}>Mode Suara</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {musicOn && <EqualizerBars color="#62B6CB" />}
          <button
            onClick={(e) => {
              e.stopPropagation();
              vibrate('tap');
              toggleMusic();
              narrate(useSettings.getState().musicOn ? 'Musik latar dinyalakan.' : 'Musik latar dimatikan.');
            }}
            aria-label={musicOn ? 'Musik latar menyala, matikan' : 'Musik latar mati, nyalakan'}
            aria-pressed={musicOn}
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.16)',
              background: 'rgba(255,255,255,0.08)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            {musicOn ? <Speaker size={24} color="#62B6CB" /> : <SpeakerOff size={24} />}
          </button>
        </div>
      </div>

      {/* LOGO / AUDIO PULSE RING */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '18px', zIndex: 1 }}>
        <AudioPulseRing>
          <Speaker size={46} color="#fff" />
        </AudioPulseRing>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '42px', color: '#fff', letterSpacing: '-0.5px', lineHeight: 1, whiteSpace: 'nowrap' }}>
            Tangga Suara
          </h1>
          <p style={{ margin: '12px 0 0', fontSize: '16px', fontWeight: 500, color: 'rgba(255,255,255,0.72)', letterSpacing: '0.2px' }}>
            Bermain &amp; Belajar dengan Suara
          </p>
        </div>
      </div>

      {/* BUTTONS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', zIndex: 1 }}>
        {BUTTONS.map((b) => {
          const focused = focusedId === b.id;
          return (
            <div key={b.id} style={{ position: 'relative' }}>
              {focused && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: '90px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '11px 14px',
                    background: '#0e1626',
                    border: `1px solid ${b.accent}80`,
                    borderRadius: '14px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                    animation: 'ts-float-in .18s ease-out both',
                  }}
                >
                  <Speaker size={20} color={b.accent} waves={1} />
                  <Waveform color={b.accent} bars={4} height={22} speed={0.7} />
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#fff', lineHeight: 1.35 }}>
                    "{b.label}" — ketuk dua kali untuk memilih
                  </span>
                </div>
              )}
              <div
                style={{
                  transition: 'transform .18s ease, box-shadow .25s ease',
                  borderRadius: '24px',
                  transform: focused ? 'scale(1.05)' : undefined,
                  boxShadow: focused ? `0 0 0 4px ${b.accent}55, 0 0 34px ${b.accent}99` : undefined,
                }}
              >
                <button
                  aria-label={`${b.label}. Ketuk dua kali untuk memilih.`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (e.detail === 0) {
                      // keyboard / assistive tech activation → execute immediately
                      confirm(b);
                    } else {
                      tap(b.id, { hear: () => narrate(`${b.label}.`), confirm: () => confirm(b) });
                    }
                  }}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    width: '100%',
                    height: '80px',
                    border: b.border ?? 'none',
                    borderRadius: '24px',
                    background: b.background,
                    color: b.fg,
                    fontFamily: 'Nunito, sans-serif',
                    fontWeight: 800,
                    fontSize: '22px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '13px',
                    cursor: 'pointer',
                  }}
                >
                  <span aria-hidden style={{ fontSize: '27px', lineHeight: 1 }}>{b.emoji}</span>
                  <span>{b.label}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* FOOTER */}
      <div style={{ textAlign: 'center', marginTop: '22px', zIndex: 1 }}>
        <p style={{ margin: 0, fontSize: '14px', fontWeight: 500, color: 'rgba(255,255,255,0.62)', lineHeight: 1.4 }}>
          Sentuh tombol untuk mendengar, ketuk dua kali untuk memilih
        </p>
        <p style={{ margin: '8px 0 0', fontSize: '13px', fontWeight: 500, color: 'rgba(255,255,255,0.38)' }}>
          🎧 Gunakan headphone untuk pengalaman terbaik
        </p>
      </div>
    </div>
  );
}
