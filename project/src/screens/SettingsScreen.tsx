import { useUI } from '@/store/uiStore';
import { useSettings } from '@/store/settingsStore';
import { narrate } from '@/lib/announce';
import { speak, ttsSupported } from '@/lib/tts';
import { hapticsSupported, vibrate } from '@/lib/haptics';
import { ChevronLeft, ChevronRight, Speaker } from '@/components/icons';

interface ToggleRow {
  key: 'soundOn' | 'musicOn' | 'hapticOn';
  emoji: string;
  title: string;
  desc: string;
}

const ROWS: ToggleRow[] = [
  { key: 'soundOn', emoji: '🔊', title: 'Suara & Narasi', desc: 'Bacakan semua tombol dan kejadian (TTS Bahasa Indonesia).' },
  { key: 'musicOn', emoji: '🎵', title: 'Musik Latar', desc: 'Musik lembut yang menemani permainan.' },
  { key: 'hapticOn', emoji: '📳', title: 'Getaran (Haptic)', desc: 'Getaran berbeda untuk tiap kejadian penting.' },
];

export function SettingsScreen() {
  const back = useUI((s) => s.back);
  const go = useUI((s) => s.go);
  const settings = useSettings();

  const onToggle = (row: ToggleRow) => {
    vibrate('tap');
    const willBeOn = !settings[row.key];
    if (row.key === 'soundOn') settings.toggleSound();
    if (row.key === 'musicOn') settings.toggleMusic();
    if (row.key === 'hapticOn') settings.toggleHaptic();
    // Announce after the change so a sound-off action is still confirmed visually/haptically.
    narrate(`${row.title} ${willBeOn ? 'dinyalakan' : 'dimatikan'}.`);
  };

  return (
    <div style={{ position: 'relative', minHeight: '100dvh', background: '#F8F9FA', display: 'flex', flexDirection: 'column', padding: '18px 20px 24px' }}>
      {/* TOP BAR */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', height: '48px' }}>
        <button onClick={() => { vibrate('navigate'); back(); }} aria-label="Kembali" style={{ width: '48px', height: '48px', flex: 'none', borderRadius: '14px', border: '1.5px solid #E3E8EC', background: '#fff', color: '#1B4965', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
          <ChevronLeft size={24} />
        </button>
        <h1 style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '24px', color: '#1B4965' }}>Pengaturan</h1>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '18px' }}>
        {ROWS.map((row) => {
          const on = settings[row.key];
          return (
            <button
              key={row.key}
              onClick={() => onToggle(row)}
              role="switch"
              aria-checked={on}
              aria-label={`${row.title}. ${on ? 'Menyala' : 'Mati'}.`}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', width: '100%', minHeight: '74px', padding: '16px 18px', borderRadius: '16px', textAlign: 'left', cursor: 'pointer', background: '#fff', border: `2px solid ${on ? '#62B6CB' : '#E3E8EC'}`, boxShadow: '0 2px 8px rgba(27,73,101,0.06)', transition: 'all .18s ease' }}
            >
              <span aria-hidden style={{ fontSize: '28px', lineHeight: 1 }}>{row.emoji}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '18px', color: '#1B4965' }}>{row.title}</p>
                <p style={{ margin: '3px 0 0', fontSize: '13.5px', color: '#6C757D', lineHeight: 1.35 }}>{row.desc}</p>
              </div>
              <span aria-hidden style={{ position: 'relative', flex: 'none', width: '56px', height: '32px', borderRadius: '999px', background: on ? '#2A9D8F' : '#CBD3D9', transition: 'background .2s ease' }}>
                <span style={{ position: 'absolute', top: '3px', left: on ? '27px' : '3px', width: '26px', height: '26px', borderRadius: '50%', background: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,0.2)', transition: 'left .2s ease' }} />
              </span>
            </button>
          );
        })}

        {/* test sound */}
        <button
          onClick={() => {
            vibrate('tap');
            speak('Halo! Ini contoh suara narasi Tangga Suara dalam Bahasa Indonesia.');
          }}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', width: '100%', height: '60px', borderRadius: '16px', border: '1.5px solid #1B4965', background: '#fff', color: '#1B4965', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16px', cursor: 'pointer', marginTop: '4px' }}
        >
          <Speaker size={20} color="#1B4965" />
          Coba Suara Narasi
        </button>

        {/* support notes */}
        <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(98,182,203,0.08)', border: '1px solid rgba(98,182,203,0.25)' }}>
          <p style={{ margin: 0, fontSize: '13px', color: '#1B4965', lineHeight: 1.5 }}>
            Suara: {ttsSupported() ? 'didukung perangkat ini ✅' : 'tidak tersedia di perangkat ini ⚠️'} · Getaran: {hapticsSupported() ? 'didukung ✅' : 'tidak tersedia ⚠️'}
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '12.5px', color: '#6C757D' }}>🎧 Gunakan headphone untuk pengalaman terbaik.</p>
        </div>
      </div>

      {/* Mode Guru entry */}
      <button
        onClick={() => { vibrate('navigate'); narrate('Membuka Mode Guru.'); go('modeGuru'); }}
        style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', minHeight: '64px', padding: '14px 18px', borderRadius: '16px', background: 'rgba(27,73,101,0.06)', border: '1.5px solid rgba(27,73,101,0.15)', cursor: 'pointer', marginTop: '16px' }}
      >
        <span aria-hidden style={{ fontSize: '24px' }}>👩‍🏫</span>
        <div style={{ flex: 1, textAlign: 'left' }}>
          <p style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '17px', color: '#1B4965' }}>Mode Guru</p>
          <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#6C757D' }}>Kelola bank soal (perlu PIN).</p>
        </div>
        <ChevronRight size={22} color="#6C757D" />
      </button>
    </div>
  );
}
