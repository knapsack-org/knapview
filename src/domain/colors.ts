/**
 * Colour roles of the charts (X-2). The same values are declared as Tailwind theme tokens in
 * app/globals.css; charts use the literal values so exported SVG files are self-contained.
 *
 * Categorical hues are the GB Design System chart tokens (Okabe–Ito based, colour-blind safe).
 * Every hue is at least 3:1 on the surface; every chart still carries a legend,
 * direct labels or a data-table view, and scatter plots double the colour with a marker shape.
 */
export const SURFACE = '#ffffff';
export const INK = '#18181b';
export const INK_2 = '#52525b';
export const GRID = '#e4e4e7';
export const AXIS = '#949499';
export const NEUTRAL = '#949499';
export const EMPTY_CELL = '#f3f3f4';

export type Shape = 'circle' | 'square' | 'triangle' | 'diamond' | 'cross';
const SHAPES: Shape[] = ['circle', 'square', 'triangle', 'diamond', 'cross'];

// GB chart-1, chart-2, chart-4, chart-3, chart-5: the two blues (chart-2, chart-3) are kept apart so families 0–2 never pair them.
const CATEGORICAL = ['#18181b', '#245edf', '#b35900', '#0072b2', '#8a3fa0'];

/** Colour follows the entity, never its rank: known ids have a fixed slot. */
const ALGO_SLOT: Record<string, number> = { dp: 0, bnb: 1, ilp: 2, qubo: 3, qubo_chz: 4 };
const FAMILY_SLOT: Record<string, number> = { uncorrelated: 0, weakly_correlated: 1, strongly_correlated: 2 };

/** N-2: an algorithm id the viewer does not know gets a neutral colour. */
export function algoColor(id: string): string {
  const slot = ALGO_SLOT[id];
  return slot === undefined ? NEUTRAL : CATEGORICAL[slot];
}

export function algoShape(id: string): Shape {
  const slot = ALGO_SLOT[id];
  return slot === undefined ? 'cross' : SHAPES[slot];
}

export function familyColor(family: string): string {
  const slot = FAMILY_SLOT[family];
  return slot === undefined ? NEUTRAL : CATEGORICAL[slot];
}

export function familyShape(family: string): Shape {
  const slot = FAMILY_SLOT[family];
  return slot === undefined ? 'cross' : SHAPES[slot];
}

/** Status colours are reserved for states and always shown with a label. */
export const STATUS = { good: '#0b6e7f', warning: '#8a5200', critical: '#b42318' } as const;

/** One-hue sequential ramp (light → dark) for magnitudes. */
export const SEQUENTIAL: [string, string] = ['#cde2fb', '#0d366b'];

/** Neutral hues for sub-parts that are neither an algorithm nor a family (e.g. time phases). */
export const PARTS = ['#6250d6', '#008300', '#e34948'];

/** Short names shown in algorithm chips; an unknown id is shown upper-cased. */
const ALGO_SHORT: Record<string, string> = { dp: 'DP', bnb: 'BnB', ilp: 'ILP', qubo: 'QUBO', qubo_chz: 'QUBO CHZ' };
export const algoShort = (id: string): string => ALGO_SHORT[id] ?? id.replace(/_/g, ' ').toUpperCase();

/**
 * Algorithm chip: one light background for every algorithm (no border), the text in the algorithm's colour. Every
 * categorical hue is at least 4.5:1 on CHIP_BG; an unknown id gets INK_2 (NEUTRAL is too light for text).
 */
// shortcut: #f7f7f8 is the lightest grey that keeps ILP orange at 4.5:1 (4.52); a darker chip needs darker inks.
export const CHIP_BG = '#f7f7f8';
export const algoInk = (id: string): string => (ALGO_SLOT[id] === undefined ? INK_2 : algoColor(id));

/** Short names of the instance families in chips; an unknown family shows the initials of its words. */
const FAMILY_SHORT: Record<string, string> = { uncorrelated: 'UC', weakly_correlated: 'WC', strongly_correlated: 'SC' };
export const familyShort = (id: string): string =>
  FAMILY_SHORT[id] ??
  id
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join('');
/** Family chip text: the family colour (each at least 4.5:1 on CHIP_BG), INK_2 for an unknown family. */
export const familyInk = (id: string): string => (FAMILY_SLOT[id] === undefined ? INK_2 : familyColor(id));
