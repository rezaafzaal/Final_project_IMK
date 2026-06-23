# Tangga Suara — Cara Menjalankan & Peta Arsitektur

Implementasi React + Vite + PWA + Tailwind + Zustand (TypeScript) dari spesifikasi
di [`README.md`](./README.md). Semua `*.dc.html` hanya referensi visual — ditulis
ulang bersih sebagai komponen React (runtime `support.js` diabaikan).

## Menjalankan

```bash
cd project
npm install
npm run dev        # server pengembangan (http://localhost:5173)
```

Perintah lain:

```bash
npm run build      # build produksi + service worker (folder dist/)
npm run preview    # menyajikan hasil build (untuk uji offline/PWA)
npm run typecheck  # pengecekan tipe TypeScript
npm run gen:icons  # regenerasi ikon PWA (public/icons/*.png)
```

> Service worker hanya aktif pada hasil **build** (`npm run preview`), bukan saat
> `npm run dev`. Untuk menguji offline & "install to home screen", jalankan
> `npm run build && npm run preview`.

## Backend soal (repository pattern)

Akses data dibungkus di balik `QuestionRepo` (`src/repo/QuestionRepo.ts`):

- **Default — `LocalQuestionRepo`**: seed dari `public/data/questions.json`,
  perubahan disimpan ke `localStorage` (offline-first).
- **`SupabaseQuestionRepo`**: aktif bila `.env` diisi (lihat `.env.example`):

  ```env
  VITE_QUESTION_REPO=supabase
  VITE_SUPABASE_URL=...
  VITE_SUPABASE_ANON_KEY=...
  ```

  UI tidak berubah karena memakai interface yang sama. Skema tabel `questions`
  ada di `README.md`.

## Web API nyata (bukan placeholder)

- **TTS** — `src/lib/tts.ts` memakai `window.speechSynthesis` dengan `lang=id-ID`
  (memilih voice `id-*` bila ada). Bisa di-mute via toggle Suara di Pengaturan.
- **Haptic** — `src/lib/haptics.ts` memakai `navigator.vibrate()` dengan pola per
  jenis kejadian sesuai tabel di README.
- **Gesture** — `src/lib/gestures.ts`: swipe (pointer), shake (`devicemotion`,
  dengan permintaan izin iOS), serta touch-to-hear (`src/lib/useTouchToHear.ts`).
- **A11y** — ARIA live region global (`src/components/LiveRegion.tsx`) +
  `aria-live="assertive"` pada narration bar; target sentuh ≥ 48px; fokus logis.
- **Musik latar** — `src/lib/music.ts` membangkitkan pad ambient via Web Audio
  (tanpa file aset), mengikuti toggle musik/suara.

## Peta folder

```
src/
  main.tsx, App.tsx        # entry + router sederhana (uiStore) + wiring musik/TTS
  types.ts                 # model domain (Question, Player, GameConfig, …)
  data/
    board.ts               # seed tangga/ular/edu, palet, helper petak
    achievements.ts        # lencana akhir permainan
  repo/                    # QuestionRepo + Local + Supabase + factory
  store/
    settingsStore.ts       # soundOn / musicOn / hapticOn (persisted)
    gameStore.ts           # state machine permainan + narasi/haptic per kejadian
    uiStore.ts             # navigasi antar layar
  lib/                     # tts, haptics, music, gestures, announce, hooks
  components/              # icons, AudioPulseRing, Waveform, NarrationBar, LiveRegion
  screens/                 # 9 layar (8 desain + Pengaturan)
```

## Catatan keputusan desain

- **Pengaturan**: tombol "Pengaturan" di Home tidak punya file `.dc.html`, jadi
  dibuat layar utilitas konsisten design system (toggle Suara/Musik/Getaran,
  uji suara, dan pintu masuk Mode Guru).
- **Kuis**: muncul sebagai layar penuh (desain `TanggaSuara-Kuis`) saat mendarat
  di petak edukasi; giliran tidak berpindah sampai dijawab. Benar → +3 petak.
- **Mode Guru**: dijangkau dari Pengaturan, gerbang PIN demo `1234`.
