import { useEffect } from 'react';
import { useUI } from '@/store/uiStore';
import { useSettings } from '@/store/settingsStore';
import { initTTS, cancelSpeech } from '@/lib/tts';
import { startMusic, stopMusic } from '@/lib/music';
import { LiveRegion } from '@/components/LiveRegion';

import { HomeScreen } from '@/screens/HomeScreen';
import { SetupScreen } from '@/screens/SetupScreen';
import { TutorialScreen } from '@/screens/TutorialScreen';
import { GameplayScreen } from '@/screens/GameplayScreen';
import { SkorAkhirScreen } from '@/screens/SkorAkhirScreen';
import { ModeGuruScreen } from '@/screens/ModeGuruScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';

export function App() {
  const screen = useUI((s) => s.screen);
  const soundOn = useSettings((s) => s.soundOn);
  const musicOn = useSettings((s) => s.musicOn);

  // Prime the speech engine once.
  useEffect(() => {
    initTTS();
  }, []);

  // Background music follows the sound + music toggles.
  useEffect(() => {
    if (soundOn && musicOn) startMusic();
    else stopMusic();
  }, [soundOn, musicOn]);

  // Browsers block audio until the first user gesture; kick music off then.
  useEffect(() => {
    const onFirstGesture = () => {
      if (useSettings.getState().soundOn && useSettings.getState().musicOn) startMusic();
      window.removeEventListener('pointerdown', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture);
    return () => window.removeEventListener('pointerdown', onFirstGesture);
  }, []);

  // When the master sound toggle is off, stop any in-flight narration.
  useEffect(() => {
    if (!soundOn) cancelSpeech();
  }, [soundOn]);

  return (
    <div className="app-frame">
      <LiveRegion />
      {screen === 'home' && <HomeScreen />}
      {screen === 'setup' && <SetupScreen />}
      {screen === 'tutorial' && <TutorialScreen />}
      {screen === 'gameplay' && <GameplayScreen />}
      {screen === 'skor' && <SkorAkhirScreen />}
      {screen === 'modeGuru' && <ModeGuruScreen />}
      {screen === 'settings' && <SettingsScreen />}
    </div>
  );
}
