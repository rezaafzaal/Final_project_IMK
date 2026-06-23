import { create } from 'zustand';

export type Screen =
  | 'home'
  | 'setup'
  | 'tutorial'
  | 'gameplay'
  | 'skor'
  | 'modeGuru'
  | 'settings';

interface UIState {
  screen: Screen;
  history: Screen[];
  go: (screen: Screen) => void;
  back: () => void;
  reset: (screen?: Screen) => void;
}

export const useUI = create<UIState>((set) => ({
  screen: 'home',
  history: [],
  go: (screen) =>
    set((s) => (s.screen === screen ? s : { screen, history: [...s.history, s.screen] })),
  back: () =>
    set((s) => {
      if (s.history.length === 0) return { screen: 'home', history: [] };
      const history = [...s.history];
      const prev = history.pop()!;
      return { screen: prev, history };
    }),
  reset: (screen = 'home') => set({ screen, history: [] }),
}));
