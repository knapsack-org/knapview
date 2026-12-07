/**
 * Colour roles of the charts (X-2). Charts use literal values so exported SVG files are
 * self-contained; the app's interface theme lives in src/globals.css (the two stay in sync for
 * the neutral tokens only).
 *
 * The 20-colour chart palette assigns one colour to each semantic role — never to rank — so a
 * colour means the same entity everywhere (algorithm chips and charts alike):
 *
 *   0–12  algorithms         dp, bnb, ilp, qubo_octave, qubo_matlab, fptas, ga, greedy, ising, sa, qubo_a10, qaoa, qaoa_a10
 *  10–12  instance families  uncorrelated, weakly correlated, strongly correlated (own list, see FAMILIES)
 *  13–15  W-84 time breakdown (build, solve, decode)
 *  16–18  W-87 feasibility    (feasible without repair, repaired, infeasible)
 *  19     instance representation
 *
 * The optimum solution is a darker shade of the instance colour (OPTIMUM), so a selection reads
 * as "the instance in grey, the answer in dark grey" and never borrows an algorithm's colour.
 *
 * Categorical hues are colour-blind aware (Okabe–Ito based). Every algorithm and family hue is at
 * least 4.5:1 on CHIP_BG because it doubles as chip text; every chart hue is at least 3:1 on the
 * surface. Charts still carry a legend, direct labels or a data-table view, and scatter plots
 * double the colour with a marker shape.
 */
import { currentId } from './formerIds';

export const SURFACE = '#ffffff';
export const INK = '#18181b';
export const INK_2 = '#52525b';
export const GRID = '#e4e4e7';
export const AXIS = '#949499';
export const NEUTRAL = '#949499';
export const EMPTY_CELL = '#f3f3f4';

export type Shape =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'cross'
  | 'star'
  | 'wye'
  | 'plus'
  | 'pentagon'
  | 'hexagon'
  | 'triangleDown';
const SHAPES: Shape[] = [
  'circle',
  'square',
  'triangle',
  'diamond',
  'cross',
  'star',
  'wye',
  'plus',
  'pentagon',
  'hexagon',
  'triangleDown',
];

/** Slots 0–12 of the palette: one fixed colour per algorithm id (former ids: see FORMER_IDS). */
const ALGORITHMS = [
  '#18181b', // dp        — ink
  '#245edf', // bnb       — blue
  '#b35900', // ilp       — burnt orange
  '#0072b2', // qubo_octave — deep cyan
  '#8a3fa0', // qubo_matlab — purple
  '#a02d84', // fptas     — magenta
  '#006c6a', // ga        — teal
  '#6b6a00', // greedy    — olive
  '#334e86', // ising     — navy
  '#b63a5e', // sa        — rose
  '#6d28d9', // qubo_a10  — violet
  '#a16207', // qaoa      — amber
  '#9d174d', // qaoa_a10  — wine
];

/** Slots 10–12 of the palette: one fixed colour per instance family. */
const FAMILIES = [
  '#0d7a3f', // uncorrelated        — green
  '#c22b4a', // weakly_correlated   — crimson
  '#7a4a0f', // strongly_correlated — brown
];

/** Slots 13–15: W-84 execution-time breakdown (build / solve / decode). */
export const TIME_BREAKDOWN = ['#5b67d6', '#2a9d8f', '#d1587c'] as const;

/** Slots 16–18: W-87 feasibility (feasible without repair / repaired / infeasible). */
export const FEASIBILITY = ['#1b9e77', '#d97706', '#c0392b'] as const;

/** Slot 19: instance representation. */
export const INSTANCE = '#64748b';
/** The optimum solution: a darker shade of the instance colour. */
export const OPTIMUM = '#334155';

/** Colour follows the entity, never its rank: known ids have a fixed slot. */
const ALGO_SLOT: Record<string, number> = {
  dp: 0,
  bnb: 1,
  ilp: 2,
  qubo_octave: 3,
  qubo_matlab: 4,
  qubo_chz: 4, // removed (ADR 0015), kept for stored run files
  fptas: 5,
  ga: 6,
  greedy: 7,
  ising: 8,
  sa: 9,
  qubo_a10: 10,
  qaoa: 11,
  qaoa_a10: 12,
};
const FAMILY_SLOT: Record<string, number> = { uncorrelated: 0, weakly_correlated: 1, strongly_correlated: 2 };

/** N-2: an algorithm id the viewer does not know gets a neutral colour. */
export function algoColor(id: string): string {
  const slot = ALGO_SLOT[currentId(id)];
  return slot === undefined ? NEUTRAL : ALGORITHMS[slot];
}

export function algoShape(id: string): Shape {
  const slot = ALGO_SLOT[currentId(id)];
  return slot === undefined ? 'cross' : SHAPES[slot % SHAPES.length];
}

export function familyColor(family: string): string {
  const slot = FAMILY_SLOT[family];
  return slot === undefined ? NEUTRAL : FAMILIES[slot];
}

export function familyShape(family: string): Shape {
  const slot = FAMILY_SLOT[family];
  return slot === undefined ? 'cross' : SHAPES[slot];
}

/** Status colours are reserved for states and always shown with a label. */
export const STATUS = { good: '#0b6e7f', warning: '#8a5200', critical: '#b42318' } as const;

/** One-hue sequential ramp (light → dark) for magnitudes. */
export const SEQUENTIAL: [string, string] = ['#cde2fb', '#0d366b'];

/** Short names shown in algorithm chips: the `short_label` a loaded run gives, else these, else the id upper-cased. */
const ALGO_SHORT: Record<string, string> = {
  dp: 'DP',
  bnb: 'BnB',
  ilp: 'ILP',
  qubo_octave: 'QUBO Octave',
  qubo_matlab: 'QUBO MATLAB',
  qubo_a10: 'QUBO A10',
  qaoa: 'QAOA',
  qaoa_a10: 'QAOA A10',
  qubo_chz: 'QUBO CHZ',
  fptas: 'FPTAS',
  ga: 'GA',
  greedy: 'Greedy',
  ising: 'Ising',
  sa: 'SA',
};
// shortcut: one map for every loaded run (an id has one short name); keyed per run if two runs ever disagree.
const RUN_SHORT = new Map<string, string>();
export function registerShortLabels(entries: { id: string; short_label: string | null }[]): void {
  for (const e of entries) if (e.short_label) RUN_SHORT.set(e.id, e.short_label);
}
export const algoShort = (id: string): string =>
  RUN_SHORT.get(id) ?? ALGO_SHORT[currentId(id)] ?? id.replace(/_/g, ' ').toUpperCase();

/**
 * Algorithm chip: one light background for every algorithm (no border), the text in the algorithm's colour. Every
 * categorical hue is at least 4.5:1 on CHIP_BG; an unknown id gets INK_2 (NEUTRAL is too light for text).
 */
// shortcut: #f7f7f8 is the lightest grey that keeps ILP orange at 4.5:1 (4.52); a darker chip needs darker inks.
export const CHIP_BG = '#f7f7f8';
export const algoInk = (id: string): string =>
  ALGO_SLOT[currentId(id)] === undefined ? INK_2 : algoColor(id);

/** Short names of the instance families in chips; an unknown family shows the initials of its words. */
const FAMILY_SHORT: Record<string, string> = {
  uncorrelated: 'UC',
  weakly_correlated: 'WC',
  strongly_correlated: 'SC',
};
export const familyShort = (id: string): string =>
  FAMILY_SHORT[id] ??
  id
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join('');
/** Family chip text: the family colour (each at least 4.5:1 on CHIP_BG), INK_2 for an unknown family. */
export const familyInk = (id: string): string => (FAMILY_SLOT[id] === undefined ? INK_2 : familyColor(id));
