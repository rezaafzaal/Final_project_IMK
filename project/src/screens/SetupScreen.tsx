import { useEffect, useState } from 'react';
import { useUI } from '@/store/uiStore';
import { useGame } from '@/store/gameStore';
import { getQuestionRepo } from '@/repo';
import { narrate } from '@/lib/announce';
import { vibrate } from '@/lib/haptics';
import { useSwipe } from '@/lib/gestures';
import {
  CATEGORY_ICON,
  CATEGORY_LABEL,
  DIFFICULTY_AGE,
  DIFFICULTY_LABEL,
  type Category,
  type Difficulty,
  type NumPlayers,
} from '@/types';
import { ChevronLeft, ChevronRight, Check, Speaker, User } from '@/components/icons';
import { Waveform } from '@/components/Waveform';

const CATEGORIES: Category[] = ['umum', 'matematika', 'mandiri'];
const DIFFICULTIES: Difficulty[] = ['mudah', 'sedang', 'sulit'];
const DIFFICULTY_STARS: Record<Difficulty, string> = { mudah: '⭐', sedang: '⭐⭐', sulit: '⭐⭐⭐' };

export function SetupScreen() {
  const go = useUI((s) => s.go);
  const back = useUI((s) => s.back);
  const startGame = useGame((s) => s.startGame);

  const [step, setStep] = useState(1);
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [players, setPlayers] = useState<NumPlayers>(2);
  const [cats, setCats] = useState<Category[]>([]);
  const [level, setLevel] = useState<Difficulty | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (step === 1) narrate(`Langkah 1 dari 3. Berapa pemain? Geser atau tekan untuk mengubah. Saat ini ${players} pemain.`, { assertive: true });
    else if (step === 2) narrate('Langkah 2 dari 3. Pilih kategori soal. Boleh pilih lebih dari satu.', { assertive: true });
    else narrate('Langkah 3 dari 3. Pilih tingkat kesulitan sesuai usia pemain.', { assertive: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const inc = () => {
    setPlayers((p) => {
      const next = Math.min(4, p + 1) as NumPlayers;
      if (next !== p) {
        vibrate('tap');
        narrate(`${next} pemain.`);
      }
      return next;
    });
  };
  const dec = () => {
    setPlayers((p) => {
      const next = Math.max(1, p - 1) as NumPlayers;
      if (next !== p) {
        vibrate('tap');
        narrate(`${next} pemain.`);
      }
      return next;
    });
  };

  const swipe = useSwipe({ onSwipeLeft: dec, onSwipeRight: inc });

  const toggleCat = (c: Category) => {
    vibrate('tap');
    setCats((prev) => {
      const has = prev.includes(c);
      const next = has ? prev.filter((x) => x !== c) : [...prev, c];
      narrate(`${CATEGORY_LABEL[c]} ${has ? 'dihapus' : 'dipilih'}.`);
      return next;
    });
  };

  const chooseLevel = (d: Difficulty) => {
    vibrate('tap');
    setLevel(d);
    narrate(`${DIFFICULTY_LABEL[d]} dipilih, ${DIFFICULTY_AGE[d]}.`);
  };

  const canNext = step === 1 ? true : step === 2 ? cats.length > 0 : !!level;

  const goStep = (n: number, d: 'fwd' | 'back') => {
    setDir(d);
    setStep(n);
  };

  const onBack = () => {
    vibrate('navigate');
    if (step > 1) goStep(step - 1, 'back');
    else back();
  };

  const onNext = async () => {
    if (!canNext) {
      vibrate('error');
      narrate(step === 2 ? 'Pilih minimal satu kategori dulu.' : 'Pilih satu tingkat kesulitan dulu.', { assertive: true });
      return;
    }
    vibrate('confirm');
    if (step < 3) {
      goStep(step + 1, 'fwd');
      return;
    }
    // Start the game.
    setStarting(true);
    narrate('Menyiapkan papan permainan.', { assertive: true });
    const all = await getQuestionRepo().list();
    const config = { numPlayers: players, categories: cats, difficulty: level! };
    startGame(config, all);
    go('gameplay');
  };

  const dotStyle = (n: number) => {
    if (n === step) return { width: '30px', height: '10px', borderRadius: '999px', background: '#F4A261', transition: 'all .25s ease' };
    if (n < step) return { width: '10px', height: '10px', borderRadius: '999px', background: '#2A9D8F', transition: 'all .25s ease' };
    return { width: '10px', height: '10px', borderRadius: '999px', background: '#D2DAE0', transition: 'all .25s ease' };
  };

  const slideAnim = { animation: `${dir === 'back' ? 'ts-in-l' : 'ts-in-r'} .3s ease both` };

  return (
    <div style={{ position: 'relative', minHeight: '100dvh', background: '#F8F9FA', display: 'flex', flexDirection: 'column', padding: '18px 20px 24px', overflow: 'hidden' }}>
      {starting && (
        <div style={{ position: 'absolute', top: '70px', left: '20px', right: '20px', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '9px', padding: '14px 18px', borderRadius: '16px', background: '#1B4965', color: '#fff', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '17px', boxShadow: '0 12px 30px rgba(27,73,101,0.35)', animation: 'ts-toast .25s ease-out both' }}>
          🎮&nbsp; Menyiapkan papan permainan…
        </div>
      )}

      {/* TOP BAR */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', height: '48px' }}>
        <button onClick={onBack} aria-label="Kembali" style={{ width: '48px', height: '48px', flex: 'none', borderRadius: '14px', border: '1.5px solid #E3E8EC', background: '#fff', color: '#1B4965', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
          <ChevronLeft size={24} />
        </button>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '9px' }}>
          {[1, 2, 3].map((n) => (
            <span key={n} style={dotStyle(n)} />
          ))}
        </div>
        <div style={{ width: '48px', flex: 'none' }} />
      </div>

      <div style={{ textAlign: 'center', marginTop: '8px' }}>
        <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#62B6CB' }}>Langkah {step} dari 3</p>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', paddingTop: '14px' }}>
        {/* STEP 1 — players */}
        {step === 1 && (
          <div style={slideAnim}>
            <h2 style={{ margin: '0 0 8px', textAlign: 'center', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '30px', color: '#1B4965' }}>Berapa pemain?</h2>
            <p style={{ margin: '0 0 26px', textAlign: 'center', fontSize: '15px', color: '#6C757D' }}>Geser untuk menambah atau mengurangi</p>

            <div {...swipe} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '18px', marginBottom: '8px', touchAction: 'pan-y' }}>
              <button onClick={dec} aria-label="Kurangi pemain" disabled={players <= 1} style={arrowStyle(players <= 1, 'left')}>
                <ChevronLeft size={30} strokeWidth={2.6} />
              </button>
              <div style={{ width: '150px', height: '150px', borderRadius: '50%', background: '#fff', border: '3px solid #62B6CB', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(98,182,203,0.25)' }}>
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '84px', color: '#1B4965', lineHeight: 1 }}>{players}</span>
              </div>
              <button onClick={inc} aria-label="Tambah pemain" disabled={players >= 4} style={arrowStyle(players >= 4, 'right')}>
                <ChevronRight size={30} strokeWidth={2.6} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', margin: '24px 0 28px' }}>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} style={avatarStyle(i <= players)}>
                  <User size={26} color="#fff" />
                </div>
              ))}
            </div>

            <HintPill accent="#62B6CB" text={`${players} pemain dipilih`} />
          </div>
        )}

        {/* STEP 2 — categories */}
        {step === 2 && (
          <div style={slideAnim}>
            <h2 style={{ margin: '0 0 8px', textAlign: 'center', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '30px', color: '#1B4965' }}>Pilih kategori</h2>
            <p style={{ margin: '0 0 22px', textAlign: 'center', fontSize: '15px', color: '#6C757D' }}>Boleh pilih lebih dari satu</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {CATEGORIES.map((c) => {
                const sel = cats.includes(c);
                return (
                  <button key={c} onClick={() => toggleCat(c)} aria-pressed={sel} style={selectCardStyle(sel, '#2A9D8F')}>
                    <span aria-hidden style={{ fontSize: '30px', lineHeight: 1 }}>{CATEGORY_ICON[c]}</span>
                    <span style={{ flex: 1, textAlign: 'left', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '20px', color: '#1B4965' }}>{CATEGORY_LABEL[c]}</span>
                    {sel && (
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '50%', background: '#2A9D8F', animation: 'ts-pop .2s ease-out' }}>
                        <Check size={18} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div style={{ marginTop: '24px' }}>
              <HintPill accent="#62B6CB" text={cats.length ? `${cats.length} kategori dipilih` : 'Belum ada kategori dipilih'} />
            </div>
          </div>
        )}

        {/* STEP 3 — difficulty */}
        {step === 3 && (
          <div style={slideAnim}>
            <h2 style={{ margin: '0 0 8px', textAlign: 'center', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '30px', color: '#1B4965' }}>Tingkat kesulitan</h2>
            <p style={{ margin: '0 0 22px', textAlign: 'center', fontSize: '15px', color: '#6C757D' }}>Sesuaikan dengan usia pemain</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {DIFFICULTIES.map((d) => {
                const sel = level === d;
                return (
                  <button key={d} onClick={() => chooseLevel(d)} aria-pressed={sel} style={selectCardStyle(sel, '#F4A261')}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '3px', flex: 1 }}>
                      <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '21px', color: '#1B4965' }}>{DIFFICULTY_STARS[d]} {DIFFICULTY_LABEL[d]}</span>
                      <span style={{ fontSize: '14px', color: '#6C757D' }}>{DIFFICULTY_AGE[d]}</span>
                    </div>
                    {sel && (
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '50%', background: '#F4A261', animation: 'ts-pop .2s ease-out' }}>
                        <Check size={18} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div style={{ marginTop: '24px' }}>
              <HintPill accent="#F4A261" text={level ? `${DIFFICULTY_LABEL[level]} dipilih` : 'Pilih satu tingkat'} />
            </div>
          </div>
        )}
      </div>

      <button
        onClick={onNext}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          width: '100%',
          height: '72px',
          marginTop: '16px',
          border: 'none',
          borderRadius: '24px',
          fontFamily: 'Nunito, sans-serif',
          fontWeight: 800,
          fontSize: '22px',
          cursor: canNext ? 'pointer' : 'not-allowed',
          transition: 'all .2s ease',
          background: canNext ? 'linear-gradient(135deg,#F6AE72,#F4A261,#ec8f4c)' : '#D7DDE2',
          color: canNext ? '#1B2A3A' : '#9AA4AC',
          boxShadow: canNext ? '0 8px 22px rgba(244,162,97,0.4)' : 'none',
        }}
      >
        <span>{step === 3 ? 'Mulai!' : 'Lanjut'}</span>
        {canNext && <ChevronRight size={24} strokeWidth={2.6} />}
      </button>
    </div>
  );
}

function arrowStyle(disabled: boolean, dirSide: 'left' | 'right') {
  return {
    width: '60px',
    height: '60px',
    flex: 'none' as const,
    borderRadius: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: disabled ? 'not-allowed' : 'pointer',
    padding: 0,
    border: 'none',
    background: disabled ? '#EAEEF1' : '#62B6CB',
    color: disabled ? '#C0C8CF' : '#fff',
    animation: disabled ? 'none' : `${dirSide === 'left' ? 'ts-nudge-l' : 'ts-nudge'} 1.6s ease-in-out infinite`,
  };
}

function avatarStyle(active: boolean) {
  return active
    ? { width: '52px', height: '52px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#62B6CB,#1B4965)', boxShadow: '0 5px 14px rgba(27,73,101,0.3)', transition: 'all .25s ease' }
    : { width: '52px', height: '52px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#E3E8EC', transform: 'scale(0.8)', opacity: 0.55, transition: 'all .25s ease' };
}

function selectCardStyle(sel: boolean, color: string) {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    width: '100%',
    minHeight: '74px',
    padding: '14px 18px',
    borderRadius: '16px',
    cursor: 'pointer',
    textAlign: 'left' as const,
    transition: 'all .18s ease',
    background: sel ? `${color}14` : '#fff',
    border: sel ? `2.5px solid ${color}` : '2px solid #E3E8EC',
    boxShadow: sel ? `0 6px 18px ${color}33` : '0 2px 8px rgba(27,73,101,0.06)',
  };
}

function HintPill({ accent, text }: { accent: string; text: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 18px', background: '#1B4965', borderRadius: '18px', boxShadow: '0 6px 18px rgba(27,73,101,0.25)' }}>
        <Speaker size={20} color={accent} waves={1} />
        <Waveform color={accent} bars={3} height={18} gap={2.5} speed={0.7} />
        <span style={{ fontSize: '16px', fontWeight: 700, color: '#fff' }}>{text}</span>
        <span style={{ position: 'absolute', bottom: '-7px', left: '50%', marginLeft: '-7px', width: '14px', height: '14px', background: '#1B4965', transform: 'rotate(45deg)' }} />
      </div>
    </div>
  );
}
