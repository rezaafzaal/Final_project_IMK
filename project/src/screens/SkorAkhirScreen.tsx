import { useEffect, useMemo, useState } from 'react';
import { useGame } from '@/store/gameStore';
import { BOARD_SIZE } from '@/data/board';
import { computeAchievements } from '@/data/achievements';
import { useTouchToHear } from '@/lib/useTouchToHear';
import { narrate } from '@/lib/announce';
import { vibrate } from '@/lib/haptics';
import { Speaker, ChevronDown } from '@/components/icons';
import { Waveform } from '@/components/Waveform';

const MEDALS = ['🥇', '🥈', '🥉', '4️⃣'];

export function SkorAkhirScreen() {
  const players = useGame((s) => s.players);
  const quizRecords = useGame((s) => s.quizRecords);
  const replay = useGame((s) => s.replay);
  const backToMenu = useGame((s) => s.backToMenu);

  const [showRecap, setShowRecap] = useState(false);
  const { focusedId, tap } = useTouchToHear();
  const confetti = useMemo(() => makeConfetti(), []);

  const ranked = useMemo(() => [...players].sort((a, b) => b.position - a.position), [players]);
  const winner = ranked[0];
  const achievements = useMemo(() => computeAchievements(players, quizRecords), [players, quizRecords]);

  const totalCorrect = quizRecords.filter((r) => r.correct).length;
  const totalWrong = quizRecords.length - totalCorrect;

  useEffect(() => {
    if (!winner) {
      // No finished game in memory — bounce home (in an effect, not during render).
      backToMenu();
      return;
    }
    narrate(
      `Permainan selesai. ${winner.name} menang dengan mencapai petak ${winner.position}. Total kuis benar ${totalCorrect} dari ${quizRecords.length}.`,
      { assertive: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!winner) return null;

  const replayConfirm = () => {
    vibrate('confirm');
    narrate('Main lagi.', { assertive: true });
    replay();
  };
  const menuConfirm = () => {
    vibrate('confirm');
    narrate('Kembali ke menu.', { assertive: true });
    backToMenu();
  };

  return (
    <div style={{ position: 'relative', minHeight: '100dvh', background: 'linear-gradient(180deg,#1B4965 0%,#1d2742 45%,#1A1A2E 100%)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* CONFETTI */}
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2, overflow: 'hidden' }}>
        {confetti.map((c, i) => (
          <span key={i} style={c.style}>{c.char}</span>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '26px 18px 20px', zIndex: 3 }}>
        {/* CELEBRATION HEADER */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', animation: 'ts-rise .5s ease-out both' }}>
          <div style={{ position: 'relative', width: '150px', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {[0, 0.9, 1.8].map((d, i) => (
              <span key={i} style={{ position: 'absolute', width: '96px', height: '96px', border: `2px solid rgba(244,162,97,${0.6 - i * 0.12})`, borderRadius: '50%', animation: `ts-pulse 2.8s ease-out ${d}s infinite` }} />
            ))}
            <div style={{ position: 'relative', width: '92px', height: '92px', borderRadius: '50%', background: 'radial-gradient(circle at 38% 30%,#F8C98A,#F4A261 70%)', color: 'rgba(244,162,97,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'ts-core 2.8s ease-in-out infinite' }}>
              <span aria-hidden style={{ fontSize: '46px', lineHeight: 1, animation: 'ts-trophy 2s ease-in-out infinite' }}>🏆</span>
            </div>
          </div>
          <h1 style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '30px', color: '#fff', textAlign: 'center' }}>Permainan Selesai!</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 16px', borderRadius: '999px', background: 'rgba(244,162,97,0.14)', border: '1px solid rgba(244,162,97,0.4)' }}>
            <Speaker size={18} color="#F4A261" waves={1} />
            <Waveform color="#F4A261" bars={3} height={18} gap={2.5} speed={0.7} />
            <span style={{ fontSize: '14.5px', fontWeight: 700, color: '#fff' }}>Selamat! {winner.name} menang!</span>
          </div>
        </div>

        {/* WINNER CARD */}
        <div style={{ marginTop: '22px', padding: '20px', borderRadius: '22px', background: 'linear-gradient(135deg,rgba(244,162,97,0.18),rgba(244,162,97,0.06))', border: '2px solid rgba(244,162,97,0.5)', boxShadow: '0 12px 34px rgba(244,162,97,0.18)', animation: 'ts-rise .5s ease-out .15s both' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ position: 'relative', flex: 'none' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '28px', color: '#fff', background: winner.color, boxShadow: '0 0 24px rgba(244,162,97,0.5)' }}>{winner.id}</div>
              <span aria-hidden style={{ position: 'absolute', bottom: '-6px', right: '-6px', fontSize: '26px', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.4))' }}>🥇</span>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '23px', color: '#fff' }}>{winner.name} — Juara!</p>
              <p style={{ margin: '6px 0 0', fontSize: '14.5px', color: 'rgba(255,255,255,0.7)' }}>
                Mencapai petak <span style={{ fontWeight: 800, color: '#F4A261' }}>{winner.position}</span> · {winner.quizCorrect} dari {winner.quizTotal} kuis benar
              </p>
            </div>
          </div>
        </div>

        {/* SCOREBOARD */}
        <p style={sectionLabel}>Papan Skor</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {ranked.map((p, i) => {
            const isWin = i === 0;
            return (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '13px 14px', borderRadius: '16px', background: isWin ? 'rgba(244,162,97,0.1)' : 'rgba(255,255,255,0.05)', border: `1px solid ${isWin ? 'rgba(244,162,97,0.4)' : 'rgba(255,255,255,0.08)'}`, animation: `ts-rise .5s ease-out ${0.2 + i * 0.08}s both` }}>
                <span aria-hidden style={{ fontSize: '24px', lineHeight: 1, flex: 'none', width: '30px', textAlign: 'center' }}>{MEDALS[i]}</span>
                <div style={{ width: '40px', height: '40px', flex: 'none', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '17px', color: '#fff', background: p.color }}>{p.id}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                    <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16px', color: '#fff', whiteSpace: 'nowrap' }}>{p.name}</span>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(255,255,255,0.65)', whiteSpace: 'nowrap' }}>{p.position >= BOARD_SIZE ? 'Petak 100 · Finish!' : `Petak ${p.position}`}</span>
                  </div>
                  <div style={{ height: '7px', borderRadius: '4px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden', marginBottom: '6px' }}>
                    <div style={{ width: `${(p.position / BOARD_SIZE) * 100}%`, height: '100%', borderRadius: '4px', background: `linear-gradient(90deg,${p.color},${p.color}aa)` }} />
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12.5px', fontWeight: 700, color: '#F4A261' }}>⭐ {p.quizCorrect} dari {p.quizTotal} kuis benar</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* QUIZ RECAP */}
        <button
          onClick={() => {
            vibrate('tap');
            setShowRecap((v) => !v);
          }}
          style={{ marginTop: '20px', width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', cursor: 'pointer' }}
        >
          <span aria-hidden style={{ fontSize: '22px', lineHeight: 1 }}>📊</span>
          <div style={{ flex: 1, textAlign: 'left' }}>
            <p style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16px', color: '#fff' }}>Rekap Kuis</p>
            <p style={{ margin: '3px 0 0', fontSize: '13px', color: 'rgba(255,255,255,0.6)' }}>{totalCorrect} benar · {totalWrong} salah dari {quizRecords.length} soal</p>
          </div>
          <span style={{ display: 'inline-flex', transform: showRecap ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform .25s ease' }}>
            <ChevronDown size={22} color="rgba(255,255,255,0.6)" />
          </span>
        </button>
        {showRecap && (
          <div style={{ marginTop: '10px', padding: '16px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', background: 'rgba(0,0,0,0.18)', animation: 'ts-rise .25s ease-out both' }}>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
              <RecapStat value={totalCorrect} label="Benar ✅" color="#2A9D8F" />
              <RecapStat value={totalWrong} label="Salah ❌" color="#E76F51" />
              <RecapStat value={quizRecords.length} label="Total" color="#62B6CB" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {quizRecords.length === 0 && <p style={{ margin: 0, fontSize: '13.5px', color: 'rgba(255,255,255,0.6)' }}>Belum ada kuis yang dijawab.</p>}
              {quizRecords.map((r, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px', flex: 'none', borderRadius: '50%', fontSize: '13px', fontWeight: 800, color: '#fff', background: r.correct ? '#2A9D8F' : '#E76F51' }}>{r.correct ? '✓' : '✕'}</span>
                  <span style={{ flex: 1, fontSize: '13.5px', color: 'rgba(255,255,255,0.85)', lineHeight: 1.3 }}>{r.questionText}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ACHIEVEMENTS */}
        <p style={sectionLabel}>Lencana</p>
        <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '8px' }}>
          {achievements.map((a, i) => (
            <div
              key={a.id}
              style={{
                flex: 'none',
                width: '104px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
                padding: '16px 10px',
                borderRadius: '18px',
                textAlign: 'center',
                background: a.earned ? `linear-gradient(160deg,${a.color}2e,${a.color}10)` : 'rgba(255,255,255,0.04)',
                border: `1.5px solid ${a.earned ? `${a.color}88` : 'rgba(255,255,255,0.1)'}`,
                animation: a.earned ? `ts-pop .4s ease-out ${0.4 + i * 0.12}s both` : 'none',
                opacity: a.earned ? 1 : 0.5,
              }}
            >
              <span style={{ width: '54px', height: '54px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', background: a.earned ? `${a.color}26` : 'rgba(255,255,255,0.06)', filter: a.earned ? 'none' : 'grayscale(1)' }}>{a.earned ? a.icon : '?'}</span>
              <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '12.5px', lineHeight: 1.25, color: a.earned ? '#fff' : 'rgba(255,255,255,0.5)' }}>{a.name}</span>
              {!a.earned && <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontWeight: 700 }}>Terkunci</span>}
            </div>
          ))}
        </div>
      </div>

      {/* ACTION BUTTONS */}
      <div style={{ flex: 'none', padding: '14px 18px 20px', background: 'linear-gradient(180deg,rgba(26,26,46,0) 0%,#1A1A2E 30%)', zIndex: 4 }}>
        {[
          { id: 'replay', emoji: '🔄', label: 'Main Lagi', primary: true, confirm: replayConfirm },
          { id: 'menu', emoji: '🏠', label: 'Kembali ke Menu', primary: false, confirm: menuConfirm },
        ].map((b) => {
          const focused = focusedId === b.id;
          const accent = b.primary ? '#F4A261' : '#FFFFFF';
          return (
            <div key={b.id} style={{ position: 'relative', marginBottom: b.primary ? '12px' : 0 }}>
              {focused && (
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: '84px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '9px', padding: '10px 14px', background: '#0e1626', border: `1px solid ${accent}80`, borderRadius: '14px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', animation: 'ts-rise .18s ease-out both' }}>
                  <Waveform color={accent} bars={3} height={18} gap={2.5} speed={0.7} />
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#fff' }}>"{b.label}" — ketuk dua kali untuk memilih</span>
                </div>
              )}
              <button
                aria-label={`${b.label}. Ketuk dua kali untuk memilih.`}
                onClick={(e) => {
                  if (e.detail === 0) b.confirm();
                  else tap(b.id, { hear: () => narrate(`${b.label}.`), confirm: b.confirm });
                }}
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  width: '100%',
                  height: '72px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  border: b.primary ? 'none' : '2px solid rgba(255,255,255,0.32)',
                  borderRadius: '22px',
                  background: b.primary ? 'linear-gradient(135deg,#F6AE72,#F4A261,#ec8f4c)' : 'rgba(255,255,255,0.05)',
                  color: b.primary ? '#1B2A3A' : '#fff',
                  fontFamily: 'Nunito, sans-serif',
                  fontWeight: 800,
                  fontSize: '21px',
                  cursor: 'pointer',
                  transform: focused ? 'scale(1.03)' : 'scale(1)',
                  boxShadow: focused ? `0 0 0 4px ${accent}55, 0 0 30px ${accent}88` : 'none',
                  transition: 'all .18s ease',
                }}
              >
                <span aria-hidden style={{ fontSize: '24px' }}>{b.emoji}</span>
                <span>{b.label}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const sectionLabel = {
  margin: '26px 0 12px',
  fontSize: '12.5px',
  fontWeight: 700,
  letterSpacing: '1.4px',
  textTransform: 'uppercase' as const,
  color: 'rgba(255,255,255,0.5)',
};

function RecapStat({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div style={{ flex: 1, padding: '12px', borderRadius: '12px', background: `${color}26`, border: `1px solid ${color}66`, textAlign: 'center' }}>
      <p style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '26px', color }}>{value}</p>
      <p style={{ margin: '2px 0 0', fontSize: '12.5px', fontWeight: 700, color: 'rgba(255,255,255,0.7)' }}>{label}</p>
    </div>
  );
}

function makeConfetti() {
  const colors = ['#F4A261', '#2A9D8F', '#62B6CB', '#fff'];
  return Array.from({ length: 24 }, (_, i) => {
    const star = i % 3 === 0;
    const dur = 2.6 + Math.random() * 1.8;
    const delay = Math.random() * 2.5;
    return {
      char: star ? '★' : '●',
      style: {
        position: 'absolute' as const,
        top: '-20px',
        left: `${Math.random() * 100}%`,
        fontSize: `${star ? 15 : 8}px`,
        color: colors[i % 4],
        animation: `ts-fall ${dur}s linear ${delay}s infinite`,
      },
    };
  });
}
