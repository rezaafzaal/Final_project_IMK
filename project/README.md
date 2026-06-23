# Tangga Suara — Audio Snake & Ladder Game

Permainan ular tangga **berbasis audio** untuk **anak tunanetra usia 6–14 tahun**, dirender sebagai **web mobile**. App ini melayani 3 audiens:
1. **Anak tunanetra** (user utama) — bermain lewat suara, haptic, dan gesture.
2. **Guru / orang tua** (sighted) — mengelola bank soal lewat mode visual.
3. **Demo IMK** — visualisasi dari pengalaman audio untuk presentasi.

## Design Philosophy
**"Visual representation of an audio experience."** Setiap layar menunjukkan secara visual apa yang user tunanetra **dengar** dan **rasakan** — bukan UI kosong dengan tombol invisible. Semua info kritis selalu dinarasikan (TTS) + diberi haptic + ditampilkan visual (redundant coding).

---

## Target Tech Stack (implementasi)
- **Frontend:** React + **Vite** + **PWA** (installable, offline) + Tailwind CSS + **Zustand** (state game).
- **Backend:** mulai dari **JSON lokal** (di-cache untuk offline), abstraksi di balik repository agar bisa di-swap ke **Supabase** (Postgres + Auth + Storage) tanpa ubah UI.
- **Web API wajib (inti app, bukan opsional):**
  - `window.speechSynthesis` — narasi TTS **bahasa Indonesia (`id-ID`)**.
  - `navigator.vibrate()` — haptic pattern.
  - **ARIA live regions** + focus management — kompatibel screen reader (TalkBack / VoiceOver).

> File desain berekstensi `.dc.html` adalah **referensi visual + interaksi** (HTML/CSS/JS). Mereka memakai runtime `support.js` — **abaikan runtime itu**, jangan dipakai ulang. Baca markup & style-nya untuk spec yang presisi, lalu **tulis ulang bersih sebagai komponen React**.

---

## Design System

**Warna**
| Token | Hex | Pakai untuk |
|---|---|---|
| Primary (navy) | `#1B4965` | trust, teks utama di light mode |
| Secondary (sky) | `#62B6CB` | playful, narasi/audio |
| Accent (orange) | `#F4A261` | energi, reward, CTA utama |
| Success (teal) | `#2A9D8F` | jawaban benar, tangga |
| Danger (coral) | `#E76F51` | ular/salah (lembut, tidak menakutkan) |
| Surface | `#F8F9FA` | background light mode |
| Surface Dark | `#1A1A2E` | background gameplay |

**Tipografi:** Heading = **Nunito** (700–900), Body = **Inter**. Minimal **18px** semua teks, **22px** label tombol.

**Layout:** mobile-first 390px (max-width 430px, centered). Touch target min **48×48px**; tombol utama full-width, height **72–80px**, radius **24px**; card radius **16px**; base spacing **16px**.

**Mode:** **dark** untuk gameplay (Gameplay, Scan, Kuis), **light** untuk menu (Home, Setup, Tutorial, Mode Guru, Skor).

**Signature element — Audio Pulse Ring:** lingkaran konsentris beranimasi dari center saat ada audio feedback. Warna ring sesuai konteks (orange=reward, teal=benar, coral=ular, sky=narasi).

**Visual language audio/haptic:** speaker icon + waveform = sedang berbicara; ripple = haptic aktif; pola titik (`•`, `• •• •••`) = pola getaran; border glow = elemen sedang fokus/disentuh.

---

## 8 Layar (file desain → fungsi → interaksi kunci)

1. **`TanggaSuara-Home.dc.html`** — Halaman Utama (dark). Logo Audio Pulse Ring, 3 tombol besar (Mulai Bermain / Tutorial / Pengaturan), toggle musik. Pola **touch-to-hear**.
2. **`TanggaSuara-Setup.dc.html`** — Setup 3 step (light): jumlah pemain 1–4 (swipe ±), kategori (multi-select), tingkat kesulitan. Step indicator + slide transition.
3. **`TanggaSuara-Gameplay.dc.html`** — Gameplay utama (dark). Track linier 100 petak, marker pemain, dadu fungsional, **narration bar**, status giliran + progress, hint swipe Scan / dua-jari Status.
4. **`TanggaSuara-ScanMode.dc.html`** — Overlay Scan (swipe up). Daftar 6 petak ke depan + **pola haptic per jenis petak** + narasi audio per kartu.
5. **`TanggaSuara-Kuis.dc.html`** — Kuis edukasi (dark). Pertanyaan + 3 opsi, pola **sentuh→pilih→ketuk-dua-kali konfirmasi**, feedback benar (teal + confetti) / salah (orange + penjelasan, tanpa hukuman).
6. **`TanggaSuara-Tutorial.dc.html`** — Tutorial 4 tahap (light), tiap tahap ada **practice mini**: Navigasi, Dadu, Scan, Kuis. Error-tolerant.
7. **`TanggaSuara-ModeGuru.dc.html`** — Mode guru (light, visual biasa). **PIN gate (demo: 1234)** → dashboard stats per kategori → **CRUD soal** (form sheet add/edit, preview TTS, konfirmasi hapus) → keluar (konfirmasi).
8. **`TanggaSuara-SkorAkhir.dc.html`** — Skor akhir (dark, celebratory). Winner card, papan skor semua pemain, rekap kuis (expandable), lencana achievement, tombol Main Lagi / Kembali ke Menu.

---

## Pola Interaksi (berlaku di semua layar anak)
- **Touch-to-Hear:** sentuh pertama = highlight + border glow + bacakan label (TTS). **Ketuk dua kali** dalam ~650ms = konfirmasi aksi (error prevention).
- **Audio Feedback:** speaker icon + waveform animasi selama narasi aktif.
- **Haptic Feedback:** `navigator.vibrate(pattern)` tiap event penting; pola berbeda per jenis (lihat tabel di bawah).
- **Current Focus:** border glow + scale 1.03–1.05 pada elemen aktif.
- **Gesture:** swipe ←/→ (pilih/ubah nilai), swipe ↑ (Scan Mode), tap dua jari (status lengkap), shake (lempar dadu — pakai `devicemotion`).

**Pola haptic (saran):**
| Event | Pola `vibrate()` (ms) |
|---|---|
| Petak kosong | `[40]` |
| Tangga (naik) | `[30,40,60,40,90]` (rising) |
| Ular (turun) | `[90,40,60,40,30]` (falling) |
| Kuis/edukasi | `[50,60,50,60,50]` (berirama) |
| Jawaban benar | `[40,30,40]` |
| Jawaban salah | `[120]` (satu getar lembut) |

---

## Game Logic

- **Papan: 100 petak.** Menang saat mencapai/melewati petak 100.
- **Dadu:** random 1–6, animasi spin, lalu gerakkan pemain.
- **Giliran:** rotasi antar pemain (1–4).
- **Tangga / Ular / Edukasi** dideteksi saat **mendarat** (cek urutan: tangga → ular → edukasi).
- **Petak edukasi → munculkan kuis.** Giliran **TIDAK** langsung berpindah; tunggu jawaban.
  - **Benar → bonus +3 petak** (maju), narasi pujian.
  - **Salah → tetap di petak** (tanpa turun/hukuman) + bacakan penjelasan.
- Semua transisi (dadu, gerak, tangga, ular, menang) **dinarasikan** lewat narration bar + TTS + haptic.

**Seed config papan (boleh diubah, simpan sebagai data):**
```js
const ladders = { 4:23, 13:46, 33:49, 42:63, 50:69, 62:81, 74:92 };
const snakes  = { 27:9, 40:19, 54:34, 66:45, 76:58, 89:53, 95:72 };
const eduTiles = [3,7,11,17,22,31,37,45,48,57,60,65,70,78,85,92,97];
```

---

## Data Model

```ts
type Category = 'umum' | 'matematika' | 'mandiri';      // Pengetahuan Umum, Matematika, Kemandirian
type Difficulty = 'mudah' | 'sedang' | 'sulit';         // 6–8 / 9–11 / 12–14 thn

interface Question {
  id: string;
  category: Category;
  difficulty: Difficulty;
  text: string;                 // "Apa ibukota Indonesia?"
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;          // dibacakan saat salah
}

interface Player { id: number; name: string; color: string; position: number; quizCorrect: number; quizTotal: number; }

interface GameConfig { numPlayers: 1|2|3|4; categories: Category[]; difficulty: Difficulty; }

interface GameState { config: GameConfig; players: Player[]; currentPlayer: number; dice: number|null; phase: 'idle'|'rolling'|'moving'|'quiz'|'finished'; }

interface Achievement { id: string; name: string; icon: string; earned: boolean; } // mis. "Bintang Pelajar", "Roket Super", "Otak Encer", "Tepat Sasaran"
```

**Mode Guru** butuh: PIN (default `1234`), CRUD `Question`, hitung jumlah soal per kategori (warning jika < 5).

---

## Backend: JSON lokal → Supabase

Bungkus akses data di balik interface repository:
```ts
interface QuestionRepo {
  list(filter?: { category?: Category }): Promise<Question[]>;
  create(q: Omit<Question,'id'>): Promise<Question>;
  update(id: string, q: Partial<Question>): Promise<Question>;
  remove(id: string): Promise<void>;
}
```
- **Fase 1 — `LocalQuestionRepo`:** seed dari `public/data/questions.json`, simpan perubahan ke `localStorage`/IndexedDB (offline-first, cocok demo).
- **Fase 2 — `SupabaseQuestionRepo`:** tabel `questions` (kolom = field di atas), RLS, Auth untuk login guru. UI tidak berubah karena interface sama.

Skema Supabase minimal:
```sql
create table questions (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  difficulty text not null,
  text text not null,
  options jsonb not null,        -- ["A","B","C"]
  correct_index int not null,
  explanation text,
  created_at timestamptz default now()
);
```

---

## PWA & Accessibility (acceptance criteria)
- **PWA:** manifest + service worker; soal & aset ter-cache → **bisa main offline**; installable di home screen HP.
- **TTS:** semua label tombol, pertanyaan, narasi event dibacakan `id-ID`; bisa di-mute via toggle musik/suara.
- **Haptic:** tiap event penting memicu `navigator.vibrate` dengan pola sesuai tabel.
- **Screen reader:** struktur ARIA benar, `aria-live="assertive"` untuk narration bar, focus order logis, target ≥ 48px.
- **Touch-to-hear:** single tap menarasikan, double-tap mengeksekusi — konsisten di seluruh app.
- Semua warna mengikuti design system; kontras teks AA.
