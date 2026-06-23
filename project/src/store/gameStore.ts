import { create } from 'zustand';
import {
  BOARD_SIZE,
  LADDERS,
  SNAKES,
  PLAYER_COLORS,
  QUIZ_BONUS,
  tileType,
} from '@/data/board';
import type {
  GameConfig,
  GamePhase,
  Player,
  Question,
  QuizRecord,
  TileEvent,
} from '@/types';
import { speak, cancelSpeech } from '@/lib/tts';
import { vibrate } from '@/lib/haptics';
import { useUI } from './uiStore';

// Timing (ms) — mirrors the gameplay prototype's pacing.
const SPIN_TICK = 110;
const SPIN_TICKS = 8;
const STEP_DELAY = 800;
const TURN_DELAY = 1500;
const WIN_NAV_DELAY = 3600;

interface ActiveQuiz {
  question: Question;
  answered: boolean;
  chosenIndex: number | null;
  correct: boolean | null;
  /** True when a correct answer's bonus would reach tile 100. */
  winsOnContinue: boolean;
}

interface GameState {
  config: GameConfig | null;
  players: Player[];
  currentPlayer: number;
  dice: number | null;
  phase: GamePhase;
  event: TileEvent;
  narration: string;
  scanOpen: boolean;
  quiz: ActiveQuiz | null;
  quizRecords: QuizRecord[];
  winner: number | null;

  // pool + bookkeeping
  pool: Question[];
  askedIds: string[];

  // actions
  startGame: (config: GameConfig, questions: Question[]) => void;
  rollDice: () => void;
  answerQuiz: (index: number) => void;
  continueAfterQuiz: () => void;
  openScan: () => void;
  closeScan: () => void;
  announceStatus: () => void;
  replay: () => void;
  backToMenu: () => void;
}

// Non-reactive timer handles.
let spinTimer: ReturnType<typeof setInterval> | null = null;
const timers: Record<string, ReturnType<typeof setTimeout> | undefined> = {};

function clearTimer(key: string) {
  if (timers[key]) {
    clearTimeout(timers[key]);
    timers[key] = undefined;
  }
}
function clearAllTimers() {
  if (spinTimer) {
    clearInterval(spinTimer);
    spinTimer = null;
  }
  Object.keys(timers).forEach(clearTimer);
}

function makePlayers(numPlayers: number): Player[] {
  return Array.from({ length: numPlayers }, (_, i) => ({
    id: i + 1,
    name: `Pemain ${i + 1}`,
    color: PLAYER_COLORS[i],
    position: 1,
    quizCorrect: 0,
    quizTotal: 0,
  }));
}

export const useGame = create<GameState>((set, get) => {
  /** Set narration text + speak it (id-ID) + optional haptic — redundant coding. */
  function say(text: string, haptic?: Parameters<typeof vibrate>[0]) {
    set({ narration: text });
    if (haptic) vibrate(haptic);
    speak(text);
  }

  function setPosition(playerIndex: number, position: number) {
    set((s) => {
      const players = s.players.slice();
      players[playerIndex] = { ...players[playerIndex], position };
      return { players };
    });
  }

  function pickQuestion(): Question | null {
    const { pool, askedIds, config } = get();
    if (pool.length === 0) return null;

    const fresh = pool.filter((q) => !askedIds.includes(q.id));
    let candidates = fresh.length > 0 ? fresh : pool;

    // Prefer the configured difficulty when possible.
    const byDiff = candidates.filter((q) => q.difficulty === config?.difficulty);
    if (byDiff.length > 0) candidates = byDiff;

    const q = candidates[Math.floor(Math.random() * candidates.length)];
    set((s) => ({
      askedIds: s.askedIds.length >= pool.length ? [q.id] : [...s.askedIds, q.id],
    }));
    return q;
  }

  function switchTurn() {
    const { currentPlayer, config, winner } = get();
    if (winner !== null || !config) return;
    const next = (currentPlayer + 1) % config.numPlayers;
    set({ currentPlayer: next, phase: 'idle', event: 'idle', dice: null });
    say(
      `Giliran ${get().players[next].name}. Ketuk dua kali lingkaran dadu untuk melempar, atau geser ke atas untuk memindai petak di depan.`,
      'navigate',
    );
  }

  function endTurn() {
    clearTimer('turn');
    timers.turn = setTimeout(switchTurn, TURN_DELAY);
  }

  function finishGame(playerIndex: number) {
    clearAllTimers();
    set({ phase: 'finished', event: 'finish', winner: playerIndex, scanOpen: false });
    say(
      `Selamat! ${get().players[playerIndex].name} menang! Mencapai petak seratus. Permainan selesai.`,
      'win',
    );
    clearTimer('winNav');
    timers.winNav = setTimeout(() => useUI.getState().go('skor'), WIN_NAV_DELAY);
  }

  function openQuiz(tile: number) {
    const q = pickQuestion();
    if (!q) {
      // No questions available — treat as a safe empty tile.
      say(`Petak ${tile} kosong dan aman.`, 'empty');
      endTurn();
      return;
    }
    set({
      phase: 'quiz',
      event: 'edu',
      quiz: { question: q, answered: false, chosenIndex: null, correct: null, winsOnContinue: false },
    });
    say(
      `Petak edukasi di petak ${tile}. ${q.text} Pilihan A, ${q.options[0]}. Pilihan B, ${q.options[1]}. Pilihan C, ${q.options[2]}. Sentuh untuk memilih, ketuk dua kali untuk menjawab.`,
      'quiz',
    );
  }

  function evaluateLanding(tile: number) {
    const { currentPlayer } = get();
    const type = tileType(tile);

    if (type === 'finish') {
      finishGame(currentPlayer);
      return;
    }
    if (type === 'ladder') {
      const dest = LADDERS[tile];
      setPosition(currentPlayer, dest);
      set({ event: 'ladder' });
      say(`Hore, ada tangga di petak ${tile}! Naik ke petak ${dest}.`, 'ladder');
      endTurn();
      return;
    }
    if (type === 'snake') {
      const dest = SNAKES[tile];
      setPosition(currentPlayer, dest);
      set({ event: 'snake' });
      say(`Awas, ada ular di petak ${tile}. Turun ke petak ${dest}.`, 'snake');
      endTurn();
      return;
    }
    if (type === 'edu') {
      openQuiz(tile);
      return;
    }
    // normal tile
    set({ event: 'move' });
    say(`Petak ${tile} kosong dan aman.`, 'empty');
    endTurn();
  }

  function landStep(d: number) {
    const { currentPlayer, players } = get();
    const from = players[currentPlayer].position;
    const to = Math.min(BOARD_SIZE, from + d);
    setPosition(currentPlayer, to);
    set({ dice: d, phase: 'moving', event: 'move' });
    say(`Dadu ${d}. ${players[currentPlayer].name} maju dari petak ${from} ke petak ${to}.`);
    clearTimer('step');
    timers.step = setTimeout(() => evaluateLanding(to), STEP_DELAY);
  }

  return {
    config: null,
    players: [],
    currentPlayer: 0,
    dice: null,
    phase: 'idle',
    event: 'idle',
    narration: '',
    scanOpen: false,
    quiz: null,
    quizRecords: [],
    winner: null,
    pool: [],
    askedIds: [],

    startGame: (config, questions) => {
      clearAllTimers();
      cancelSpeech();
      const pool = questions.filter((q) => config.categories.includes(q.category));
      set({
        config,
        players: makePlayers(config.numPlayers),
        currentPlayer: 0,
        dice: null,
        phase: 'idle',
        event: 'idle',
        scanOpen: false,
        quiz: null,
        quizRecords: [],
        winner: null,
        pool,
        askedIds: [],
        narration: '',
      });
      // Slight delay so the gameplay screen mounts before the intro narration.
      clearTimer('intro');
      timers.intro = setTimeout(() => {
        say(
          'Permainan dimulai. Giliran Pemain 1. Ketuk dua kali lingkaran dadu untuk melempar.',
          'navigate',
        );
      }, 350);
    },

    rollDice: () => {
      const { phase, scanOpen, winner } = get();
      if (winner !== null || scanOpen) return;
      if (phase !== 'idle') return;

      set({ phase: 'rolling', event: 'idle' });
      vibrate('dice');
      say('Melempar dadu.');

      let ticks = 0;
      if (spinTimer) clearInterval(spinTimer);
      spinTimer = setInterval(() => {
        set({ dice: 1 + Math.floor(Math.random() * 6) });
        ticks += 1;
        if (ticks > SPIN_TICKS) {
          if (spinTimer) clearInterval(spinTimer);
          spinTimer = null;
          const d = 1 + Math.floor(Math.random() * 6);
          landStep(d);
        }
      }, SPIN_TICK);
    },

    answerQuiz: (index) => {
      const { quiz, currentPlayer, players } = get();
      if (!quiz || quiz.answered) return;
      const correct = index === quiz.question.correctIndex;

      // Update player quiz stats + recap.
      set((s) => {
        const updated = s.players.slice();
        const p = updated[currentPlayer];
        updated[currentPlayer] = {
          ...p,
          quizTotal: p.quizTotal + 1,
          quizCorrect: p.quizCorrect + (correct ? 1 : 0),
        };
        const record: QuizRecord = {
          questionText: s.quiz!.question.text,
          correct,
          playerId: updated[currentPlayer].id,
        };
        return { players: updated, quizRecords: [...s.quizRecords, record] };
      });

      let winsOnContinue = false;
      if (correct) {
        const from = players[currentPlayer].position;
        const to = Math.min(BOARD_SIZE, from + QUIZ_BONUS);
        setPosition(currentPlayer, to);
        winsOnContinue = to >= BOARD_SIZE;
        set({ event: 'ladder' });
        if (winsOnContinue) {
          say(`Benar! Jawabannya ${quiz.question.options[index]}. Bonus tiga petak membawamu ke petak seratus!`, 'correct');
        } else {
          say(
            `Benar! Jawabannya ${quiz.question.options[index]}. Bonus maju tiga petak ke petak ${to}.`,
            'correct',
          );
        }
      } else {
        const correctText = quiz.question.options[quiz.question.correctIndex];
        set({ event: 'edu' });
        say(
          `Belum tepat. Jawaban yang benar ${correctText}. ${quiz.question.explanation} Tidak apa-apa, posisimu tetap di sini.`,
          'wrong',
        );
      }

      set((s) => ({
        quiz: s.quiz
          ? { ...s.quiz, answered: true, chosenIndex: index, correct, winsOnContinue }
          : null,
      }));
    },

    continueAfterQuiz: () => {
      const { quiz, currentPlayer } = get();
      if (!quiz) return;
      set({ quiz: null, event: 'idle' });
      if (quiz.winsOnContinue || get().players[currentPlayer].position >= BOARD_SIZE) {
        finishGame(currentPlayer);
      } else {
        switchTurn();
      }
    },

    openScan: () => {
      if (get().phase !== 'idle' || get().winner !== null) return;
      set({ scanOpen: true });
      say('Mode pindai terbuka. Petak di depanmu, satu sampai enam langkah. Ketuk petak untuk mendengar detailnya.');
    },

    closeScan: () => {
      if (!get().scanOpen) return;
      set({ scanOpen: false });
      say('Mode pindai ditutup. Kembali bermain.', 'navigate');
    },

    announceStatus: () => {
      const { players, currentPlayer } = get();
      const p = players[currentPlayer];
      if (!p) return;
      say(
        `${p.name}, kamu ada di petak ${p.position} dari seratus. Kuis benar ${p.quizCorrect} dari ${p.quizTotal}.`,
      );
    },

    replay: () => {
      const { config, pool } = get();
      if (!config) return;
      get().startGame(config, pool);
      useUI.getState().go('gameplay');
    },

    backToMenu: () => {
      clearAllTimers();
      cancelSpeech();
      set({ phase: 'idle', scanOpen: false, quiz: null });
      useUI.getState().reset('home');
    },
  };
});
