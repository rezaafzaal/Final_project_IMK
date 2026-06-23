import type { Category, Question } from '@/types';

export interface QuestionFilter {
  category?: Category;
}

/**
 * Storage-agnostic access to the question bank. The UI only ever depends on
 * this interface, so the backing store (local JSON / Supabase) can be swapped
 * without touching screens — see the README "Backend: JSON lokal → Supabase".
 */
export interface QuestionRepo {
  list(filter?: QuestionFilter): Promise<Question[]>;
  create(q: Omit<Question, 'id'>): Promise<Question>;
  update(id: string, q: Partial<Omit<Question, 'id'>>): Promise<Question>;
  remove(id: string): Promise<void>;
}
