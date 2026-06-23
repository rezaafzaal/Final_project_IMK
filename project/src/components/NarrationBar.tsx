// The gameplay narration bar. Shows the current spoken message, an audio icon,
// and a live waveform while TTS is actually playing. aria-live="assertive" so
// screen readers announce each new event (README accessibility criteria).

import { useGame } from '@/store/gameStore';
import { useIsSpeaking } from '@/lib/hooks';
import { Speaker } from './icons';
import { Waveform } from './Waveform';

export function NarrationBar() {
  const narration = useGame((s) => s.narration);
  const speaking = useIsSpeaking();

  return (
    <div
      aria-live="assertive"
      aria-atomic="true"
      style={{
        flex: 'none',
        background: '#14142a',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '18px',
        padding: '14px 16px',
        maxHeight: '128px',
        overflowY: 'auto',
        boxShadow: '0 -4px 20px rgba(0,0,0,0.25)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
        <div
          aria-hidden
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '32px',
            height: '32px',
            borderRadius: '10px',
            background: 'rgba(98,182,203,0.18)',
          }}
        >
          <Speaker size={18} color="#62B6CB" />
        </div>
        {speaking && <Waveform color="#62B6CB" bars={5} height={20} speed={0.7} />}
        <span
          style={{
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '1.5px',
            color: 'rgba(255,255,255,0.4)',
            textTransform: 'uppercase',
            marginLeft: speaking ? undefined : 'auto',
          }}
        >
          Narasi
        </span>
      </div>
      <p style={{ margin: 0, fontSize: '17px', lineHeight: 1.45, fontWeight: 500, color: '#fff' }}>
        {narration}
      </p>
    </div>
  );
}
