import type { Locale } from '@/domain/format';
import type { Key } from '@/i18n/en';
import { ROUTES } from '@/lib/nav';

/** One documentation entry, in one language. `code` spans are written between backticks. */
export interface WidgetDocText {
  /** What the widget is for: the question it answers. */
  goal: string;
  /** Chart parameters: what is plotted and how (name → value). */
  parameters: { name: string; value: string }[];
  /** Why this chart type and these scales were chosen. */
  representation: string[];
}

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

type Page = Exclude<keyof typeof ROUTES, 'settings' | 'docs'>;

const W13: Record<Locale, WidgetDocText> = {
  en: {
    goal: 'Which algorithm is fastest on a typical instance of this run, and by how much? The algorithms are ordered from fastest to slowest by their median wall time over all instances.',
    parameters: [
      { name: 'Chart type', value: 'Horizontal bar chart, one bar per algorithm.' },
      {
        name: 'Order',
        value:
          '`summary.ranking_by_median_time` from the file, fastest at the top. An algorithm missing from that list is added at the bottom.',
      },
      {
        name: 'Bar length',
        value:
          '`summary.algorithms.<id>.median_wall_time_s`: the median, over the instances, of each instance’s wall time (itself the median of the timing repeats).',
      },
      {
        name: 'Value axis',
        value:
          'Median wall time. Log scale by default, linear with the “Linear scale” button. Durations shown in µs, ms or s. On the log scale the axis starts at half the smallest value.',
      },
      {
        name: 'Labels',
        value: 'Algorithm chip in front of each bar; the value is printed at the end of the bar.',
      },
      {
        name: 'Colour',
        value:
          'Each bar has its algorithm’s colour, the same in every chart of the application, so an algorithm is recognised from page to page. Order and length carry the message.',
      },
      {
        name: 'Data and exports',
        value: '“Show data”: rank, algorithm, median time (s). Exports: SVG, PNG, CSV.',
      },
    ],
    representation: [
      'One measure compared across a handful of categories is a bar chart: length along a common axis is the most precisely compared visual encoding, and bars sorted by length read as a ranking at once.',
      'Horizontal bars keep the algorithm names readable and turn the top-to-bottom order into the ranking.',
      'Log scale by default: median times span several orders of magnitude (≈ 0.4 ms for DP to ≈ 0.2 s for QUBO in the Python reference run; up to ≈ 0.7 s in Octave). On a linear axis the fast algorithms would shrink to nothing. Switch to linear to compare absolute differences.',
      'Median rather than mean: a few very slow instances do not move it. In the Octave reference run, branch and bound takes 13 s on instance 96 while its median is 6.6 ms.',
      'Wall times depend on the machine and the interpreter: compare the algorithms within one run, not the absolute values between runs.',
    ],
  },
  fr: {
    goal: 'Quel algorithme est le plus rapide sur une instance typique de ce run, et de combien ? Les algorithmes sont classés du plus rapide au plus lent selon leur temps médian sur l’ensemble des instances.',
    parameters: [
      { name: 'Type de graphique', value: 'Barres horizontales, une barre par algorithme.' },
      {
        name: 'Ordre',
        value:
          '`summary.ranking_by_median_time` du fichier, le plus rapide en haut. Un algorithme absent de cette liste est ajouté en bas.',
      },
      {
        name: 'Longueur des barres',
        value:
          '`summary.algorithms.<id>.median_wall_time_s` : la médiane, sur les instances, du temps de chaque instance (lui-même la médiane des répétitions de mesure).',
      },
      {
        name: 'Axe des valeurs',
        value:
          'Temps médian. Échelle logarithmique par défaut, linéaire avec le bouton « Échelle linéaire ». Durées affichées en µs, ms ou s. En échelle log, l’axe commence à la moitié de la plus petite valeur.',
      },
      {
        name: 'Étiquettes',
        value: 'Puce de l’algorithme devant chaque barre ; la valeur est écrite au bout de la barre.',
      },
      {
        name: 'Couleur',
        value:
          'Chaque barre a la couleur de son algorithme, la même dans tous les graphiques de l’application, pour reconnaître un algorithme d’une page à l’autre. L’ordre et la longueur portent le message.',
      },
      {
        name: 'Données et exports',
        value: '« Afficher les données » : rang, algorithme, temps médian (s). Exports : SVG, PNG, CSV.',
      },
    ],
    representation: [
      'Une seule mesure comparée entre quelques catégories : un diagramme en barres. La longueur le long d’un axe commun est l’encodage visuel que l’œil compare le plus précisément, et des barres triées se lisent immédiatement comme un classement.',
      'Les barres horizontales gardent les noms d’algorithmes lisibles et font de l’ordre de haut en bas le classement.',
      'Échelle log par défaut : les temps médians couvrent plusieurs ordres de grandeur (≈ 0,4 ms pour DP à ≈ 0,2 s pour QUBO dans le run Python de référence ; jusqu’à ≈ 0,7 s sous Octave). Sur un axe linéaire, les algorithmes rapides deviendraient invisibles. Passer en linéaire pour comparer des écarts absolus.',
      'Médiane plutôt que moyenne : quelques instances très lentes ne la déplacent pas. Dans le run Octave de référence, le branch and bound prend 13 s sur l’instance 96 alors que sa médiane est de 6,6 ms.',
      'Les temps dépendent de la machine et de l’interpréteur : comparer les algorithmes au sein d’un même run, pas les valeurs absolues entre runs.',
    ],
  },
};

const W15: Record<Locale, WidgetDocText> = {
  en: {
    goal: 'Which instance sizes does the run cover? The histogram shows how the number of items n is spread over the instances, so every other result can be read knowing the sizes behind it. The generator grows n linearly from `min_items` to `max_items`, so the expected profile is flat.',
    parameters: [
      { name: 'Chart type', value: 'Histogram (vertical bars), one bar per size interval.' },
      { name: 'Input', value: '`n` of every instance in `instances[]`.' },
      {
        name: 'Bins',
        value:
          'About 10 equal-width intervals with round bounds chosen by D3 (`bin().thresholds(10)`). For sizes 10 to 48: 8 bins of width 5 (10–15, 15–20, …, 45–50). A bin includes its lower bound and excludes its upper bound.',
      },
      { name: 'x axis', value: 'Items (n), linear.' },
      { name: 'y axis', value: 'Number of instances, linear from 0, integer ticks.' },
      { name: 'Marks', value: 'Empty bins are not drawn. Tooltip: interval and count.' },
      { name: 'Colour', value: 'A single colour: there is no category to encode.' },
      { name: 'Data and exports', value: '“Show data”: instance id and n. Exports: SVG, PNG, CSV.' },
    ],
    representation: [
      'One numeric variable over many observations (100 instances) is a histogram: it shows the shape of the distribution (flat, skewed, gaps) at a glance. One bar per instance would be 100 thin bars; a box plot would hide the flat shape.',
      'Linear axes: n spans a narrow range and counts start at zero, so bar heights compare directly.',
      'Reading: with the default parameters every bin holds 12 or 13 instances (10 in the last, which is cut at 48), which confirms the linear growth of n. A missing bar would show sizes the run does not cover.',
      'The split by family is in W-14 and the weight/capacity check in W-16, so this chart stays one-dimensional.',
    ],
  },
  fr: {
    goal: 'Quelles tailles d’instance le run couvre-t-il ? L’histogramme montre la répartition du nombre d’objets n sur les instances, pour lire tous les autres résultats en connaissant les tailles qui les sous-tendent. Le générateur fait croître n linéairement de `min_items` à `max_items` : le profil attendu est plat.',
    parameters: [
      {
        name: 'Type de graphique',
        value: 'Histogramme (barres verticales), une barre par intervalle de taille.',
      },
      { name: 'Entrée', value: '`n` de chaque instance de `instances[]`.' },
      {
        name: 'Classes',
        value:
          'Environ 10 intervalles de même largeur, aux bornes rondes choisies par D3 (`bin().thresholds(10)`). Pour des tailles de 10 à 48 : 8 classes de largeur 5 (10–15, 15–20, …, 45–50). Une classe inclut sa borne basse et exclut sa borne haute.',
      },
      { name: 'Axe x', value: 'Objets (n), linéaire.' },
      { name: 'Axe y', value: 'Nombre d’instances, linéaire depuis 0, graduations entières.' },
      {
        name: 'Marques',
        value: 'Les classes vides ne sont pas dessinées. Infobulle : intervalle et effectif.',
      },
      { name: 'Couleur', value: 'Une seule couleur : il n’y a pas de catégorie à coder.' },
      {
        name: 'Données et exports',
        value: '« Afficher les données » : identifiant et n de chaque instance. Exports : SVG, PNG, CSV.',
      },
    ],
    representation: [
      'Une variable numérique sur de nombreuses observations (100 instances) : un histogramme. Il montre d’un coup d’œil la forme de la distribution (plate, asymétrique, trous). Une barre par instance ferait 100 barres fines ; une boîte à moustaches cacherait la forme plate.',
      'Axes linéaires : n varie sur une plage étroite et les effectifs partent de zéro, donc les hauteurs se comparent directement.',
      'Lecture : avec les paramètres par défaut, chaque classe contient 12 ou 13 instances (10 dans la dernière, coupée à 48), ce qui confirme la croissance linéaire de n. Une barre manquante signalerait des tailles non couvertes.',
      'La répartition par famille est dans W-14 et le contrôle poids/capacité dans W-16 : ce graphique reste à une dimension.',
    ],
  },
};

const entry = (id: string, page: Page, title: Key, text?: Record<Locale, WidgetDocText>): WidgetDoc => ({
  id,
  page: ROUTES[page],
  pageName: `nav.${page}`,
  title,
  text,
});
/** Widgets whose card title is `w<NN>.title`. */
const titled = (page: Page, ...nums: number[]): WidgetDoc[] =>
  nums.map((n) =>
    entry(`W-${String(n).padStart(2, '0')}`, page, `w${String(n).padStart(2, '0')}.title` as Key),
  );

/**
 * Every widget, in page order; each card's info button opens its entry. Entries without `text` are scaffolds
 * to be written (add the text in both languages; the page and the tests pick it up).
 */
export const WIDGET_DOCS: WidgetDoc[] = [
  entry('W-01', 'load', 'w01.title'),
  entry('W-02', 'load', 'w02.name'),
  ...titled('benchmark', 10, 11, 12),
  entry('W-13', 'benchmark', 'w13.title', W13),
  entry('W-14', 'benchmark', 'w14.title'),
  entry('W-15', 'benchmark', 'w15.title', W15),
  entry('W-16', 'benchmark', 'w16.title'),
  ...titled('algorithms', 20, 21, 22, 23, 24, 25, 26),
  entry('W-30', 'algorithm', 'w30.name'),
  ...titled('algorithm', 31, 32, 33, 34, 35),
  ...titled('instances', 40, 41, 42),
  entry('W-50', 'instance', 'w50.name'),
  ...titled('instance', 51, 52, 53, 54, 55, 56),
  entry('W-60', 'qubo', 'w60.name'),
  ...titled('qubo', 61, 62, 63, 64, 65, 66),
  entry('W-67', 'qubo', 'w67.name'),
  ...titled('qubo', 68),
  ...titled('compare', 70, 71),
  entry('W-72', 'compare', 'w72.name'),
  entry('W-73', 'compare', 'w73.name'),
  ...titled('compare', 74, 75),
];

export const widgetDoc = (id: string): WidgetDoc | undefined => WIDGET_DOCS.find((d) => d.id === id);

/** Link from a widget card to its documentation entry. */
export const docHref = (id: string): string => `${ROUTES.docs}#${id}`;

/** Link from a documentation entry back to the widget (its title on its page). */
export const widgetHref = (doc: WidgetDoc): string => `${doc.page}#${doc.id}-title`;
