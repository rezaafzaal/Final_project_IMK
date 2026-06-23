import { useEffect, useRef, useState } from 'react';
import { useUI } from '@/store/uiStore';
import { getQuestionRepo } from '@/repo';
import {
  CATEGORY_COLOR,
  CATEGORY_ICON,
  CATEGORY_LABEL,
  DIFFICULTY_COLOR,
  DIFFICULTY_LABEL,
  type Category,
  type CorrectIndex,
  type Difficulty,
  type Question,
} from '@/types';
import { narrate } from '@/lib/announce';
import { speak } from '@/lib/tts';
import { vibrate } from '@/lib/haptics';
import { Cross, Edit, Logout, Plus, Speaker, Trash } from '@/components/icons';
import { Waveform } from '@/components/Waveform';

const CATEGORIES: Category[] = ['umum', 'matematika', 'mandiri'];
const DIFFICULTIES: Difficulty[] = ['mudah', 'sedang', 'sulit'];
const DEMO_PIN = '1234';
const LOW_THRESHOLD = 5;

interface FormState {
  category: Category;
  difficulty: Difficulty;
  text: string;
  a: string;
  b: string;
  c: string;
  correctIndex: CorrectIndex;
  explanation: string;
}

const blankForm = (): FormState => ({ category: 'umum', difficulty: 'mudah', text: '', a: '', b: '', c: '', correctIndex: 0, explanation: '' });

const repo = getQuestionRepo();

export function ModeGuruScreen() {
  const reset = useUI((s) => s.reset);

  const [screen, setScreen] = useState<'pin' | 'dashboard'>('pin');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const pinTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [filter, setFilter] = useState<'all' | Category>('all');

  const [sheet, setSheet] = useState<null | 'add' | 'edit'>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(blankForm());
  const [previewing, setPreviewing] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [exit, setExit] = useState(false);

  useEffect(() => {
    narrate('Mode Guru. Masukkan PIN untuk mengakses. PIN demo, satu dua tiga empat.', { assertive: true });
  }, []);

  const loadQuestions = async () => {
    const all = await repo.list();
    setQuestions(all);
  };

  // PIN handling
  const pinKey = (k: string) => {
    vibrate('tap');
    if (k === 'del') {
      setPin((p) => p.slice(0, -1));
      setPinError(false);
      return;
    }
    if (k === 'clr') {
      setPin('');
      setPinError(false);
      return;
    }
    setPinError(false);
    setPin((prev) => {
      const next = (prev + k).slice(0, 4);
      if (next.length === 4) {
        if (pinTimer.current) clearTimeout(pinTimer.current);
        pinTimer.current = setTimeout(async () => {
          if (next === DEMO_PIN) {
            await loadQuestions();
            setScreen('dashboard');
            setPin('');
            vibrate('correct');
            narrate('PIN benar. Selamat datang di Mode Guru.', { assertive: true });
          } else {
            setPinError(true);
            setPin('');
            vibrate('error');
            narrate('PIN salah, coba lagi.', { assertive: true });
          }
        }, 220);
      }
      return next;
    });
  };

  // CRUD
  const openAdd = () => {
    vibrate('tap');
    setForm(blankForm());
    setEditId(null);
    setPreviewing(false);
    setSheet('add');
    narrate('Tambah soal baru.');
  };
  const openEdit = (q: Question) => {
    vibrate('tap');
    setForm({ category: q.category, difficulty: q.difficulty, text: q.text, a: q.options[0], b: q.options[1], c: q.options[2], correctIndex: q.correctIndex, explanation: q.explanation });
    setEditId(q.id);
    setPreviewing(false);
    setSheet('edit');
    narrate('Edit soal.');
  };
  const closeForm = () => {
    setSheet(null);
    setPreviewing(false);
  };

  const previewTTS = () => {
    setPreviewing(true);
    vibrate('tap');
    const text = `${form.text || 'Pertanyaan kosong.'} Pilihan A, ${form.a}. Pilihan B, ${form.b}. Pilihan C, ${form.c}.`;
    speak(text, {
      onEnd: () => setPreviewing(false),
    });
    // Safety timeout in case onEnd never fires.
    setTimeout(() => setPreviewing(false), 6000);
  };

  const saveForm = async () => {
    if (!form.text.trim()) {
      vibrate('error');
      narrate('Tulis pertanyaan dulu sebelum menyimpan.', { assertive: true });
      return;
    }
    vibrate('confirm');
    const payload = {
      category: form.category,
      difficulty: form.difficulty,
      text: form.text.trim(),
      options: [form.a.trim(), form.b.trim(), form.c.trim()] as [string, string, string],
      correctIndex: form.correctIndex,
      explanation: form.explanation.trim(),
    };
    if (sheet === 'edit' && editId) {
      await repo.update(editId, payload);
      narrate('Soal diperbarui.', { assertive: true });
    } else {
      await repo.create(payload);
      narrate('Soal baru ditambahkan.', { assertive: true });
    }
    await loadQuestions();
    closeForm();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    vibrate('confirm');
    await repo.remove(deleteId);
    setDeleteId(null);
    await loadQuestions();
    narrate('Soal dihapus.', { assertive: true });
  };

  const confirmExit = () => {
    vibrate('navigate');
    setExit(false);
    reset('home');
  };

  // derived
  const counts: Record<Category, number> = { umum: 0, matematika: 0, mandiri: 0 };
  questions.forEach((q) => {
    counts[q.category] += 1;
  });
  const filtered = filter === 'all' ? questions : questions.filter((q) => q.category === filter);
  const deleteText = questions.find((q) => q.id === deleteId)?.text ?? '';
  const formValid = form.text.trim().length > 0;

  // ---- PIN screen ----
  if (screen === 'pin') {
    const keyDefs: [string, string][] = [
      ['1', '1'], ['2', '2'], ['3', '3'],
      ['4', '4'], ['5', '5'], ['6', '6'],
      ['7', '7'], ['8', '8'], ['9', '9'],
      ['clr', '✕'], ['0', '0'], ['del', '⌫'],
    ];
    return (
      <div style={{ position: 'relative', minHeight: '100dvh', background: '#F8F9FA', display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '28px 24px', gap: '8px' }}>
          <div style={{ width: '72px', height: '72px', borderRadius: '22px', background: '#1B4965', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '34px', marginBottom: '8px' }}>🔒</div>
          <h1 style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '25px', color: '#1B4965' }}>Mode Guru</h1>
          <p style={{ margin: '0 0 8px', textAlign: 'center', fontSize: '15px', color: '#6C757D' }}>Masukkan PIN untuk akses mode guru</p>

          <div style={{ display: 'flex', gap: '16px', margin: '6px 0', animation: pinError ? 'ts-shake-x .4s ease' : 'none' }}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{ width: '16px', height: '16px', borderRadius: '50%', background: pin.length > i ? (pinError ? '#E76F51' : '#1B4965') : 'transparent', border: `2px solid ${pinError ? '#E76F51' : pin.length > i ? '#1B4965' : '#C5D0D6'}`, transition: 'all .15s ease' }} />
            ))}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '14px', fontWeight: 700, color: pinError ? '#E76F51' : 'transparent', minHeight: '20px' }}>{pinError ? 'PIN salah, coba lagi' : ' '}</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '14px', width: '100%', maxWidth: '280px', marginTop: '8px' }}>
            {keyDefs.map(([val, label]) => {
              const ctrl = val === 'del' || val === 'clr';
              return (
                <button
                  key={val}
                  onClick={() => pinKey(val)}
                  aria-label={val === 'del' ? 'Hapus' : val === 'clr' ? 'Bersihkan' : `Angka ${val}`}
                  style={{ height: '64px', border: 'none', borderRadius: '18px', cursor: 'pointer', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: ctrl ? '20px' : '26px', background: ctrl ? '#EEF1F4' : '#fff', color: ctrl ? '#6C757D' : '#1B4965', boxShadow: '0 2px 6px rgba(27,73,101,0.07)' }}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <p style={{ margin: '14px 0 0', fontSize: '12.5px', color: '#9AA4AC' }}>Demo PIN: 1234</p>
          <button onClick={() => reset('home')} style={{ marginTop: '6px', border: 'none', background: 'transparent', color: '#6C757D', fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}>Kembali ke menu</button>
        </div>
      </div>
    );
  }

  // ---- Dashboard ----
  return (
    <div style={{ position: 'relative', minHeight: '100dvh', background: '#F8F9FA', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ flex: 'none', padding: '18px 18px 14px', background: '#fff', borderBottom: '1px solid #ECEFF1' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '999px', background: 'rgba(27,73,101,0.08)', border: '1px solid rgba(27,73,101,0.15)' }}>
            <span aria-hidden style={{ fontSize: '18px' }}>👩‍🏫</span>
            <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '15px', color: '#1B4965' }}>Mode Guru</span>
          </span>
          <button onClick={() => setExit(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 14px', border: '1.5px solid #E3E8EC', borderRadius: '12px', background: '#fff', color: '#6C757D', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer' }}>
            <Logout size={16} />
            Mode Anak
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '18px 18px 96px' }}>
        {/* STATS */}
        <p style={smallLabel}>Ringkasan Soal</p>
        <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '6px', marginBottom: '24px' }}>
          {CATEGORIES.map((c) => {
            const count = counts[c];
            const low = count < LOW_THRESHOLD;
            const color = CATEGORY_COLOR[c];
            return (
              <div key={c} style={{ flex: 'none', width: '136px', display: 'flex', flexDirection: 'column', gap: '6px', padding: '14px', borderRadius: '16px', background: '#fff', border: `1px solid ${color}33`, borderTop: `3px solid ${color}`, boxShadow: '0 1px 4px rgba(27,73,101,0.05)' }}>
                <span aria-hidden style={{ fontSize: '22px', lineHeight: 1 }}>{CATEGORY_ICON[c]}</span>
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: '30px', color, lineHeight: 1 }}>{count}</span>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#1B4965', lineHeight: 1.25 }}>{CATEGORY_LABEL[c]}</span>
                {low && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '2px', padding: '3px 8px', borderRadius: '8px', background: 'rgba(244,162,97,0.16)', fontSize: '11px', fontWeight: 800, color: '#d98038' }}>⚠️ Tambah soal!</span>}
              </div>
            );
          })}
        </div>

        {/* FILTER */}
        <p style={smallLabel}>Daftar Soal ({filtered.length})</p>
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '10px', margin: '12px 0 14px' }}>
          {(['all', ...CATEGORIES] as const).map((f) => {
            const active = filter === f;
            const label = f === 'all' ? 'Semua' : CATEGORY_LABEL[f];
            return (
              <button key={f} onClick={() => { vibrate('tap'); setFilter(f); }} style={{ flex: 'none', height: '38px', padding: '0 16px', borderRadius: '999px', cursor: 'pointer', fontSize: '13.5px', fontWeight: 700, whiteSpace: 'nowrap', transition: 'all .15s ease', border: active ? '1.5px solid #1B4965' : '1.5px solid #E3E8EC', background: active ? '#1B4965' : '#fff', color: active ? '#fff' : '#6C757D' }}>{label}</button>
            );
          })}
        </div>

        {/* LIST */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filtered.map((q) => (
            <div key={q.id} style={{ background: '#fff', border: '1px solid #ECEFF1', borderRadius: '16px', padding: '14px', boxShadow: '0 1px 4px rgba(27,73,101,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 800, color: CATEGORY_COLOR[q.category], background: `${CATEGORY_COLOR[q.category]}1a` }}>{CATEGORY_LABEL[q.category]}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, color: DIFFICULTY_COLOR[q.difficulty], background: `${DIFFICULTY_COLOR[q.difficulty]}14` }}>{DIFFICULTY_LABEL[q.difficulty]}</span>
              </div>
              <p style={{ margin: '0 0 12px', fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: '16px', lineHeight: 1.4, color: '#1B4965' }}>{q.text}</p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => openEdit(q)} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', height: '42px', border: '1.5px solid #62B6CB', borderRadius: '12px', background: 'rgba(98,182,203,0.08)', color: '#1B4965', fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}>
                  <Edit size={16} />
                  Edit
                </button>
                <button onClick={() => { vibrate('tap'); setDeleteId(q.id); }} aria-label="Hapus soal" style={{ flex: 'none', width: '48px', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid #F3C9BE', borderRadius: '12px', background: 'rgba(231,111,81,0.06)', color: '#E76F51', cursor: 'pointer' }}>
                  <Trash size={17} />
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div style={{ padding: '30px 20px', textAlign: 'center', color: '#9AA4AC' }}>
              <p style={{ margin: 0, fontSize: '15px' }}>Belum ada soal di kategori ini.</p>
            </div>
          )}
        </div>
      </div>

      {/* FAB */}
      <button onClick={openAdd} style={{ position: 'absolute', bottom: '22px', left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: '10px', height: '60px', padding: '0 26px', border: 'none', borderRadius: '18px', background: 'linear-gradient(135deg,#F6AE72,#F4A261)', color: '#1B2A3A', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '18px', cursor: 'pointer', boxShadow: '0 10px 26px rgba(244,162,97,0.45)', zIndex: 8 }}>
        <Plus size={22} />
        Tambah Soal
      </button>

      {/* FORM SHEET */}
      {sheet && (
        <>
          <div onClick={closeForm} style={{ position: 'absolute', inset: 0, zIndex: 20, background: 'rgba(20,30,45,0.45)', animation: 'ts-fade .2s ease both' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 21, maxHeight: '94vh', display: 'flex', flexDirection: 'column', background: '#fff', borderTopLeftRadius: '24px', borderTopRightRadius: '24px', animation: 'ts-sheet .32s cubic-bezier(.4,0,.2,1) both' }}>
            <div style={{ flex: 'none', padding: '16px 20px 12px', borderBottom: '1px solid #ECEFF1' }}>
              <div style={{ width: '44px', height: '5px', borderRadius: '3px', background: '#E3E8EC', margin: '0 auto 12px' }} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ margin: 0, fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '21px', color: '#1B4965' }}>{sheet === 'edit' ? 'Edit Soal' : 'Tambah Soal Baru'}</h2>
                <button onClick={closeForm} aria-label="Tutup" style={{ width: '38px', height: '38px', border: 'none', borderRadius: '12px', background: '#F1F4F6', color: '#6C757D', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                  <Cross size={20} color="currentColor" strokeWidth={2.4} />
                </button>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px' }}>
              <FieldLabel>Kategori</FieldLabel>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '18px', flexWrap: 'wrap' }}>
                {CATEGORIES.map((c) => (
                  <button key={c} onClick={() => setForm((f) => ({ ...f, category: c }))} style={chip(form.category === c, CATEGORY_COLOR[c])}>{CATEGORY_LABEL[c]}</button>
                ))}
              </div>

              <FieldLabel>Tingkat Kesulitan</FieldLabel>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
                {DIFFICULTIES.map((d) => (
                  <button key={d} onClick={() => setForm((f) => ({ ...f, difficulty: d }))} style={{ ...chip(form.difficulty === d, DIFFICULTY_COLOR[d]), flex: 1, justifyContent: 'center', display: 'flex', alignItems: 'center' }}>{DIFFICULTY_LABEL[d]}</button>
                ))}
              </div>

              <FieldLabel>Pertanyaan</FieldLabel>
              <textarea value={form.text} onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))} placeholder="Tulis pertanyaan di sini…" rows={2} style={{ width: '100%', padding: '12px 14px', border: '1.5px solid #E3E8EC', borderRadius: '14px', fontSize: '16px', color: '#1B4965', resize: 'none', marginBottom: '18px', lineHeight: 1.4 }} />

              <FieldLabel>Pilihan Jawaban &amp; Kunci</FieldLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '8px' }}>
                {([['a', 'A', 0], ['b', 'B', 1], ['c', 'C', 2]] as const).map(([field, letter, idx]) => {
                  const isCorrect = form.correctIndex === idx;
                  return (
                    <div key={field} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <button onClick={() => setForm((f) => ({ ...f, correctIndex: idx as CorrectIndex }))} aria-label={`Tandai pilihan ${letter} sebagai jawaban benar`} aria-pressed={isCorrect} style={{ width: '34px', height: '34px', flex: 'none', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', border: isCorrect ? 'none' : '2px solid #C5D0D6', background: isCorrect ? '#2A9D8F' : '#fff', transition: 'all .15s ease' }}>
                        {isCorrect && <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#fff' }} />}
                      </button>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '14px', color: '#9AA4AC' }}>{letter}</span>
                        <input value={form[field]} onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))} placeholder={`Jawaban ${letter}`} style={{ width: '100%', height: '48px', padding: '0 14px 0 38px', borderRadius: '12px', fontSize: '15px', color: '#1B4965', border: isCorrect ? '1.5px solid #2A9D8F' : '1.5px solid #E3E8EC', background: isCorrect ? 'rgba(42,157,143,0.05)' : '#fff' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p style={{ margin: '0 0 18px', fontSize: '12.5px', color: '#9AA4AC' }}>Ketuk lingkaran di kiri untuk menandai jawaban benar.</p>

              <FieldLabel>Penjelasan Jawaban</FieldLabel>
              <textarea value={form.explanation} onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))} placeholder="Penjelasan yang dibacakan saat jawaban salah…" rows={2} style={{ width: '100%', padding: '12px 14px', border: '1.5px solid #E3E8EC', borderRadius: '14px', fontSize: '16px', color: '#1B4965', resize: 'none', marginBottom: '16px', lineHeight: 1.4 }} />

              <button onClick={previewTTS} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', width: '100%', height: '52px', border: '1.5px solid #1B4965', borderRadius: '16px', background: previewing ? 'rgba(27,73,101,0.06)' : '#fff', color: '#1B4965', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16px', cursor: 'pointer' }}>
                {previewing ? <Waveform color="#1B4965" bars={3} height={18} speed={0.6} /> : <Speaker size={18} color="#1B4965" />}
                <span>{previewing ? 'Sedang membacakan…' : 'Preview Pertanyaan'}</span>
              </button>
            </div>

            <div style={{ flex: 'none', display: 'flex', gap: '12px', padding: '14px 20px', borderTop: '1px solid #ECEFF1' }}>
              <button onClick={closeForm} style={{ flex: 'none', width: '110px', height: '54px', border: '1.5px solid #E3E8EC', borderRadius: '16px', background: '#fff', color: '#6C757D', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16px', cursor: 'pointer' }}>Batal</button>
              <button onClick={saveForm} style={{ flex: 1, height: '54px', border: 'none', borderRadius: '16px', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '17px', cursor: formValid ? 'pointer' : 'not-allowed', background: formValid ? '#1B4965' : '#D7DDE2', color: formValid ? '#fff' : '#9AA4AC' }}>Simpan</button>
            </div>
          </div>
        </>
      )}

      {/* DELETE CONFIRM */}
      {deleteId != null && (
        <div onClick={() => setDeleteId(null)} style={overlayCenter}>
          <div onClick={(e) => e.stopPropagation()} style={dialogCard}>
            <div style={{ width: '60px', height: '60px', margin: '0 auto 14px', borderRadius: '50%', background: 'rgba(231,111,81,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Trash size={28} color="#E76F51" />
            </div>
            <h3 style={dialogTitle}>Yakin hapus soal ini?</h3>
            <p style={{ margin: '0 0 20px', fontSize: '14.5px', lineHeight: 1.45, color: '#6C757D' }}>"{deleteText}"</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setDeleteId(null)} style={dialogCancel}>Batal</button>
              <button onClick={confirmDelete} style={{ ...dialogConfirm, background: '#E76F51' }}>Hapus</button>
            </div>
          </div>
        </div>
      )}

      {/* EXIT CONFIRM */}
      {exit && (
        <div onClick={() => setExit(false)} style={overlayCenter}>
          <div onClick={(e) => e.stopPropagation()} style={dialogCard}>
            <div style={{ width: '60px', height: '60px', margin: '0 auto 14px', borderRadius: '50%', background: 'rgba(98,182,203,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px' }}>🚪</div>
            <h3 style={dialogTitle}>Keluar dari Mode Guru?</h3>
            <p style={{ margin: '0 0 20px', fontSize: '14.5px', lineHeight: 1.45, color: '#6C757D' }}>Kamu akan kembali ke mode anak. PIN akan diminta lagi untuk masuk.</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setExit(false)} style={dialogCancel}>Batal</button>
              <button onClick={confirmExit} style={{ ...dialogConfirm, background: '#1B4965' }}>Ya, Keluar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const smallLabel = { margin: '0 0 12px', fontSize: '12.5px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' as const, color: '#9AA4AC' };

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#6C757D', marginBottom: '8px' }}>{children}</label>;
}

function chip(active: boolean, color: string) {
  return {
    flex: 'none' as const,
    height: '40px',
    padding: '0 16px',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 700,
    border: active ? `2px solid ${color}` : '1.5px solid #E3E8EC',
    background: active ? `${color}14` : '#fff',
    color: active ? color : '#6C757D',
    transition: 'all .15s ease',
  };
}

const overlayCenter = { position: 'absolute' as const, inset: 0, zIndex: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '28px', background: 'rgba(20,30,45,0.5)', animation: 'ts-fade .2s ease both' };
const dialogCard = { width: '100%', background: '#fff', borderRadius: '22px', padding: '24px', textAlign: 'center' as const, animation: 'ts-pop .25s ease-out both' };
const dialogTitle = { margin: '0 0 6px', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '20px', color: '#1B4965' };
const dialogCancel = { flex: 1, height: '52px', border: '1.5px solid #E3E8EC', borderRadius: '16px', background: '#fff', color: '#6C757D', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16px', cursor: 'pointer' };
const dialogConfirm = { flex: 1, height: '52px', border: 'none', borderRadius: '16px', color: '#fff', fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: '16px', cursor: 'pointer' };
