import type { Locale } from '@/domain/format';
import type { Key } from '@/i18n/en';
import { ROUTES } from '@/lib/nav';
import { ALGORITHM } from './text/algorithm';
import { ALGORITHMS } from './text/algorithms';
import { BENCHMARK } from './text/benchmark';
import { COMPARE } from './text/compare';
import { INSTANCE } from './text/instance';
import { INSTANCES } from './text/instances';
import { QUBO } from './text/qubo';
import { SIMULATION } from './text/simulation';

/** One documentation entry, in one language. `code` spans are written between backticks. */
export interface WidgetDocText {
  /** What the widget is for: the question it answers. */
  goal: string;
  /** Chart parameters: what is plotted and how (name → value). */
  parameters: { name: string; value: string }[];
  /** Why this chart type and these scales were chosen. */
  representation: string[];
}

/** Entry texts of one page, keyed by widget id (one file per page in `./text/`). */
export type DocTexts = Record<string, Record<Locale, WidgetDocText>>;

export interface WidgetDoc {
  /** Widget id of the specification, as shown on its card. */
  id: string;
  /** Route of the page that shows the widget. */
  page: string;
  pageName: Key;
  /** Name of the widget without run-specific values. */
  title: Key;
  /** The entry's text; absent while the entry is only scaffolded (the page shows "not written yet"). */
  text?: Record<Locale, WidgetDocText>;
}

/** Doc page ids (the text files are named after them) with their route. */
const PAGE_ROUTE = {
  simulation: ROUTES.simulation,
  benchmark: ROUTES.dataset,
  algorithms: ROUTES.algorithms,
  algorithm: ROUTES.algorithm,
  instances: ROUTES.instances,
  instance: ROUTES.instance,
  correlation: ROUTES.correlation,
  qubo: ROUTES.compareAlgorithms,
  compare: ROUTES.compareEnvironments,
} as const;
type Page = keyof typeof PAGE_ROUTE;

const TEXTS: DocTexts = {
  ...SIMULATION,
  ...BENCHMARK,
  ...ALGORITHMS,
  ...ALGORITHM,
  ...INSTANCES,
  ...INSTANCE,
  ...QUBO,
  ...COMPARE,
};

const entry = (id: string, page: Page, title: Key): WidgetDoc => ({
  id,
  page: PAGE_ROUTE[page],
  pageName: `page.${page}.title`,
  title,
  text: TEXTS[id],
});
/** Widgets whose card title is `w<NN>.title`. */
const titled = (page: Page, ...nums: number[]): WidgetDoc[] =>
  nums.map((n) =>
    entry(`W-${String(n).padStart(2, '0')}`, page, `w${String(n).padStart(2, '0')}.title` as Key),
  );

/**
 * Every widget, in page order; each card's info button opens its entry. The text of an entry comes from
 * `./text/<page>.ts` (both languages); an id without text there is shown as "not written yet".
 */
export const WIDGET_DOCS: WidgetDoc[] = [
  ...titled('simulation', 11, 12, 13),
  entry('W-15', 'simulation', 'w15.title'),
  entry('W-10', 'benchmark', 'w10.title'),
  entry('W-14', 'benchmark', 'w14.name'),
  ...titled('benchmark', 21, 22),
  ...titled('algorithms', 20, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41),
  entry('W-50', 'algorithm', 'w50.name'),
  ...titled('algorithm', 51, 52, 53, 54, 55),
  ...titled('instances', 62, 63, 64),
  entry('W-70', 'instance', 'w70.name'),
  ...titled('instance', 71, 72, 73, 74, 75, 76),
  ...titled('correlation', 60, 61),
  entry('W-80', 'qubo', 'w80.name'),
  ...titled('qubo', 81, 82, 83, 84, 85, 86, 87),
  entry('W-88', 'qubo', 'w88.name'),
  ...titled('qubo', 89),
  ...titled('compare', 90, 91),
  entry('W-92', 'compare', 'w92.name'),
  entry('W-93', 'compare', 'w93.name'),
  ...titled('compare', 94, 95),
];

export const widgetDoc = (id: string): WidgetDoc | undefined => WIDGET_DOCS.find((d) => d.id === id);

/** Link from a widget card to its documentation entry. */
export const docHref = (id: string): string => `${ROUTES.docs}#${id}`;

/** Link from a documentation entry back to the widget (its title on its page). */
export const widgetHref = (doc: WidgetDoc): string => `${doc.page}#${doc.id}-title`;
