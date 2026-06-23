# Tangga Suara — Audio Snake & Ladder Game

Laporan proyek implementasi. Permainan **ular tangga berbasis audio** untuk
**anak tunanetra usia 6–14 tahun**, berjalan sebagai **web mobile (PWA)**.

> Kode aplikasi ada di folder [`project/`](./project). Spesifikasi desain asli
> (handoff) ada di [`project/README.md`](./project/README.md), dan panduan teknis
> ringkas di [`project/RUNNING.md`](./project/RUNNING.md).

---

## 1. Deskripsi Aplikasi

**Tangga Suara** adalah permainan ular tangga edukatif yang dirancang dengan
prinsip **"visualisasi dari pengalaman audio"**: setiap informasi penting
disampaikan secara **berlapis (redundant coding)** — diucapkan (suara/TTS),
digetarkan (haptic), **dan** ditampilkan secara visual — sehingga dapat
dimainkan oleh anak tunanetra sekaligus terlihat jelas saat didemokan.

Aplikasi melayani **3 audiens**:

1. **Anak tunanetra** (pengguna utama) — bermain lewat suara, getaran, dan gestur.
2. **Guru / orang tua** (awas) — mengelola bank soal melalui **Mode Guru** (visual).
3. **Demo IMK** — tampilan visual yang merepresentasikan pengalaman audio untuk
   keperluan presentasi.

Cara main singkat: pemain melempar dadu (ketuk dua kali atau **goyang HP**),
bidak bergerak di papan 100 petak. Mendarat di **tangga** naik, di **ular** turun,
dan di **petak edukasi** muncul **kuis**; jawaban benar memberi **bonus +3 petak**
tanpa hukuman bila salah. Pemain pertama mencapai petak 100 menang.

**Stack:** React 18 + Vite + TypeScript, Tailwind CSS, Zustand (state), PWA
(installable + offline). Bank soal memakai pola **repository** (JSON lokal,
dapat di-swap ke Supabase tanpa mengubah UI).

---

## 2. Fitur Aplikasi

### Aksesibilitas inti (Web API nyata, bukan placeholder)
- **Text-to-Speech (TTS)** Bahasa Indonesia (`speechSynthesis`, `lang=id-ID`) —
  membacakan label tombol, pertanyaan, dan setiap kejadian permainan.
- **Haptic** (`navigator.vibrate`) dengan **pola berbeda per kejadian**
  (petak kosong, tangga naik, ular turun, kuis, benar, salah, menang).
- **Touch-to-Hear**: sentuh sekali = dengar label (highlight + glow), **ketuk
  dua kali** = konfirmasi aksi (pencegahan kesalahan).
- **Gestur**: swipe (pilih/ubah nilai, buka Scan Mode), **shake** untuk lempar
  dadu (`devicemotion`, lengkap dengan permintaan izin iOS).
- **Screen reader**: ARIA live region global + `aria-live="assertive"` pada
  narration bar, urutan fokus logis, target sentuh ≥ 48px, kontras warna AA.
- **PWA**: manifest + service worker; soal & aset ter-cache → **bisa main
  offline** dan **installable** ke home screen.

### 9 Layar
| Layar | Fungsi |
|---|---|
| **Home** | Logo Audio Pulse Ring, tombol Mulai/Tutorial/Pengaturan, toggle musik. |
| **Setup** | 3 langkah: jumlah pemain (1–4), kategori (multi-pilih), tingkat kesulitan. |
| **Tutorial** | 4 tahap dengan latihan: Navigasi, Dadu, Scan, Kuis (error-tolerant). |
| **Gameplay** | Papan 100 petak, dadu fungsional, narration bar, status giliran. |
| **Scan Mode** | Pratinjau 6 petak ke depan + visualisasi pola haptik per jenis. |
| **Kuis** | Pertanyaan + 3 opsi, feedback benar (confetti) / salah (penjelasan). |
| **Skor Akhir** | Kartu juara, papan skor, rekap kuis, lencana pencapaian. |
| **Mode Guru** | Gerbang PIN (demo `1234`) → dashboard statistik → CRUD soal + preview TTS. |
| **Pengaturan** | Toggle Suara/Musik/Getaran, uji suara, pintu masuk Mode Guru. |

### Logika permainan
- Papan 100 petak; deteksi saat mendarat dengan urutan **tangga → ular → edukasi**.
- Dadu acak 1–6 dengan animasi; rotasi giliran 1–4 pemain.
- Petak edukasi memunculkan kuis; **giliran tidak berpindah** sampai dijawab.
  Benar → maju 3 petak; salah → tetap di tempat + penjelasan dibacakan.
- Musik latar ambient dibangkitkan via Web Audio (tanpa file aset), mengikuti
  toggle suara/musik.

### Bank soal (backend fleksibel)
- **Default**: `LocalQuestionRepo` — seed dari `public/data/questions.json`,
  perubahan disimpan ke `localStorage` (offline-first).
- **Opsional**: `SupabaseQuestionRepo` — aktif lewat variabel `.env`, UI tidak
  berubah karena memakai interface `QuestionRepo` yang sama.

---

## 3. Penjelasan Kode (Umum)

Seluruh kode aplikasi berada di [`project/src/`](./project/src). Arsitektur
memisahkan **data → logika → tampilan** agar mudah dirawat dan di-swap.

```
project/
  public/data/questions.json   # bank soal awal (seed), ikut di-cache offline
  scripts/
    gen-icons.mjs              # generator ikon PWA (pure Node, tanpa dependensi)
    shots.mjs / shots-tutorial.mjs   # skrip screenshot otomatis (Playwright)
  src/
    main.tsx, App.tsx          # entry; App = "router" sederhana + wiring TTS/musik
    types.ts                   # model domain (Question, Player, GameConfig, dll.)
    data/
      board.ts                 # seed tangga/ular/edu, palet warna, helper petak
      achievements.ts          # perhitungan lencana akhir permainan
    repo/                      # QuestionRepo (interface) + Local + Supabase + factory
    store/                     # state global (Zustand)
      settingsStore.ts         #   soundOn / musicOn / hapticOn (persisted)
      gameStore.ts             #   state machine permainan + narasi/haptik tiap event
      uiStore.ts               #   navigasi antar layar
    lib/                       # integrasi Web API & utilitas
      tts.ts                   #   speechSynthesis id-ID + status "sedang bicara"
      haptics.ts               #   navigator.vibrate + tabel pola getaran
      music.ts                 #   ambient pad via Web Audio
      gestures.ts              #   useSwipe, useShake (devicemotion)
      useTouchToHear.ts        #   model sentuh-sekali-dengar / dua-kali-konfirmasi
      announce.ts, hooks.ts    #   ARIA live region + hook penghubung
    components/                # komponen UI bersama (AudioPulseRing, Waveform,
                               #   NarrationBar, LiveRegion, icons)
    screens/                   # 9 komponen layar
```

**Alur data utama:**
- **`gameStore`** adalah jantung aplikasi — sebuah *state machine* (`idle →
  rolling → moving → quiz → finished`). Setiap perubahan kejadian memanggil
  helper internal `say()` yang sekaligus: (1) mengatur teks narasi, (2)
  memanggil TTS, dan (3) memicu getaran — inilah implementasi *redundant coding*.
- **`settingsStore`** menyimpan preferensi (suara/musik/getaran) dan
  dipersistensikan ke `localStorage`. `tts.ts` & `haptics.ts` membaca store ini
  untuk menghormati tombol mute.
- **Layar** hanya membaca state dari store dan memanggil aksi; tidak menyimpan
  logika permainan. Navigasi diatur `uiStore` (enum layar + riwayat untuk
  tombol kembali).
- **`repo/`** menyembunyikan sumber data di balik satu interface, sehingga
  beralih dari JSON lokal ke Supabase tidak menyentuh kode UI sama sekali.

> Catatan: file desain `*.dc.html` hanya dipakai sebagai **referensi visual**.
> Runtime `support.js` diabaikan dan seluruh tampilan ditulis ulang sebagai
> komponen React yang bersih.

---

## 4. Cara Menjalankan di Lokal

Prasyarat: **Node.js 18+** (diuji dengan Node 22) dan npm.

```bash
cd project
npm install
npm run dev
```

Buka **http://localhost:5173** di browser. Untuk tampilan mobile yang pas,
aktifkan **device toolbar** di DevTools (Ctrl+Shift+M).

### Perintah lain
| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan (hot reload). |
| `npm run build` | Build produksi + service worker (folder `dist/`). |
| `npm run preview` | Menyajikan hasil build — untuk **uji PWA / offline / install**. |
| `npm run typecheck` | Pengecekan tipe TypeScript. |
| `npm run gen:icons` | Regenerasi ikon PWA. |

> **Uji fitur offline & "install ke HP"**: jalankan `npm run build` lalu
> `npm run preview` (service worker hanya aktif pada hasil build, bukan saat
> `npm run dev`).

### Mencoba di HP (disarankan — TTS & getaran paling terasa di perangkat asli)
```bash
cd project
npm run dev -- --host
```
Buka alamat **Network** yang ditampilkan (mis. `http://192.168.x.x:5173`) dari
browser HP yang satu jaringan WiFi. 🎧 Gunakan headphone untuk pengalaman terbaik.

### Catatan penggunaan
- **Suara** baru berbunyi setelah interaksi pertama (kebijakan autoplay browser).
- **Mode Guru**: Home → ⚙️ Pengaturan → Mode Guru, **PIN demo `1234`**.
- **Backend Supabase** (opsional): salin `.env.example` ke `.env`, isi
  `VITE_QUESTION_REPO=supabase` beserta URL & anon key.

---

*Dokumentasi tambahan: [`project/README.md`](./project/README.md) (spesifikasi
desain & design system) · [`project/RUNNING.md`](./project/RUNNING.md) (peta
arsitektur teknis).*
