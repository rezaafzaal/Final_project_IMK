import type { Category, Question, QuestionBankFile } from '@/types';
import type { QuestionFilter, QuestionRepo } from './QuestionRepo';

const STORAGE_KEY = 'tangga-suara/questions/v1';
const DATA_URL = `${import.meta.env.BASE_URL}data/questions.json`;

/**
 * Offline-first repository.
 *
 * Reads the seed bank from `public/data/questions.json` (cached by the service
 * worker for offline play), then mirrors all changes into `localStorage` so the
 * teacher's edits survive reloads without a network. Once a local copy exists it
 * becomes the source of truth.
 */
export class LocalQuestionRepo implements QuestionRepo {
  private cache: Question[] | null = null;
  private loading: Promise<Question[]> | null = null;

  private readStorage(): Question[] | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Question[];
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  private writeStorage(questions: Question[]): void {
    this.cache = questions;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
    } catch {
      // Storage may be unavailable (private mode / quota); keep the in-memory
      // copy so the current session still works.
    }
  }

  private async load(): Promise<Question[]> {
    if (this.cache) return this.cache;

    const stored = this.readStorage();
    if (stored) {
      this.cache = stored;
      return stored;
    }

    if (!this.loading) {
      this.loading = fetch(DATA_URL)
        .then((res) => {
          if (!res.ok) throw new Error(`Gagal memuat bank soal (${res.status})`);
          return res.json() as Promise<QuestionBankFile>;
        })
        .then((file) => {
          const seed = file.questions ?? [];
          this.writeStorage(seed);
          return seed;
        })
        .catch((err) => {
          // Network/seed failure: start from an empty (but functional) bank.
          console.error('[LocalQuestionRepo] seed load failed:', err);
          this.writeStorage([]);
          return [];
        })
        .finally(() => {
          this.loading = null;
        });
    }
    return this.loading;
  }

  async list(filter?: QuestionFilter): Promise<Question[]> {
    const all = await this.load();
    const result = filter?.category
      ? all.filter((q) => q.category === filter.category)
      : all;
    return result.map((q) => ({ ...q }));
  }

  async create(q: Omit<Question, 'id'>): Promise<Question> {
    const all = await this.load();
    const created: Question = { ...q, id: makeId(q.category) };
    this.writeStorage([created, ...all]);
    return { ...created };
  }

  async update(id: string, patch: Partial<Omit<Question, 'id'>>): Promise<Question> {
    const all = await this.load();
    const idx = all.findIndex((q) => q.id === id);
    if (idx === -1) throw new Error(`Soal tidak ditemukan: ${id}`);
    const updated: Question = { ...all[idx], ...patch, id };
    const next = all.slice();
    next[idx] = updated;
    this.writeStorage(next);
    return { ...updated };
  }

  async remove(id: string): Promise<void> {
    const all = await this.load();
    this.writeStorage(all.filter((q) => q.id !== id));
  }
}

function makeId(category: Category): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${category}-${Date.now().toString(36)}-${rand}`;
}
