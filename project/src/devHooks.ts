// Dev-only: expose the stores + a couple of seed helpers on window so
// screenshot/E2E tooling can drive gesture-only screens deterministically.
// This module is only imported when import.meta.env.DEV is true.

import { useUI } from './store/uiStore';
import { useGame } from './store/gameStore';
import { useSettings } from './store/settingsStore';
import { getQuestionRepo } from './repo';
import type { Question } from './types';

async function seedGame() {
  const all = await getQuestionRepo().list();
  useGame.getState().startGame({ numPlayers: 2, categories: ['umum', 'matematika', 'mandiri'], difficulty: 'mudah' }, all);
  // Place players somewhere interesting near events.
  useGame.setState((s) => ({
    players: s.players.map((p, i) => ({ ...p, position: i === 0 ? 14 : 8 })),
    narration: 'Giliran Pemain 1. Ketuk dua kali lingkaran dadu untuk melempar.',
  }));
}

function openQuiz() {
  const q: Question =
    useGame.getState().pool[0] ?? {
      id: 'demo',
      category: 'umum',
      difficulty: 'mudah',
      text: 'Apa ibukota negara Indonesia?',
      options: ['Jakarta', 'Surabaya', 'Bandung'],
      correctIndex: 0,
      explanation: 'Jakarta adalah ibukota negara Indonesia.',
    };
  useGame.setState({ phase: 'quiz', event: 'edu', quiz: { question: q, answered: false, chosenIndex: null, correct: null, winsOnContinue: false } });
}

function seedFinished() {
  useGame.setState((s) => ({
    players: [
      { id: 1, name: 'Pemain 1', color: '#F4A261', position: 100, quizCorrect: 5, quizTotal: 6 },
      { id: 2, name: 'Pemain 2', color: '#62B6CB', position: 82, quizCorrect: 3, quizTotal: 5 },
    ],
    winner: 0,
    phase: 'finished',
    quizRecords: [
      { questionText: 'Apa ibukota negara Indonesia?', correct: true, playerId: 1 },
      { questionText: 'Berapa hasil dari 2 + 3?', correct: true, playerId: 2 },
      { questionText: 'Ada berapa warna pada pelangi?', correct: false, playerId: 1 },
      { questionText: 'Sebelum makan sebaiknya melakukan apa?', correct: true, playerId: 1 },
    ],
    config: s.config ?? { numPlayers: 2, categories: ['umum'], difficulty: 'mudah' },
  }));
  useUI.getState().go('skor');
}

(window as unknown as { __ts: unknown }).__ts = {
  ui: useUI,
  game: useGame,
  settings: useSettings,
  seedGame,
  openQuiz,
  openScan: () => useGame.getState().openScan(),
  seedFinished,
};
