import type { RunForm } from '@/views/RunView';

/**
 * The run form while its user visits another page, such as Settings (ADR 0034). In memory only: a reload or a sign-out
 * clears it, and it is given back only to the user it belongs to.
 */
let draft: { userId: string; form: RunForm } | null = null;

export const runDraft = (userId: string | null): RunForm | null =>
  draft && draft.userId === userId ? draft.form : null;

export function saveRunDraft(userId: string | null, form: RunForm): void {
  draft = userId ? { userId, form } : null;
}

export function clearRunDraft(): void {
  draft = null;
}
