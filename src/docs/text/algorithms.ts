import type { DocTexts } from '../widgets';

export const ALGORITHMS: DocTexts = {
  'W-20': {
    en: {
      goal: 'All summary figures of every algorithm in one place, to look up an exact value or sort the algorithms by any measure.',
      parameters: [
        {
          name: 'Rows',
          value: 'One per algorithm, from `summary.algorithms`. The chip links to the Algorithm detail page.',
        },
        {
          name: 'Columns',
          value:
            'Method (`algorithm` label), exact, optimal, proven optimal, feasible, mean and max gap, median, max and total wall time, median working memory, mean operations with their unit.',
        },
        { name: 'Sorting', value: 'Click a column header; click again to reverse.' },
        {
          name: 'Missing values',
          value: '“n/a” when the file has `null`, for example mean operations of ILP with GLPK.',
        },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table.' },
      ],
      representation: [
        'A table, because the point is exact values and many measures: the charts of this page show the shapes, this table gives the numbers behind them.',
        '“Optimal” and “proven optimal” differ for heuristics: the QUBO variants find the optimum on 44 instances but prove it on none, while DP, BnB and ILP prove all 100.',
        'Operation counts are shown with their unit (table cells, nodes, move evaluations) because they measure different things and do not compare across algorithms.',
      ],
    },
    fr: {
      goal: 'Tous les chiffres du résumé de chaque algorithme au même endroit, pour lire une valeur exacte ou trier les algorithmes selon n’importe quelle mesure.',
      parameters: [
        {
          name: 'Lignes',
          value:
            'Une par algorithme, depuis `summary.algorithms`. La puce mène à la page Détail d’un algorithme.',
        },
        {
          name: 'Colonnes',
          value:
            'Méthode (libellé `algorithm`), exact, optimal, optimalité prouvée, réalisable, écart moyen et max, temps médian, max et total, mémoire de travail médiane, opérations moyennes avec leur unité.',
        },
        { name: 'Tri', value: 'Cliquer sur un en-tête de colonne ; cliquer à nouveau pour inverser.' },
        {
          name: 'Valeurs manquantes',
          value:
            '« n/d » quand le fichier contient `null`, par exemple les opérations moyennes de l’ILP avec GLPK.',
        },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX.' },
      ],
      representation: [
        'Un tableau, car il s’agit de valeurs exactes et de nombreuses mesures : les graphiques de la page montrent les formes, ce tableau donne les nombres qui les sous-tendent.',
        '« Optimal » et « optimalité prouvée » diffèrent pour les heuristiques : les variantes QUBO trouvent l’optimum sur 44 instances mais ne le prouvent sur aucune, alors que DP, BnB et ILP le prouvent sur les 100.',
        'Les nombres d’opérations sont donnés avec leur unité (cellules de table, nœuds, évaluations de mouvement) car ils mesurent des choses différentes et ne se comparent pas d’un algorithme à l’autre.',
      ],
    },
  },
  'W-21': {
    en: {
      goal: 'How often does each algorithm return the optimum, a valid but worse solution, or an invalid one?',
      parameters: [
        { name: 'Chart type', value: 'Stacked vertical bars, one bar per algorithm.' },
        {
          name: 'Segments',
          value:
            'Optimal (`is_optimal`), feasible but not optimal (`feasible` and not `is_optimal`), infeasible (not `feasible`). The three always add up to the number of instances.',
        },
        { name: 'y axis', value: 'Number of instances, linear from 0.' },
        { name: 'Colour', value: 'Status colours: green optimal, amber feasible, red infeasible.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: algorithm and the three counts. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Parts of a fixed whole per category is a stacked bar: the total is the same for every bar, so the size of each segment compares directly.',
        'Status colours instead of algorithm colours: here the colour says what happened, and the algorithm is named by the axis.',
        'Reading: in both reference runs DP, BnB and ILP are 100 optimal; QUBO and QUBO CHZ are 44 optimal and 56 feasible but not optimal; no algorithm returns an infeasible solution.',
      ],
    },
    fr: {
      goal: 'Combien de fois chaque algorithme rend-il l’optimum, une solution valide mais moins bonne, ou une solution invalide ?',
      parameters: [
        { name: 'Type de graphique', value: 'Barres verticales empilées, une barre par algorithme.' },
        {
          name: 'Segments',
          value:
            'Optimal (`is_optimal`), réalisable non optimal (`feasible` et pas `is_optimal`), non réalisable (pas `feasible`). Les trois font toujours le nombre d’instances.',
        },
        { name: 'Axe y', value: 'Nombre d’instances, linéaire depuis 0.' },
        {
          name: 'Couleur',
          value: 'Couleurs de statut : vert optimal, ambre réalisable, rouge non réalisable.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : algorithme et les trois effectifs. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Les parts d’un total fixe par catégorie : une barre empilée. Le total est le même pour chaque barre, la taille des segments se compare directement.',
        'Couleurs de statut plutôt que d’algorithme : ici la couleur dit ce qui s’est passé, et l’algorithme est nommé par l’axe.',
        'Lecture : dans les deux runs de référence, DP, BnB et ILP sont optimaux 100 fois ; QUBO et QUBO CHZ sont optimaux 44 fois et réalisables non optimaux 56 fois ; aucun algorithme ne rend de solution non réalisable.',
      ],
    },
  },
  'W-22': {
    en: {
      goal: 'How far from the optimum are the solutions, instance by instance? The mean gap of W-12 hides whether an algorithm is a little off everywhere or far off on a few instances.',
      parameters: [
        {
          name: 'Chart type',
          value: 'Box plot with every value drawn as a dot (strip), one group per algorithm.',
        },
        { name: 'Input', value: '`gap_percent` of every instance for the algorithm.' },
        {
          name: 'Box',
          value:
            'First quartile to third quartile, with the median as a dark line. Whiskers go to the most extreme values within 1.5 × the interquartile range; dots beyond them are outliers.',
        },
        { name: 'y axis', value: 'Gap to the optimum (%), linear from 0.' },
        {
          name: 'Marks',
          value:
            'Dots spread sideways by a fixed jitter so they do not hide each other. Tooltip on the group: count, min, quartiles, median, max.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance and the gap of each algorithm. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'A distribution per category is a box plot; adding the dots shows how many values sit at each level, which a box alone hides (44 of the QUBO gaps are exactly 0).',
        'Linear axis: gaps start at 0 and stay below 5 %, and a log scale cannot show 0.',
        'Reading (both reference runs): exact methods are a flat line at 0. For both QUBO variants the median gap is 0.62 %, the third quartile 1.95 % and the maximum 4.80 %.',
      ],
    },
    fr: {
      goal: 'À quelle distance de l’optimum sont les solutions, instance par instance ? L’écart moyen de W-12 ne dit pas si un algorithme se trompe un peu partout ou beaucoup sur quelques instances.',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Boîte à moustaches avec chaque valeur dessinée en point, un groupe par algorithme.',
        },
        { name: 'Entrée', value: '`gap_percent` de chaque instance pour l’algorithme.' },
        {
          name: 'Boîte',
          value:
            'Du premier au troisième quartile, la médiane en trait foncé. Les moustaches vont jusqu’aux valeurs les plus extrêmes à moins de 1,5 × l’écart interquartile ; les points au-delà sont atypiques.',
        },
        { name: 'Axe y', value: 'Écart à l’optimum (%), linéaire depuis 0.' },
        {
          name: 'Marques',
          value:
            'Points décalés latéralement par un bruit fixe pour ne pas se masquer. Infobulle sur le groupe : effectif, min, quartiles, médiane, max.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance et écart de chaque algorithme. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Une distribution par catégorie : une boîte à moustaches ; ajouter les points montre combien de valeurs sont à chaque niveau, ce qu’une boîte seule cache (44 écarts QUBO valent exactement 0).',
        'Axe linéaire : les écarts partent de 0 et restent sous 5 %, et une échelle log ne peut pas montrer 0.',
        'Lecture (deux runs de référence) : les méthodes exactes forment une ligne plate à 0. Pour les deux variantes QUBO, l’écart médian est de 0,62 %, le troisième quartile de 1,95 % et le maximum de 4,80 %.',
      ],
    },
  },
  'W-23': {
    en: {
      goal: 'How much does each algorithm’s time vary from one instance to another? A median alone does not show that one method is steady while another occasionally takes seconds.',
      parameters: [
        {
          name: 'Chart type',
          value: 'Box plot with strip, one group per algorithm (same construction as W-22).',
        },
        { name: 'Input', value: '`cost.wall_time_s` of every instance for the algorithm.' },
        {
          name: 'y axis',
          value: 'Wall time. Log scale by default, linear from the Scale menu. Durations in µs, ms or s.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance and the time of each algorithm (s). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Same chart as the gap distribution so the two pages of the question, quality and time, read the same way.',
        'Log scale: in the Octave reference run branch and bound goes from 0.75 ms to 13.2 s (instance 96) on the same 100 instances; on a linear axis every other box would be flattened at the bottom.',
        'The dots show the long tail directly: branch and bound has a few very slow strongly correlated instances, while DP stays within a factor of about 10 everywhere.',
      ],
    },
    fr: {
      goal: 'Combien le temps de chaque algorithme varie-t-il d’une instance à l’autre ? Une médiane seule ne montre pas qu’une méthode est régulière quand une autre prend parfois des secondes.',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Boîte à moustaches avec points, un groupe par algorithme (même construction que W-22).',
        },
        { name: 'Entrée', value: '`cost.wall_time_s` de chaque instance pour l’algorithme.' },
        {
          name: 'Axe y',
          value:
            'Temps d’exécution. Échelle log par défaut, linéaire depuis le menu Échelle. Durées en µs, ms ou s.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance et temps de chaque algorithme (s). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Même graphique que la distribution des écarts : les deux faces de la question, qualité et temps, se lisent de la même façon.',
        'Échelle log : dans le run Octave de référence, le branch and bound va de 0,75 ms à 13,2 s (instance 96) sur les mêmes 100 instances ; sur un axe linéaire, toutes les autres boîtes seraient écrasées en bas.',
        'Les points montrent directement la longue traîne : le branch and bound a quelques instances fortement corrélées très lentes, alors que DP reste partout dans un facteur 10 environ.',
      ],
    },
  },
  'W-24': {
    en: {
      goal: 'Does an algorithm do better or worse on some families of instances? Overall figures mix three families that behave very differently.',
      parameters: [
        {
          name: 'Chart type',
          value: 'Two grouped bar charts side by side: mean gap (left) and mean wall time (right).',
        },
        {
          name: 'Groups',
          value: 'One group per family (UC, WC, SC), one bar per algorithm inside each group.',
        },
        {
          name: 'Bar height',
          value:
            'Mean over the instances of the family of `gap_percent` (left) and of `cost.wall_time_s` (right), recomputed from `instances[]`.',
        },
        {
          name: 'Axes',
          value:
            'Gap linear from 0; time log by default, linear from the Scale menu (applies to the time chart only).',
        },
        { name: 'Colour', value: 'Algorithm colours, with a legend.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: family, algorithm, mean gap, mean time (s). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots); one image or LaTeX chart file per chart.',
        },
      ],
      representation: [
        'Two measures with different units get one chart each rather than a dual axis, which would invite comparing bar heights that mean nothing together.',
        'Grouping by family puts the bars to compare (the algorithms on one family) next to each other.',
        'Reading: the QUBO mean gap grows from 0.10 % (UC) to 1.09 % (WC) and 1.91 % (SC). In time, branch and bound is the family-sensitive method: in the Octave run its mean is 5.4 ms on UC and 0.68 s on SC, pulled up by instance 96.',
        'Means, not medians, so that a single very slow instance shows up here; the medians are in W-23.',
      ],
    },
    fr: {
      goal: 'Un algorithme fait-il mieux ou moins bien sur certaines familles d’instances ? Les chiffres globaux mélangent trois familles au comportement très différent.',
      parameters: [
        {
          name: 'Type de graphique',
          value:
            'Deux diagrammes en barres groupées côte à côte : écart moyen (à gauche) et temps moyen (à droite).',
        },
        {
          name: 'Groupes',
          value: 'Un groupe par famille (UC, WC, SC), une barre par algorithme dans chaque groupe.',
        },
        {
          name: 'Hauteur des barres',
          value:
            'Moyenne sur les instances de la famille de `gap_percent` (gauche) et de `cost.wall_time_s` (droite), recalculée depuis `instances[]`.',
        },
        {
          name: 'Axes',
          value:
            'Écart linéaire depuis 0 ; temps en log par défaut, linéaire depuis le menu Échelle (pour le graphique des temps seulement).',
        },
        { name: 'Couleur', value: 'Couleurs des algorithmes, avec une légende.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : famille, algorithme, écart moyen, temps moyen (s). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots) ; un fichier image ou graphique LaTeX par graphique.',
        },
      ],
      representation: [
        'Deux mesures d’unités différentes ont chacune leur graphique plutôt qu’un double axe, qui pousserait à comparer des hauteurs de barres sans rapport.',
        'Le groupement par famille place côte à côte les barres à comparer (les algorithmes sur une famille).',
        'Lecture : l’écart moyen QUBO passe de 0,10 % (UC) à 1,09 % (WC) et 1,91 % (SC). En temps, le branch and bound est la méthode sensible à la famille : dans le run Octave, sa moyenne est de 5,4 ms sur UC et 0,68 s sur SC, tirée par l’instance 96.',
        'Des moyennes, pas des médianes, pour qu’une seule instance très lente apparaisse ici ; les médianes sont dans W-23.',
      ],
    },
  },
  'W-25': {
    en: {
      goal: 'How does each algorithm’s time grow with the number of items? This is the scaling behaviour that decides which method stays usable on larger instances.',
      parameters: [
        { name: 'Chart type', value: 'Line chart, one line per algorithm.' },
        {
          name: 'Size groups',
          value:
            'One group per distinct n when there are at most 8; otherwise 8 equal-width classes. For sizes 10 to 48: 10–14, 15–19, …, 40–44, 45–48. Each point sits at the middle of its class.',
        },
        {
          name: 'y axis',
          value:
            'Median wall time of the instances in the class. Log scale by default, linear from the Scale menu.',
        },
        {
          name: 'Marks',
          value: 'Algorithm colour and marker shape. Tooltip: class, median time, number of instances.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: class and the median time of each algorithm (s). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'A trend against an ordered variable is a line chart; lines join the classes in order and their slope reads as growth.',
        'Classes rather than one point per instance: 100 instances with three families each would make a noisy cloud (that view is W-32 for one algorithm). The median of each class removes the outliers.',
        'Log scale: equal slopes mean equal growth rates. In the Python reference run DP goes from 0.12 ms (10–14) to 0.85 ms (45–48), QUBO from 84 ms to 385 ms: both grow about fivefold to sevenfold, but QUBO stays several hundred times slower.',
      ],
    },
    fr: {
      goal: 'Comment le temps de chaque algorithme croît-il avec le nombre d’objets ? C’est le comportement à l’échelle qui décide quelle méthode reste utilisable sur de plus grandes instances.',
      parameters: [
        { name: 'Type de graphique', value: 'Courbes, une par algorithme.' },
        {
          name: 'Groupes de taille',
          value:
            'Un groupe par valeur de n quand il y en a au plus 8 ; sinon 8 classes de même largeur. Pour des tailles de 10 à 48 : 10–14, 15–19, …, 40–44, 45–48. Chaque point est au milieu de sa classe.',
        },
        {
          name: 'Axe y',
          value:
            'Temps médian des instances de la classe. Échelle log par défaut, linéaire depuis le menu Échelle.',
        },
        {
          name: 'Marques',
          value:
            'Couleur et forme de marqueur de l’algorithme. Infobulle : classe, temps médian, nombre d’instances.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : classe et temps médian de chaque algorithme (s). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Une tendance selon une variable ordonnée : des courbes. Les segments relient les classes dans l’ordre et leur pente se lit comme une croissance.',
        'Des classes plutôt qu’un point par instance : 100 instances de trois familles feraient un nuage bruité (cette vue est W-32 pour un algorithme). La médiane de chaque classe écarte les valeurs atypiques.',
        'Échelle log : des pentes égales signifient des taux de croissance égaux. Dans le run Python de référence, DP passe de 0,12 ms (10–14) à 0,85 ms (45–48), QUBO de 84 ms à 385 ms : les deux croissent d’un facteur 5 à 7 environ, mais QUBO reste plusieurs centaines de fois plus lent.',
      ],
    },
  },
  'W-26': {
    en: {
      goal: 'How much memory does each algorithm use, and how much work does it count? These are secondary measures, shown below the quality and time widgets.',
      parameters: [
        { name: 'Layout', value: 'Chart and table side by side, stacked on narrow screens.' },
        {
          name: 'Chart',
          value:
            'Horizontal bars of `median_working_memory_bytes` per algorithm, log scale by default, linear from the Scale menu.',
        },
        {
          name: 'Table',
          value:
            'Mean and max operations with `operations_unit`, per algorithm; sortable, algorithm chips link to the algorithm page.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: algorithm, median memory, mean and max operations, unit. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Memory has one unit for every algorithm, so it gets a bar chart; operations do not (DP counts table cells, BnB and ILP nodes, QUBO move evaluations), so they get a table and no common axis.',
        'Log scale for memory: in the Python reference run the medians go from 928 B (ILP) to 175 kB (DP, whose table grows with n × capacity).',
        'Last on the page because the study questions are quality and time; these figures explain the cost, they do not rank the methods.',
      ],
    },
    fr: {
      goal: 'Combien de mémoire chaque algorithme utilise-t-il, et combien de travail compte-t-il ? Ce sont des mesures secondaires, affichées sous les widgets de qualité et de temps.',
      parameters: [
        {
          name: 'Disposition',
          value: 'Graphique et tableau côte à côte, empilés sur écran étroit.',
        },
        {
          name: 'Graphique',
          value:
            'Barres horizontales de `median_working_memory_bytes` par algorithme, échelle log par défaut, linéaire depuis le menu Échelle.',
        },
        {
          name: 'Tableau',
          value:
            'Opérations moyennes et max avec `operations_unit`, par algorithme ; triable, les puces d’algorithme mènent à sa page.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : algorithme, mémoire médiane, opérations moyennes et max, unité. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'La mémoire a la même unité pour tous les algorithmes : elle a un diagramme en barres ; pas les opérations (DP compte des cellules de table, BnB et ILP des nœuds, QUBO des évaluations de mouvement) : elles ont un tableau et pas d’axe commun.',
        'Échelle log pour la mémoire : dans le run Python de référence, les médianes vont de 928 o (ILP) à 175 ko (DP, dont la table croît avec n × capacité).',
        'En dernier sur la page car les questions de l’étude sont la qualité et le temps ; ces chiffres expliquent le coût, ils ne classent pas les méthodes.',
      ],
    },
  },
};
