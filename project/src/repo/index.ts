import type { QuestionRepo } from './QuestionRepo';
import { LocalQuestionRepo } from './LocalQuestionRepo';
import { SupabaseQuestionRepo } from './SupabaseQuestionRepo';

export type { QuestionRepo, QuestionFilter } from './QuestionRepo';
export { LocalQuestionRepo } from './LocalQuestionRepo';
export { SupabaseQuestionRepo } from './SupabaseQuestionRepo';

let singleton: QuestionRepo | null = null;

/**
 * Returns the active repository. Defaults to the offline-first local repo;
 * switches to Supabase only when explicitly configured via env. Falls back to
 * local if Supabase credentials are missing.
 */
export function getQuestionRepo(): QuestionRepo {
  if (singleton) return singleton;

  const mode = import.meta.env.VITE_QUESTION_REPO;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (mode === 'supabase' && url && anonKey) {
    singleton = new SupabaseQuestionRepo(url, anonKey);
  } else {
    if (mode === 'supabase') {
      console.warn(
        '[repo] VITE_QUESTION_REPO=supabase but URL/anon key missing — falling back to LocalQuestionRepo.',
      );
    }
    singleton = new LocalQuestionRepo();
  }
  return singleton;
}
