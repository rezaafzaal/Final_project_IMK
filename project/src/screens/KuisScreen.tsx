import { useMemo, useRef, useState } from 'react';
import { useGame } from '@/store/gameStore';
import { CATEGORY_COLOR, CATEGORY_LABEL } from '@/types';
import { narrate } from '@/lib/announce';
import { vibrate } from '@/lib/haptics';
import { AudioPulseRing } from '@/components/AudioPulseRing';
import { Waveform } from '@/components/Waveform';
import { Speaker, Check, Cross } from '@/components/icons';

const LETTERS = ['A', 'B', 'C'];

export function KuisScreen() {
  const quiz = useGame((s) => s.quiz);
  const answerQuiz = useGame((s) => s.answerQuiz);
  const continueAfterQuiz = useGame((s) => s.continueAfterQuiz);

  const [selected, setSelected] = useState<number | null>(null);
  const lastTap = useRef<{ i: number; t: number } | null>(null);

  const confetti = useMemo(() => makeConfetti(), []);

  if (!quiz) return null;
  const { question, answered, chosenIndex, correct } = quiz;

  const phase: 'questioning' | 'correct' | 'incorrect' = !answered ? 'questioning' : correct ? 'correct' : 'incorrect';
  const phaseColor = phase === 'correct' ? '#2A9D8F' : phase === 'incorrect' ? '#F4A261' : '#62B6CB';
  const catColor = CATEGORY_COLOR[question.category];

  const onOption = (i: number, keyboard: boolean) => {
    if (answered) return;
    if (keyboard) {
      answerQuiz(i);
      return;
    }
    const now = Date.now();
    if (lastTap.current && lastTap.current.i === i && now - lastTap.current.t < 750) {
      lastTap.current = null;
      answerQuiz(i);
    } else {
      lastTap.current = { i, t: now };
      setSelected(i);
      vibrate('tap');
      narrate(`Pilihan ${LETTERS[i]}, ${question.options[i]}.`);
    }
  };

  const title = phase === 'correct' ? 'Jawaban Benar!' : phase === 'incorrect' ? 'Coba Lagi Nanti' : 'Petak Edukasi!';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kuis edukasi"
      style={{ position: 'absolute', inset: 0, zIndex: 30, background: 'linear-gradient(180deg,#1A1A2E 0%,#16162a 100%)', display: 'flex', flexDirection: 'column', padding: '20px 18px 22px', overflow: 'hidden' }}
    >
      {/* phase tint */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          transition: 'opacity .4s ease',
          opacity: phase === 'questioning' ? 0 : 1,
          background:
            phase === 'correct'
              ? 'radial-gradient(circle at 50% 20%, rgba(42,157,143,0.28), transparent 65%)'
              : 'radial-gradient(circle at 50% 20%, rgba(244,162,97,0.2), transparent 65%)',
        }}
      />

      {/* confetti on correct */}
      {phase === 'correct' && (
        <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5, overflow: 'hidden' }}>
          {confetti.map((c, i) => (
            <span key={i} style={c.style}>{c.char}</span>
          ))}
        </div>
      )}

      {/* HEADER */}
      <div style={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', zIndex: 6 }}>
        <AudioPulseRing
          size={96}
          ringSize={64}
          coreSize={70}
          pulseDuration={2.6}
          ringColors={[phaseColor, phaseColor]}
          coreGradient={`radial-gradient(circle at 36% 30%, ${phaseColor}, #1B4965 80%)`}
          glowColor={`${phaseColor}88`}
        >
          <span aria-hidden style={{ fontSize: '34px', lineHeight: 1 }}>📚</span>
        </AudioPulseRing>
        <h1 style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '26px', color: '#fff', textAlign: 'center' }}>{title}</h1>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '6px 14px', borderRadius: '999px', background: `${catColor}29`, border: `1px solid ${catColor}73` }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: catColor }} />
          <span style={{ fontSize: '13px', fontWeight: 700, color: catColor, letterSpacing: '0.3px' }}>{CATEGORY_LABEL[question.category]}</span>
        </span>
      </div>

      {/* QUESTION CARD */}
      <div style={{ flex: 'none', margin: '22px 0 18px', background: '#20203a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', padding: '20px', zIndex: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', borderRadius: '11px', background: 'rgba(98,182,203,0.18)' }}>
            <Speaker size={19} color="#62B6CB" />
          </div>
          <Waveform color="#62B6CB" bars={5} height={24} speed={0.7} />
          <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1.4px', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', marginLeft: 'auto' }}>Mendengarkan</span>
        </div>
        <p style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '24px', lineHeight: 1.35, color: '#fff' }}>{question.text}</p>
      </div>

      {/* swipe hint */}
      {phase === 'questioning' && (
        <div style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '14px', zIndex: 6 }}>
          <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'rgba(255,255,255,0.6)' }}>Sentuh untuk memilih · ketuk dua kali untuk menjawab</span>
        </div>
      )}

      {/* OPTIONS */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px', zIndex: 6 }}>
        {question.options.map((text, i) => {
          const isQ = phase === 'questioning';
          const isSel = isQ && selected === i;
          const isAnswer = question.correctIndex === i;
          const isChosenWrong = answered && chosenIndex === i && !isAnswer;

          let border = '2px solid #33334d';
          let bg = '#23233c';
          let opacity = 1;
          let transform = 'scale(1)';
          let boxShadow = 'none';
          if (isQ) {
            if (isSel) {
              border = `2.5px solid ${phaseColor}`;
              bg = 'rgba(98,182,203,0.14)';
              transform = 'scale(1.03)';
              boxShadow = `0 0 0 3px ${phaseColor}44, 0 8px 22px ${phaseColor}44`;
            }
          } else if (isAnswer) {
            border = '2.5px solid #2A9D8F';
            bg = 'rgba(42,157,143,0.2)';
          } else if (isChosenWrong) {
            border = '2.5px solid #E76F51';
            bg = 'rgba(231,111,81,0.18)';
          } else {
            opacity = 0.45;
          }

          return (
            <button
              key={i}
              aria-label={`Pilihan ${LETTERS[i]}, ${text}`}
              onClick={(e) => onOption(i, e.detail === 0)}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', width: '100%', minHeight: '72px', padding: '12px 16px', borderRadius: '20px', cursor: isQ ? 'pointer' : 'default', border, background: bg, opacity, transform, boxShadow, transition: 'all .2s ease' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', flex: 'none', borderRadius: '11px', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '17px', color: '#fff', background: isSel ? phaseColor : 'rgba(255,255,255,0.1)' }}>{LETTERS[i]}</span>
              <span style={{ flex: 1, textAlign: 'left', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '21px', color: '#fff' }}>{text}</span>
              {answered && isAnswer && (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', flex: 'none', borderRadius: '50%', background: '#2A9D8F', animation: 'ts-pop .25s ease-out' }}>
                  <Check size={19} />
                </span>
              )}
              {isChosenWrong && (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', flex: 'none', borderRadius: '50%', background: '#E76F51', animation: 'ts-pop .25s ease-out' }}>
                  <Cross size={17} />
                </span>
              )}
              {isSel && <Waveform color="#62B6CB" bars={3} height={20} speed={0.6} />}
            </button>
          );
        })}

        {phase === 'questioning' && (
          <p style={{ margin: '4px 0 0', textAlign: 'center', fontSize: '13.5px', fontWeight: 600, color: 'rgba(255,255,255,0.5)' }}>
            {selected != null ? '👆👆 Ketuk dua kali untuk menjawab' : 'Sentuh pilihan untuk mendengarnya'}
          </p>
        )}
      </div>

      {/* FEEDBACK */}
      {phase === 'correct' && (
        <div style={{ flex: 'none', marginTop: '16px', padding: '18px', borderRadius: '20px', background: 'rgba(42,157,143,0.16)', border: '2px solid #2A9D8F', zIndex: 6, animation: 'ts-rise .3s ease-out both' }}>
          <p style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '23px', color: '#fff' }}>✅ Hebat! Jawaban benar!</p>
          <p style={{ margin: '8px 0 0', fontSize: '17px', fontWeight: 700, color: '#2A9D8F' }}>🎉 Bonus: Maju 3 petak!</p>
          <ContinueButton onClick={continueAfterQuiz} variant="correct" />
        </div>
      )}
      {phase === 'incorrect' && (
        <div style={{ flex: 'none', marginTop: '16px', padding: '18px', borderRadius: '20px', background: 'rgba(244,162,97,0.14)', border: '2px solid #F4A261', zIndex: 6, animation: 'ts-rise .3s ease-out both' }}>
          <p style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '22px', color: '#fff' }}>💭 Belum tepat</p>
          <p style={{ margin: '10px 0 0', fontSize: '16px', lineHeight: 1.5, fontWeight: 500, color: 'rgba(255,255,255,0.88)' }}>{question.explanation}</p>
          <p style={{ margin: '10px 0 0', fontSize: '14.5px', fontWeight: 700, color: '#F4A261' }}>Kamu tetap di petak ini — semangat! 💪</p>
          <ContinueButton onClick={continueAfterQuiz} variant="incorrect" />
        </div>
      )}
    </div>
  );
}

function ContinueButton({ onClick, variant }: { onClick: () => void; variant: 'correct' | 'incorrect' }) {
  return (
    <button
      onClick={() => {
        vibrate('navigate');
        onClick();
      }}
      style={{
        marginTop: '16px',
        width: '100%',
        height: '64px',
        border: 'none',
        borderRadius: '20px',
        background: variant === 'correct' ? 'linear-gradient(135deg,#34b3a3,#2A9D8F)' : 'linear-gradient(135deg,#F6AE72,#F4A261)',
        color: variant === 'correct' ? '#fff' : '#1B2A3A',
        fontFamily: 'Nunito, sans-serif',
        fontWeight: 800,
        fontSize: '20px',
        cursor: 'pointer',
        boxShadow: variant === 'correct' ? '0 8px 22px rgba(42,157,143,0.4)' : '0 8px 22px rgba(244,162,97,0.4)',
      }}
    >
      Lanjutkan Permainan
    </button>
  );
}

function makeConfetti() {
  const colors = ['#2A9D8F', '#F4A261', '#62B6CB', '#FFFFFF'];
  return Array.from({ length: 18 }, (_, i) => {
    const star = i % 3 === 0;
    const dur = 1.3 + Math.random() * 0.9;
    const delay = Math.random() * 0.5;
    return {
      char: star ? '★' : '●',
      style: {
        position: 'absolute' as const,
        top: '-12px',
        left: `${Math.random() * 100}%`,
        fontSize: `${star ? 16 : 9}px`,
        color: colors[i % 4],
        animation: `ts-fall ${dur}s ease-in ${delay}s forwards`,
      },
    };
  });
}
