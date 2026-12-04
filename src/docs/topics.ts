import type { Locale } from '@/domain/format';
import type { Key } from '@/i18n/en';

/**
 * Documentation entries other than widgets (concept C, 2026-12-04): algorithms, simulation and account. Texts sit in
 * `./text/topics-<category>.ts`, EN and FR. Inline marks in any text: `code`, [[algo id]] (chip), {{family id}} (chip),
 * [label](#entry id) (link to another entry).
 */
export type TopicCategory = 'algorithms' | 'simulation' | 'account';
export type DocCategory = 'start' | 'widgets' | TopicCategory;
export const DOC_CATEGORIES: DocCategory[] = ['start', 'widgets', 'algorithms', 'simulation', 'account'];

export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'steps'; items: string[] }
  /** Lines of mathematics, shown in a monospace block. */
  | { kind: 'formula'; lines: string[] }
  | { kind: 'table'; head: string[]; rows: string[][]; mono?: number[] }
  /** Short label / value pairs: type, cost, what the method needs. */
  | { kind: 'facts'; items: [string, string][] }
  /** The account comparison table, drawn from `ACCOUNT_RULES` with the reader's own type marked. */
  | { kind: 'accountTable' };

export interface TopicText {
  title: string;
  lead: string;
  sections: { heading?: string; blocks: Block[] }[];
}

export interface Topic {
  id: string;
  category: TopicCategory;
  group: Key;
  /** Algorithm id: its chip stands next to the title. */
  algo?: string;
  text: Record<Locale, TopicText>;
}

// Small builders keep the text files readable.
export const p = (text: string): Block => ({ kind: 'p', text });
export const list = (...items: string[]): Block => ({ kind: 'list', items });
export const steps = (...items: string[]): Block => ({ kind: 'steps', items });
export const formula = (...lines: string[]): Block => ({ kind: 'formula', lines });
export const facts = (...items: [string, string][]): Block => ({ kind: 'facts', items });
export const table = (head: string[], rows: string[][], mono: number[] = []): Block => ({
  kind: 'table',
  head,
  rows,
  mono,
});

/** Plain text of a topic for the search: marks removed, every block included. */
export function topicSearchText(text: TopicText): string {
  const parts = [text.title, text.lead];
  for (const s of text.sections) {
    if (s.heading) parts.push(s.heading);
    for (const b of s.blocks) {
      if (b.kind === 'p') parts.push(b.text);
      else if (b.kind === 'list' || b.kind === 'steps') parts.push(...b.items);
      else if (b.kind === 'formula') parts.push(...b.lines);
      else if (b.kind === 'table') parts.push(...b.head, ...b.rows.flat());
      else if (b.kind === 'facts') parts.push(...b.items.flat());
    }
  }
  return parts.join(' ');
}

/** Lower case, accents and inline marks removed: "Écart" matches "ecart", "[[ga]]" matches "ga". */
export const searchable = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[`[\]{}]/g, '')
    .toLowerCase();
