import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Category, CorrectIndex, Difficulty, Question } from '@/types';
import type { QuestionFilter, QuestionRepo } from './QuestionRepo';

/**
 * Phase 2 backend (README "Backend: JSON lokal → Supabase").
 *
 * Same interface as LocalQuestionRepo, so no screen changes are needed to swap.
 * Activated by setting VITE_QUESTION_REPO=supabase plus VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY. Expects a `questions` table matching the schema in
 * the README (options jsonb, correct_index int, etc.).
 */

/** Row shape in the `questions` table (snake_case columns). */
interface QuestionRow {
  id: string;
  category: string;
  difficulty: string;
  text: string;
  options: string[];
  correct_index: number;
  explanation: string | null;
}

function rowToQuestion(r: QuestionRow): Question {
  return {
    id: r.id,
    category: r.category as Category,
    difficulty: r.difficulty as Difficulty,
    text: r.text,
    options: [r.options[0] ?? '', r.options[1] ?? '', r.options[2] ?? ''],
    correctIndex: (r.correct_index as CorrectIndex) ?? 0,
    explanation: r.explanation ?? '',
  };
}

function questionToRow(q: Partial<Omit<Question, 'id'>>): Partial<QuestionRow> {
  const row: Partial<QuestionRow> = {};
  if (q.category !== undefined) row.category = q.category;
  if (q.difficulty !== undefined) row.difficulty = q.difficulty;
  if (q.text !== undefined) row.text = q.text;
  if (q.options !== undefined) row.options = q.options;
  if (q.correctIndex !== undefined) row.correct_index = q.correctIndex;
  if (q.explanation !== undefined) row.explanation = q.explanation;
  return row;
}

export class SupabaseQuestionRepo implements QuestionRepo {
  private client: SupabaseClient;
  private table = 'questions';

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  async list(filter?: QuestionFilter): Promise<Question[]> {
    let query = this.client.from(this.table).select('*').order('created_at', { ascending: false });
    if (filter?.category) query = query.eq('category', filter.category);
    const { data, error } = await query;
    if (error) throw error;
    return (data as QuestionRow[]).map(rowToQuestion);
  }

  async create(q: Omit<Question, 'id'>): Promise<Question> {
    const { data, error } = await this.client
      .from(this.table)
      .insert(questionToRow(q))
      .select('*')
      .single();
    if (error) throw error;
    return rowToQuestion(data as QuestionRow);
  }

  async update(id: string, patch: Partial<Omit<Question, 'id'>>): Promise<Question> {
    const { data, error } = await this.client
      .from(this.table)
      .update(questionToRow(patch))
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return rowToQuestion(data as QuestionRow);
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.client.from(this.table).delete().eq('id', id);
    if (error) throw error;
  }
}
