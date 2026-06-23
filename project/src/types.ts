// Domain model — mirrors the Data Model section of the project README.

export type Category = 'umum' | 'matematika' | 'mandiri'; // Pengetahuan Umum, Matematika, Kemandirian
export type Difficulty = 'mudah' | 'sedang' | 'sulit'; // 6–8 / 9–11 / 12–14 thn

export const CATEGORY_LABEL: Record<Category, string> = {
  umum: 'Pengetahuan Umum',
  matematika: 'Matematika',
  mandiri: 'Kemandirian',
};

export const CATEGORY_ICON: Record<Category, string> = {
  umum: '🌍',
  matematika: '🔢',
  mandiri: '🏠',
};

export const CATEGORY_COLOR: Record<Category, string> = {
  umum: '#62B6CB',
  matematika: '#F4A261',
  mandiri: '#2A9D8F',
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  sulit: 'Sulit',
};

export const DIFFICULTY_AGE: Record<Difficulty, string> = {
  mudah: 'untuk usia 6–8 tahun',
  sedang: 'untuk usia 9–11 tahun',
  sulit: 'untuk usia 12–14 tahun',
};

export const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  mudah: '#2A9D8F',
  sedang: '#F4A261',
  sulit: '#E76F51',
};

export type CorrectIndex = 0 | 1 | 2;

export interface Question {
  id: string;
  category: Category;
  difficulty: Difficulty;
  text: string; // "Apa ibukota Indonesia?"
  options: [string, string, string];
  correctIndex: CorrectIndex;
  explanation: string; // dibacakan saat salah
}

export interface Player {
  id: number;
  name: string;
  color: string;
  position: number;
  quizCorrect: number;
  quizTotal: number;
}

export type NumPlayers = 1 | 2 | 3 | 4;

export interface GameConfig {
  numPlayers: NumPlayers;
  categories: Category[];
  difficulty: Difficulty;
}

export type GamePhase = 'idle' | 'rolling' | 'moving' | 'quiz' | 'finished';

/** What kind of event the player landed on; drives narration/haptic/colors. */
export type TileEvent = 'idle' | 'move' | 'ladder' | 'snake' | 'edu' | 'finish';

export interface Achievement {
  id: string;
  name: string;
  icon: string;
  earned: boolean;
  color: string;
}

/** One answered quiz, for the end-of-game recap. */
export interface QuizRecord {
  questionText: string;
  correct: boolean;
  playerId: number;
}

/** Shape of public/data/questions.json. */
export interface QuestionBankFile {
  version: number;
  categories: Record<string, string>;
  questions: Question[];
}
