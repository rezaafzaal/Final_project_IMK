import { useEffect, useRef, useState } from 'react';
import { useUI } from '@/store/uiStore';
import { narrate } from '@/lib/announce';
import { vibrate } from '@/lib/haptics';
import { useSwipe, useShake } from '@/lib/gestures';
import { ChevronLeft, ChevronRight, Check, PhoneShake, Speaker } from '@/components/icons';
import { Waveform } from '@/components/Waveform';

const ACCENTS = ['#62B6CB', '#F4A261', '#2A9D8F', '#E76F51'];
const LABELS = ['Navigasi', 'Dadu', 'Scan', 'Kuis'];
const DICE_DOTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function TutorialScreen() {
  const go = useUI((s) => s.go);
  const reset = useUI((s) => s.reset);

  const [step, setStep] = useState(1);
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [done, setDone] = useState([false, false, false, false]);

  // step 1
  const [navFocus, setNavFocus] = useState<string | null>(null);
  const navLast = useRef<{ id: string; t: number } | null>(null);
  // step 2
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [diceRolling, setDiceRolling] = useState(false);
  const diceLast = useRef(0);
  const spin = useRef<ReturnType<typeof setInterval> | null>(null);
  // step 3
  const [scanOpen, setScanOpen] = useState(false);
  // step 4
  const [quizSel, setQuizSel] = useState<number | null>(null);
  const [quizConfirmed, setQuizConfirmed] = useState<number | null>(null);
  const [quizTry, setQuizTry] = useState(false);
  const quizLast = useRef(0);

  const accent = ACCENTS[step - 1];

  useEffect(() => {
    const intros = [
      'Tahap 1, Navigasi. Sentuh tombol untuk mendengar labelnya, lalu ketuk dua kali untuk memilih.',
      'Tahap 2, Dadu. Goyangkan HP atau ketuk dua kali lingkaran dadu untuk melempar.',
      'Tahap 3, Scan. Geser ke atas untuk melihat petak di depanmu.',
      'Tahap 4, Kuis. Sentuh pilihan untuk memilih, ketuk dua kali untuk menjawab.',
    ];
    narrate(intros[step - 1], { assertive: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const markDone = (i: number) =>
    setDone((d) => {
      if (d[i]) return d;
      const next = [...d];
      next[i] = true;
      return next;
    });

  // step 1 — navigation practice
  const navTap = (id: string, keyboard: boolean) => {
    if (keyboard) {
      vibrate('confirm');
      setNavFocus(id);
      narrate(`Tombol ${id} dipilih. Bagus!`);
      markDone(0);
      return;
    }
    const now = Date.now();
    if (navLast.current && navLast.current.id === id && now - navLast.current.t < 750) {
      navLast.current = null;
      vibrate('confirm');
      narrate(`Tombol ${id} dipilih. Bagus!`);
      markDone(0);
    } else {
      navLast.current = { id, t: now };
      setNavFocus(id);
      vibrate('tap');
      narrate(`Tombol ${id}. Ketuk dua kali untuk memilih.`);
    }
  };

  // step 2 — dice practice
  const roll = () => {
    if (diceRolling) return;
    setDiceRolling(true);
    vibrate('dice');
    narrate('Melempar dadu.');
    let t = 0;
    if (spin.current) clearInterval(spin.current);
    spin.current = setInterval(() => {
      setDiceValue(1 + Math.floor(Math.random() * 6));
      t += 1;
      if (t > 7) {
        if (spin.current) clearInterval(spin.current);
        const final = 1 + Math.floor(Math.random() * 6);
        setDiceValue(final);
        setDiceRolling(false);
        narrate(`Dadu ${final}! Bagus, itu cara melempar dadu.`);
        markDone(1);
      }
    }, 110);
  };
  const diceTap = (keyboard: boolean) => {
    if (diceRolling) return;
    if (keyboard) {
      roll();
      return;
    }
    const now = Date.now();
    if (now - diceLast.current < 750) {
      diceLast.current = 0;
      roll();
    } else {
      diceLast.current = now;
      vibrate('tap');
      narrate('Lingkaran dadu. Ketuk sekali lagi untuk melempar.');
    }
  };
  useShake(() => {
    if (step === 2 && !diceRolling) roll();
  }, step === 2);

  // step 3 — scan practice
  const scanSwipe = useSwipe({
    onSwipeUp: () => {
      if (!scanOpen) {
        setScanOpen(true);
        vibrate('quiz');
        narrate('Hebat! Sekarang kamu tahu apa yang ada di depan.');
        markDone(2);
      }
    },
  });

  // step 4 — quiz practice
  const quizTap = (i: number, keyboard: boolean) => {
    if (quizConfirmed != null) return;
    const confirm = () => {
      if (i === 1) {
        vibrate('correct');
        setQuizConfirmed(1);
        setQuizTry(false);
        narrate('Benar! Lima. Mantap, kamu siap bermain Tangga Suara!');
        markDone(3);
      } else {
        vibrate('wrong');
        setQuizTry(true);
        setQuizSel(null);
        narrate('Coba lagi. Tidak apa-apa, ini latihan.');
      }
    };
    if (keyboard) {
      confirm();
      return;
    }
    const now = Date.now();
    if (quizSel === i && now - quizLast.current < 750) {
      quizLast.current = 0;
      confirm();
    } else {
      quizLast.current = now;
      setQuizSel(i);
      setQuizTry(false);
      vibrate('tap');
      narrate(`Pilihan ${['A', 'B', 'C'][i]}, ${['4', '5', '6'][i]}.`);
    }
  };

  const canNext = done[step - 1];
  const goStep = (n: number, d: 'fwd' | 'back') => {
    setDir(d);
    setStep(n);
  };
  const next = () => {
    if (!canNext) {
      vibrate('error');
      narrate('Selesaikan latihan ini dulu, ya.', { assertive: true });
      return;
    }
    vibrate('confirm');
    if (step < 4) goStep(step + 1, 'fwd');
    else go('setup');
  };
  const back = () => {
    vibrate('navigate');
    if (step > 1) goStep(step - 1, 'back');
  };
  const skip = () => {
    vibrate('navigate');
    narrate('Tutorial dilewati.', { assertive: true });
    reset('home');
  };

  const slideStyle = { animation: `${dir === 'back' ? 'ts-in-l' : 'ts-in-r'} .3s ease both` };

  const successText =
    step === 1 && done[0]
      ? 'Bagus! Kamu sudah bisa navigasi!'
      : step === 2 && done[1]
        ? `Dadu ${diceValue}! Bagus, itu cara lempar dadu!`
        : step === 3 && done[2]
          ? 'Hebat! Sekarang kamu tahu apa yang ada di depan!'
          : step === 4 && done[3]
            ? 'Mantap! Kamu siap bermain Tangga Suara!'
            : '';
  const successAccent = step === 4 ? '#2A9D8F' : accent;

  return (
    <div style={{ position: 'relative', minHeight: '100dvh', background: '#F8F9FA', display: 'flex', flexDirection: 'column', padding: '16px 18px 22px', overflow: 'hidden' }}>
      {/* skip */}
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '36px' }}>
        <span style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: '#6C757D' }}>Tutorial</span>
        <button onClick={skip} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 12px', border: 'none', background: 'transparent', color: '#6C757D', fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}>
          Lewati Tutorial
          <ChevronRight size={16} />
        </button>
      </div>

      {/* progress */}
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', margin: '14px 2px 4px' }}>
        {LABELS.map((label, i) => {
          const num = i + 1;
          const isCur = num === step;
          const isDone = done[i];
          const a = ACCENTS[i];
          return (
            <div key={label} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flex: 'none' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: isDone ? '#2A9D8F' : isCur ? a : '#E3E8EC', boxShadow: isCur ? `0 0 0 4px ${a}33` : 'none', transition: 'all .25s ease' }}>
                  {isDone ? <Check size={16} /> : <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '15px', color: isCur ? '#fff' : '#9AA4AC' }}>{num}</span>}
                </div>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: isCur ? a : '#9AA4AC', whiteSpace: 'nowrap' }}>{label}</span>
              </div>
              {num < 4 && <div style={{ flex: 1, height: '3px', borderRadius: '2px', margin: '0 6px', marginBottom: '20px', background: isDone ? '#2A9D8F' : '#E3E8EC', transition: 'background .25s ease' }} />}
            </div>
          );
        })}
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* STEP 1 */}
        {step === 1 && (
          <div style={slideStyle}>
            <IllustrationCircle bg="rgba(98,182,203,0.14)">
              <span aria-hidden style={{ fontSize: '42px', lineHeight: 1, animation: 'ts-bob 2.4s ease-in-out infinite' }}>📱</span>
              <span aria-hidden style={{ position: 'absolute', bottom: '14px', right: '18px', fontSize: '26px', animation: 'ts-tap 1.4s ease-in-out infinite' }}>👆</span>
            </IllustrationCircle>
            <StepHeading title="Cara Navigasi Layar" subtitle="Sentuh tombol untuk mendengar labelnya. Ketuk dua kali untuk memilih." />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {[
                { id: 'A', color: '#62B6CB', emoji: '🔵' },
                { id: 'B', color: '#2A9D8F', emoji: '🟢' },
              ].map((b) => {
                const focused = navFocus === b.id;
                return (
                  <div key={b.id} style={{ position: 'relative' }}>
                    {focused && (
                      <div style={{ position: 'absolute', left: 0, right: 0, bottom: '82px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '9px', padding: '11px 14px', borderRadius: '14px', background: '#1B4965', boxShadow: '0 8px 22px rgba(0,0,0,0.18)', animation: 'ts-rise .18s ease-out both', zIndex: 3 }}>
                        <Waveform color="#fff" bars={3} height={14} barWidth={2.5} gap={2} speed={0.7} />
                        <span style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>"Tombol {b.id} — ketuk dua kali untuk memilih"</span>
                      </div>
                    )}
                    <button
                      onClick={(e) => navTap(b.id, e.detail === 0)}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', width: '100%', height: '72px', borderRadius: '20px', border: `2.5px solid ${focused ? b.color : '#E3E8EC'}`, background: focused ? `${b.color}14` : '#fff', color: '#1B4965', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '21px', cursor: 'pointer', transition: 'all .18s ease', transform: focused ? 'scale(1.04)' : 'scale(1)', boxShadow: focused ? `0 0 0 3px ${b.color}33, 0 8px 20px ${b.color}33` : '0 2px 8px rgba(27,73,101,0.05)' }}
                    >
                      <span aria-hidden style={{ fontSize: '22px' }}>{b.emoji}</span>
                      <span style={{ whiteSpace: 'nowrap' }}>Tombol {b.id}</span>
                    </button>
                  </div>
                );
              })}
            </div>
            <p style={{ margin: '16px 0 0', textAlign: 'center', fontSize: '13.5px', fontWeight: 600, color: '#62B6CB' }}>{navFocus ? '👆👆 Ketuk dua kali untuk memilih' : 'Sentuh salah satu tombol untuk mendengarnya'}</p>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div style={slideStyle}>
            <IllustrationCircle bg="rgba(244,162,97,0.16)">
              <span aria-hidden style={{ fontSize: '40px', lineHeight: 1, display: 'inline-block', animation: 'ts-shake-rot 1.2s ease-in-out infinite' }}>📱</span>
            </IllustrationCircle>
            <StepHeading title="Cara Lempar Dadu" subtitle="Goyangkan HP-mu atau ketuk dua kali lingkaran dadu!" />
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
              <div style={{ position: 'relative', width: '150px', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {diceRolling && (
                  <>
                    <span style={{ position: 'absolute', width: '150px', height: '150px', borderRadius: '50%', border: '2px solid #F4A261', animation: 'ts-pulse 1s ease-out infinite' }} />
                    <span style={{ position: 'absolute', width: '150px', height: '150px', borderRadius: '50%', border: '2px solid #F4A261', animation: 'ts-pulse 1s ease-out .5s infinite' }} />
                  </>
                )}
                <button
                  onClick={(e) => diceTap(e.detail === 0)}
                  aria-label="Lingkaran dadu latihan. Ketuk dua kali untuk melempar."
                  style={{ width: '150px', height: '150px', borderRadius: '50%', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(circle at 50% 38%, #fff, #eef1f4)', boxShadow: '0 10px 30px rgba(244,162,97,0.3), inset 0 0 0 3px rgba(244,162,97,0.5)' }}
                >
                  <div style={{ width: '92px', height: '92px', borderRadius: '20px', background: '#F8F9FA', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 0 2px #E3E8EC', animation: diceRolling ? 'ts-spin .35s linear infinite' : 'none' }}>
                    {diceValue != null ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gridTemplateRows: 'repeat(3,1fr)', width: '58px', height: '58px' }}>
                        {Array.from({ length: 9 }, (_, i) => (
                          <span key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {(DICE_DOTS[diceValue] ?? []).includes(i) && <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#1B4965' }} />}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span aria-hidden style={{ fontSize: '46px' }}>🎲</span>
                    )}
                  </div>
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <span aria-hidden style={{ display: 'inline-flex', animation: 'ts-shake-rot 1.4s ease-in-out infinite' }}>
                <PhoneShake size={18} />
              </span>
              <span style={{ fontSize: '14px', fontWeight: 600, color: '#6C757D' }}>Ketuk dua kali lingkaran dadu</span>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div style={slideStyle}>
            <IllustrationCircle bg="rgba(42,157,143,0.14)">
              <span aria-hidden style={{ fontSize: '40px', lineHeight: 1, animation: 'ts-bob 2.4s ease-in-out infinite' }}>🔍</span>
            </IllustrationCircle>
            <StepHeading title="Cara Pakai Scan Mode" subtitle="Geser ke atas sebelum melempar dadu untuk melihat petak di depanmu." />
            <div {...scanSwipe} style={{ position: 'relative', height: '240px', borderRadius: '20px', border: '2px dashed #C5D0D6', background: '#fff', overflow: 'hidden', cursor: 'grab', touchAction: 'pan-y' }}>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '14px', padding: '18px' }}>
                <div style={{ display: 'flex', gap: '8px', opacity: 0.55 }}>
                  {[5, 6, 7].map((n) => (
                    <div key={n} style={{ width: '48px', height: '48px', borderRadius: '12px', border: `2px solid ${n === 6 ? '#62B6CB' : '#E3E8EC'}`, background: n === 6 ? 'rgba(98,182,203,0.1)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Nunito, sans-serif', fontWeight: 800, color: '#1B4965' }}>{n}</div>
                  ))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', color: '#2A9D8F' }}>
                  <span style={{ display: 'inline-flex', animation: 'ts-arrow 1.4s ease-in-out infinite', transform: 'rotate(180deg)' }}>
                    <ChevronLeft size={22} color="currentColor" />
                  </span>
                  <span style={{ fontSize: '13.5px', fontWeight: 700 }}>Geser ke atas di sini</span>
                </div>
              </div>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '12px 14px 16px', background: 'rgba(26,26,46,0.97)', borderTopLeftRadius: '18px', borderTopRightRadius: '18px', transform: scanOpen ? 'translateY(0)' : 'translateY(105%)', transition: 'transform .35s cubic-bezier(.4,0,.2,1)' }}>
                <div style={{ width: '36px', height: '4px', borderRadius: '3px', background: 'rgba(255,255,255,0.3)', margin: '0 auto 12px' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                  <ScanRow icon="🪜" text="Petak 6 — Tangga ke 28" bg="rgba(42,157,143,0.16)" border="#2A9D8F" />
                  <ScanRow icon="📚" text="Petak 7 — Kuis Edukasi" bg="rgba(98,182,203,0.16)" border="#62B6CB" />
                  <ScanRow dot text="Petak 8 — Kosong" bg="rgba(255,255,255,0.06)" border="#3a3a5c" muted />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div style={slideStyle}>
            <IllustrationCircle bg="rgba(231,111,81,0.14)">
              <span aria-hidden style={{ fontSize: '42px', lineHeight: 1, animation: 'ts-bob 2.4s ease-in-out infinite' }}>❓</span>
            </IllustrationCircle>
            <StepHeading title="Cara Menjawab Kuis" subtitle="Geser kiri/kanan untuk memilih, ketuk dua kali untuk konfirmasi." />
            <div style={{ background: '#fff', border: '1px solid #E3E8EC', borderRadius: '18px', padding: '16px', marginBottom: '14px', boxShadow: '0 2px 10px rgba(27,73,101,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '12px' }}>
                <Speaker size={18} color="#E76F51" waves={1} />
                <Waveform color="#E76F51" bars={3} height={16} barWidth={2.5} gap={2.5} speed={0.7} />
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1.2px', color: '#9AA4AC', textTransform: 'uppercase', marginLeft: 'auto' }}>Soal Latihan</span>
              </div>
              <p style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '23px', color: '#1B4965' }}>Berapa hasil dari 2 + 3?</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {['4', '5', '6'].map((text, i) => {
                const isSel = quizConfirmed == null && quizSel === i;
                const isConfirmed = quizConfirmed === i;
                let border = '2px solid #E3E8EC';
                let bg = '#fff';
                let transform = 'scale(1)';
                let boxShadow = '0 2px 8px rgba(27,73,101,0.05)';
                if (isConfirmed) {
                  border = '2.5px solid #2A9D8F';
                  bg = 'rgba(42,157,143,0.12)';
                } else if (isSel) {
                  border = '2.5px solid #E76F51';
                  bg = 'rgba(231,111,81,0.1)';
                  transform = 'scale(1.03)';
                  boxShadow = '0 0 0 3px #E76F5133, 0 8px 20px #E76F5133';
                }
                return (
                  <button
                    key={text}
                    onClick={(e) => quizTap(i, e.detail === 0)}
                    aria-label={`Pilihan ${['A', 'B', 'C'][i]}, ${text}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '14px', width: '100%', height: '68px', padding: '12px 16px', borderRadius: '18px', border, background: bg, transform, boxShadow, cursor: quizConfirmed != null ? 'default' : 'pointer', transition: 'all .18s ease' }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', flex: 'none', borderRadius: '10px', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16px', color: isSel || isConfirmed ? '#fff' : '#6C757D', background: isConfirmed ? '#2A9D8F' : isSel ? '#E76F51' : '#EEF1F4' }}>{['A', 'B', 'C'][i]}</span>
                    <span style={{ flex: 1, textAlign: 'left', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '20px', color: '#1B4965' }}>{text}</span>
                    {isConfirmed && (
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', flex: 'none', borderRadius: '50%', background: '#2A9D8F', animation: 'ts-pop .25s ease-out' }}>
                        <Check size={18} />
                      </span>
                    )}
                    {isSel && <Waveform color="#E76F51" bars={3} height={18} speed={0.6} />}
                  </button>
                );
              })}
            </div>
            {quizTry && <p style={{ margin: '14px 0 0', textAlign: 'center', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16px', color: '#F4A261', animation: 'ts-rise .25s ease-out both' }}>🙂 Coba lagi! Tidak apa-apa, ini latihan.</p>}
            {quizConfirmed == null && quizSel != null && <p style={{ margin: '14px 0 0', textAlign: 'center', fontSize: '13.5px', fontWeight: 700, color: '#E76F51' }}>👆👆 Ketuk dua kali untuk konfirmasi</p>}
          </div>
        )}
      </div>

      {/* success banner */}
      {successText && (
        <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: '12px', marginTop: '16px', padding: '14px 16px', borderRadius: '16px', background: `linear-gradient(135deg,${successAccent},${successAccent}cc)`, boxShadow: `0 8px 22px ${successAccent}44`, animation: 'ts-rise .3s ease-out both' }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', flex: 'none', borderRadius: '50%', background: 'rgba(255,255,255,0.25)', animation: 'ts-pop .3s ease-out' }}>
          <Check size={20} />
        </span>
          <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16.5px', color: '#fff', lineHeight: 1.3 }}>{successText}</span>
        </div>
      )}

      {/* nav buttons */}
      <div style={{ flex: 'none', display: 'flex', gap: '12px', marginTop: '16px' }}>
        {step > 1 && (
          <button onClick={back} style={{ flex: 'none', width: '120px', height: '64px', border: '2px solid #D7DDE2', borderRadius: '20px', background: '#fff', color: '#6C757D', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '17px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <ChevronLeft size={20} />
            Kembali
          </button>
        )}
        <button
          onClick={next}
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            height: '64px',
            border: 'none',
            borderRadius: '20px',
            fontFamily: 'Nunito, sans-serif',
            fontWeight: 800,
            fontSize: '20px',
            cursor: canNext ? 'pointer' : 'not-allowed',
            transition: 'all .2s ease',
            background: canNext ? (step === 4 ? 'linear-gradient(135deg,#34b3a3,#2A9D8F)' : `linear-gradient(135deg,${accent},${accent}dd)`) : '#D7DDE2',
            color: canNext ? (step === 1 || step === 3 ? '#0c2a36' : step === 2 ? '#1B2A3A' : '#fff') : '#9AA4AC',
            boxShadow: canNext ? `0 8px 22px ${accent}55` : 'none',
          }}
        >
          <span>{step === 4 ? '🎮 Mulai Bermain!' : 'Selanjutnya'}</span>
          {step < 4 && <ChevronRight size={22} strokeWidth={2.6} />}
        </button>
      </div>
    </div>
  );
}

function IllustrationCircle({ bg, children }: { bg: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
      <div style={{ position: 'relative', width: '90px', height: '90px', borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
    </div>
  );
}

function StepHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <h2 style={{ margin: '0 0 8px', textAlign: 'center', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '26px', color: '#1B4965' }}>{title}</h2>
      <p style={{ margin: '0 auto 18px', maxWidth: '310px', textAlign: 'center', fontSize: '16px', lineHeight: 1.5, color: '#6C757D' }}>{subtitle}</p>
    </>
  );
}

function ScanRow({ icon, dot, text, bg, border, muted }: { icon?: string; dot?: boolean; text: string; bg: string; border: string; muted?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '12px', background: bg, border: `1.5px solid ${border}` }}>
      {icon && <span aria-hidden style={{ fontSize: '18px' }}>{icon}</span>}
      {dot && <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#6C757D' }} />}
      <span style={{ flex: 1, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '14.5px', color: muted ? 'rgba(255,255,255,0.8)' : '#fff' }}>{text}</span>
    </div>
  );
}
