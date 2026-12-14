export type Slot = 'matlab' | 'python';

export const SLOTS: Slot[] = ['matlab', 'python'];

const PROJECT_SLOTS: Record<string, Slot> = {
  'knapsack-benchmark-matlab': 'matlab',
  'knapsack-benchmark-python': 'python',
};

/** N-1: the run slot comes from the `project` field. */
export function slotFromProject(project: unknown): Slot | null {
  return typeof project === 'string' ? (PROJECT_SLOTS[project] ?? null) : null;
}

export const KNOWN_PROJECTS = Object.keys(PROJECT_SLOTS);

/** Flatten nested objects to dotted paths: { tabu: { restarts: 20 } } → { 'tabu.restarts': 20 }. */
export function flatten(obj: Record<string, unknown>, prefix = ''): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flatten(v as Record<string, unknown>, key));
    } else {
      out[key] = v;
    }
  }
  return out;
}

/** Display any JSON value as a short string. */
export function show(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return v.map(show).join(', ');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/** Safe numeric read from a `details` record (unknown keys, N-4). */
export function detailNum(details: Record<string, unknown>, key: string): number | null {
  const v = details[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function detailBool(details: Record<string, unknown>, key: string): boolean | null {
  const v = details[key];
  return typeof v === 'boolean' ? v : v === 1 ? true : v === 0 ? false : null;
}

/** A number as typed or stored; null when it is not one yet (an empty or half-typed field). */
export const numberOrNull = (v: string | number): number | null => {
  const n = typeof v === 'number' ? v : v.trim() === '' ? NaN : Number(v);
  return Number.isFinite(n) ? n : null;
};
