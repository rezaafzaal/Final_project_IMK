import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  /** Master toggle for all narration/TTS + sound effects (and gates music). */
  soundOn: boolean;
  /** Background ambient music toggle (Home button "Musik latar"). */
  musicOn: boolean;
  /** Haptic vibration feedback toggle. */
  hapticOn: boolean;

  toggleSound: () => void;
  toggleMusic: () => void;
  toggleHaptic: () => void;
  set: (patch: Partial<Pick<SettingsState, 'soundOn' | 'musicOn' | 'hapticOn'>>) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      soundOn: true,
      musicOn: true,
      hapticOn: true,
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
      toggleMusic: () => set((s) => ({ musicOn: !s.musicOn })),
      toggleHaptic: () => set((s) => ({ hapticOn: !s.hapticOn })),
      set: (patch) => set(patch),
    }),
    { name: 'tangga-suara/settings/v1' },
  ),
);

/** Whether ambient music should currently be audible. */
export function musicShouldPlay(): boolean {
  const { soundOn, musicOn } = useSettings.getState();
  return soundOn && musicOn;
}
