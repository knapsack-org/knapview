import type { DocTexts } from '../widgets';

export const ALGORITHMS: DocTexts = {
  'W-30': {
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
  'W-33': {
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
        'Reading: in both reference runs DP, BnB and ILP are 100 optimal; FPTAS 99, GA 86, QUBO A, QUBO B and QC 44, SA 39, Greedy 21 and Ising 5, all other results feasible but not optimal; no algorithm returns an infeasible solution.',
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
        'Lecture : dans les deux runs de référence, DP, BnB et ILP sont optimaux 100 fois ; FPTAS 99 fois, GA 86, QUBO A, QUBO B et QC 44, SA 39, Greedy 21 et Ising 5, tous les autres résultats étant réalisables non optimaux ; aucun algorithme ne rend de solution non réalisable.',
      ],
    },
  },
  'W-34': {
    en: {
      goal: 'How far from the optimum are the solutions, instance by instance? The mean gap of W-31 hides whether an algorithm is a little off everywhere or far off on a few instances.',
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
        'Reading (both reference runs): exact methods are a flat line at 0. For QUBO A, QUBO B and QC the median gap is 0.62 %, the third quartile 1.95 % and the maximum 4.80 %; Ising has the widest box (median 4.37 %, maximum 21.39 %).',
      ],
    },
    fr: {
      goal: 'À quelle distance de l’optimum sont les solutions, instance par instance ? L’écart moyen de W-31 ne dit pas si un algorithme se trompe un peu partout ou beaucoup sur quelques instances.',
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
        'Lecture (deux runs de référence) : les méthodes exactes forment une ligne plate à 0. Pour QUBO A, QUBO B et QC, l’écart médian est de 0,62 %, le troisième quartile de 1,95 % et le maximum de 4,80 % ; Ising a la boîte la plus large (médiane 4,37 %, maximum 21,39 %).',
      ],
    },
  },
  'W-35': {
    en: {
      goal: 'How much does each algorithm’s time vary from one instance to another? A median alone does not show that one method is steady while another occasionally takes seconds.',
      parameters: [
        {
          name: 'Chart type',
          value: 'Box plot with strip, one group per algorithm (same construction as W-34).',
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
        'Log scale: in the Octave reference run branch and bound goes from 2.1 ms to 18.9 s (instance 96) on the same 100 instances; on a linear axis every other box would be flattened at the bottom.',
        'The dots show the long tail directly: branch and bound has a few very slow strongly correlated instances, while DP stays within a factor of about 10 everywhere.',
      ],
    },
    fr: {
      goal: 'Combien le temps de chaque algorithme varie-t-il d’une instance à l’autre ? Une médiane seule ne montre pas qu’une méthode est régulière quand une autre prend parfois des secondes.',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Boîte à moustaches avec points, un groupe par algorithme (même construction que W-34).',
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
        'Échelle log : dans le run Octave de référence, le branch and bound va de 2,1 ms à 18,9 s (instance 96) sur les mêmes 100 instances ; sur un axe linéaire, toutes les autres boîtes seraient écrasées en bas.',
        'Les points montrent directement la longue traîne : le branch and bound a quelques instances fortement corrélées très lentes, alors que DP reste partout dans un facteur 10 environ.',
      ],
    },
  },
  'W-37': {
    en: {
      goal: 'Does an algorithm do better or worse on some families of instances? Overall figures mix three families that behave very differently; this widget shows the quality side.',
      parameters: [
        { name: 'Chart type', value: 'Grouped bar chart.' },
        {
          name: 'Groups',
          value: 'One group per family (UC, WC, SC), one bar per algorithm inside each group.',
        },
        {
          name: 'Bar height',
          value: 'Mean over the instances of the family of `gap_percent`, recomputed from `instances[]`.',
        },
        { name: 'Axis', value: 'Linear from 0.' },
        { name: 'Colour', value: 'Algorithm colours, with a legend.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: family, algorithm, mean gap. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Gap and time have different units, so each has its own widget (W-38 for time) rather than a dual axis, which would invite comparing bar heights that mean nothing together.',
        'Grouping by family puts the bars to compare (the algorithms on one family) next to each other.',
        'Reading: the QUBO mean gap grows from 0.10 % (UC) to 1.09 % (WC) and 1.91 % (SC).',
      ],
    },
    fr: {
      goal: 'Un algorithme fait-il mieux ou moins bien sur certaines familles d’instances ? Les chiffres globaux mélangent trois familles au comportement très différent ; ce widget montre le côté qualité.',
      parameters: [
        { name: 'Type de graphique', value: 'Diagramme en barres groupées.' },
        {
          name: 'Groupes',
          value: 'Un groupe par famille (UC, WC, SC), une barre par algorithme dans chaque groupe.',
        },
        {
          name: 'Hauteur des barres',
          value: 'Moyenne sur les instances de la famille de `gap_percent`, recalculée depuis `instances[]`.',
        },
        { name: 'Axe', value: 'Linéaire depuis 0.' },
        { name: 'Couleur', value: 'Couleurs des algorithmes, avec une légende.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : famille, algorithme, écart moyen. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'L’écart et le temps ont des unités différentes : chacun a son widget (W-38 pour le temps) plutôt qu’un double axe, qui pousserait à comparer des hauteurs de barres sans rapport.',
        'Le groupement par famille place côte à côte les barres à comparer (les algorithmes sur une famille).',
        'Lecture : l’écart moyen QUBO passe de 0,10 % (UC) à 1,09 % (WC) et 1,91 % (SC).',
      ],
    },
  },
  'W-38': {
    en: {
      goal: 'Does an algorithm get slower on some families of instances? This widget shows the time side of W-37.',
      parameters: [
        { name: 'Chart type', value: 'Grouped bar chart.' },
        {
          name: 'Groups',
          value: 'One group per family (UC, WC, SC), one bar per algorithm inside each group.',
        },
        {
          name: 'Bar height',
          value:
            'Mean over the instances of the family of `cost.wall_time_s`, recomputed from `instances[]`.',
        },
        { name: 'Axis', value: 'Log by default, linear from the Scale menu.' },
        { name: 'Colour', value: 'Algorithm colours, with a legend.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: family, algorithm, mean time (s). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Log scale because the means span orders of magnitude between algorithms.',
        'Reading: branch and bound is the family-sensitive method: in the Octave run its mean is 9.7 ms on UC and 0.91 s on SC, pulled up by instance 96.',
        'Means, not medians, so that a single very slow instance shows up here; the medians are in W-35.',
      ],
    },
    fr: {
      goal: 'Un algorithme devient-il plus lent sur certaines familles d’instances ? Ce widget montre le côté temps de W-37.',
      parameters: [
        { name: 'Type de graphique', value: 'Diagramme en barres groupées.' },
        {
          name: 'Groupes',
          value: 'Un groupe par famille (UC, WC, SC), une barre par algorithme dans chaque groupe.',
        },
        {
          name: 'Hauteur des barres',
          value:
            'Moyenne sur les instances de la famille de `cost.wall_time_s`, recalculée depuis `instances[]`.',
        },
        { name: 'Axe', value: 'Log par défaut, linéaire depuis le menu Échelle.' },
        { name: 'Couleur', value: 'Couleurs des algorithmes, avec une légende.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : famille, algorithme, temps moyen (s). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Échelle log car les moyennes couvrent plusieurs ordres de grandeur d’un algorithme à l’autre.',
        'Lecture : le branch and bound est la méthode sensible à la famille : dans le run Octave, sa moyenne est de 9,7 ms sur UC et 0,91 s sur SC, tirée par l’instance 96.',
        'Des moyennes, pas des médianes, pour qu’une seule instance très lente apparaisse ici ; les médianes sont dans W-35.',
      ],
    },
  },
  'W-36': {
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
        'Classes rather than one point per instance: 100 instances with three families each would make a noisy cloud (that view is W-52 for one algorithm). The median of each class removes the outliers.',
        'Log scale: equal slopes mean equal growth rates. In the Python reference run DP goes from 0.19 ms (10–14) to 1.26 ms (45–48), QUBO A from 109 ms to 522 ms: both grow about fivefold to sevenfold, but QUBO A stays several hundred times slower.',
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
        'Des classes plutôt qu’un point par instance : 100 instances de trois familles feraient un nuage bruité (cette vue est W-52 pour un algorithme). La médiane de chaque classe écarte les valeurs atypiques.',
        'Échelle log : des pentes égales signifient des taux de croissance égaux. Dans le run Python de référence, DP passe de 0,19 ms (10–14) à 1,26 ms (45–48), QUBO A de 109 ms à 522 ms : les deux croissent d’un facteur 5 à 7 environ, mais QUBO A reste plusieurs centaines de fois plus lent.',
      ],
    },
  },
  'W-39': {
    en: {
      goal: 'How much memory does each algorithm use? A secondary measure, shown below the quality and time widgets.',
      parameters: [
        {
          name: 'Chart',
          value:
            'Horizontal bars of `median_working_memory_bytes` per algorithm, log scale by default, linear from the Scale menu.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: algorithm, median memory. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Memory has one unit for every algorithm, so a bar chart compares them directly.',
        'Log scale: in the Python reference run the medians go from 522 B (SA) to 175 kB (DP, whose table grows with n × capacity).',
        'Last on the page because the study questions are quality and time; these figures explain the cost, they do not rank the methods.',
      ],
    },
    fr: {
      goal: 'Combien de mémoire chaque algorithme utilise-t-il ? Une mesure secondaire, affichée sous les widgets de qualité et de temps.',
      parameters: [
        {
          name: 'Graphique',
          value:
            'Barres horizontales de `median_working_memory_bytes` par algorithme, échelle log par défaut, linéaire depuis le menu Échelle.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : algorithme, mémoire médiane. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'La mémoire a la même unité pour tous les algorithmes : un diagramme en barres les compare directement.',
        'Échelle log : dans le run Python de référence, les médianes vont de 522 o (SA) à 175 ko (DP, dont la table croît avec n × capacité).',
        'En dernier sur la page car les questions de l’étude sont la qualité et le temps ; ces chiffres expliquent le coût, ils ne classent pas les méthodes.',
      ],
    },
  },
  'W-40': {
    en: {
      goal: 'How much work does each algorithm count? A secondary measure, next to the memory in W-39.',
      parameters: [
        {
          name: 'Table',
          value:
            'Mean and max operations with `operations_unit`, per algorithm; sortable, algorithm chips link to the algorithm page.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: algorithm, mean and max operations, unit. Export: CSV, Excel, LaTeX table.',
        },
      ],
      representation: [
        'Operations do not share a unit (DP counts table cells, BnB and ILP nodes, QUBO move evaluations), so they get a table and no common axis.',
        'Last on the page because these figures explain the cost, they do not rank the methods.',
      ],
    },
    fr: {
      goal: 'Combien de travail chaque algorithme compte-t-il ? Une mesure secondaire, à côté de la mémoire de W-39.',
      parameters: [
        {
          name: 'Tableau',
          value:
            'Opérations moyennes et max avec `operations_unit`, par algorithme ; triable, les puces d’algorithme mènent à sa page.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : algorithme, opérations moyennes et max, unité. Export : CSV, Excel, tableau LaTeX.',
        },
      ],
      representation: [
        'Les opérations n’ont pas d’unité commune (DP compte des cellules de table, BnB et ILP des nœuds, QUBO des évaluations de mouvement) : elles ont un tableau et pas d’axe commun.',
        'En dernier sur la page car ces chiffres expliquent le coût, ils ne classent pas les méthodes.',
      ],
    },
  },
  'W-41': {
    en: {
      goal: 'With which settings did each algorithm run? Repeats, node limits, tabu or annealing settings change both times and results.',
      parameters: [
        {
          name: 'Content',
          value:
            '`parameters`: one card per algorithm of the run, every setting as `key value` (every card has `repeats`; nested groups are dotted, `tabu.mode`). Display mode, chosen with the two icon buttons: Minimal (the chips only, the default) or Advanced (the cards; an algorithm with four settings or more takes two columns).',
        },
      ],
      representation: [
        'The same cards as the Algorithms part of W-11, without the checkboxes: a setting is read where it was set.',
        'Algorithm blocks carry their chip so a setting is tied to its algorithm by colour, as everywhere else.',
      ],
    },
    fr: {
      goal: 'Avec quels réglages chaque algorithme a-t-il tourné ? Les répétitions, les limites de nœuds, les réglages du tabou ou du recuit changent les temps comme les résultats.',
      parameters: [
        {
          name: 'Contenu',
          value:
            '`parameters` : une carte par algorithme du run, chaque réglage en `clé valeur` (chaque carte a `repeats` ; les groupes imbriqués sont pointés, `tabu.mode`). Affichage, choisi avec les deux boutons icônes : minimal (les puces seules, par défaut) ou avancé (les cartes ; un algorithme à quatre réglages ou plus prend deux colonnes).',
        },
      ],
      representation: [
        'Les mêmes cartes que la partie Algorithmes de W-11, sans les cases : un réglage se lit là où il a été choisi.',
        'Les blocs d’algorithme portent leur puce : un réglage est rattaché à son algorithme par la couleur, comme partout ailleurs.',
      ],
    },
  },
  'W-31': {
    en: {
      goal: 'What does each algorithm trade between solution quality and speed? This is the headline chart of the run: the best algorithms sit in the bottom-left corner.',
      parameters: [
        { name: 'Chart type', value: 'Scatter plot, one labelled point per algorithm.' },
        {
          name: 'x axis',
          value:
            'Median wall time `summary.algorithms.<id>.median_wall_time_s`. Log scale by default, linear from the Scale menu.',
        },
        { name: 'y axis', value: 'Mean gap to the optimum `mean_gap_percent`, linear from 0.' },
        {
          name: 'Marks',
          value:
            'Algorithm colour and shape; the chip is written next to the point and moves aside to avoid overlaps. Tooltip: full name, median time, mean gap.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: algorithm, median time (s), mean gap. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Two measures per algorithm and a trade-off between them is a scatter plot: each axis keeps its own unit and the position shows both at once.',
        'Log time axis: in the Python reference run the medians go from 30 µs (Greedy) to 0.32 s (QUBO A), a factor above 10 000. On a linear axis the three exact methods would sit on top of each other.',
        'Reading: the exact methods lie on the 0 % line; QUBO A, QUBO B and QC sit at 1.02 % and far to the right, on top of each other because their results are identical; Ising is the highest point (6.19 %).',
        'Median and mean are summaries: the spread behind each point is in W-34 (gaps) and W-35 (times).',
      ],
    },
    fr: {
      goal: 'Quel compromis chaque algorithme fait-il entre qualité de solution et rapidité ? C’est le graphique principal du run : les meilleurs algorithmes sont dans le coin en bas à gauche.',
      parameters: [
        { name: 'Type de graphique', value: 'Nuage de points, un point étiqueté par algorithme.' },
        {
          name: 'Axe x',
          value:
            'Temps médian `summary.algorithms.<id>.median_wall_time_s`. Échelle log par défaut, linéaire depuis le menu Échelle.',
        },
        { name: 'Axe y', value: 'Écart moyen à l’optimum `mean_gap_percent`, linéaire depuis 0.' },
        {
          name: 'Marques',
          value:
            'Couleur et forme de l’algorithme ; la puce est écrite à côté du point et se décale pour éviter les chevauchements. Infobulle : nom complet, temps médian, écart moyen.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : algorithme, temps médian (s), écart moyen. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Deux mesures par algorithme et un compromis entre elles : un nuage de points. Chaque axe garde son unité et la position montre les deux à la fois.',
        'Axe des temps en log : dans le run Python de référence, les médianes vont de 30 µs (Greedy) à 0,32 s (QUBO A), un facteur supérieur à 10 000. Sur un axe linéaire, les trois méthodes exactes se superposeraient.',
        'Lecture : les méthodes exactes sont sur la ligne 0 % ; QUBO A, QUBO B et QC sont à 1,02 % et loin à droite, superposées car leurs résultats sont identiques ; Ising est le point le plus haut (6,19 %).',
        'Médiane et moyenne résument : la dispersion derrière chaque point est dans W-34 (écarts) et W-35 (temps).',
      ],
    },
  },
  'W-32': {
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
            'Median wall time. Log scale by default, linear from the Scale menu. Durations shown in µs, ms or s. On the log scale the axis starts at half the smallest value.',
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
          value:
            'Actions menu → Data table: rank, algorithm, median time (s). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'One measure compared across a handful of categories is a bar chart: length along a common axis is the most precisely compared visual encoding, and bars sorted by length read as a ranking at once.',
        'Horizontal bars keep the algorithm names readable and turn the top-to-bottom order into the ranking.',
        'Log scale by default: median times span several orders of magnitude (≈ 30 µs for Greedy to ≈ 0.3 s for QUBO A in the Python reference run; up to ≈ 7.5 s for Ising in Octave). On a linear axis the fast algorithms would shrink to nothing. Switch to linear to compare absolute differences.',
        'Median rather than mean: a few very slow instances do not move it. In the Octave reference run, branch and bound takes 19 s on instance 96 while its median is 9.5 ms.',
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
            'Temps médian. Échelle logarithmique par défaut, linéaire depuis le menu Échelle. Durées affichées en µs, ms ou s. En échelle log, l’axe commence à la moitié de la plus petite valeur.',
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
          value:
            'Menu d’actions → Tableau des données : rang, algorithme, temps médian (s). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Une seule mesure comparée entre quelques catégories : un diagramme en barres. La longueur le long d’un axe commun est l’encodage visuel que l’œil compare le plus précisément, et des barres triées se lisent immédiatement comme un classement.',
        'Les barres horizontales gardent les noms d’algorithmes lisibles et font de l’ordre de haut en bas le classement.',
        'Échelle log par défaut : les temps médians couvrent plusieurs ordres de grandeur (≈ 30 µs pour Greedy à ≈ 0,3 s pour QUBO A dans le run Python de référence ; jusqu’à ≈ 7,5 s pour Ising sous Octave). Sur un axe linéaire, les algorithmes rapides deviendraient invisibles. Passer en linéaire pour comparer des écarts absolus.',
        'Médiane plutôt que moyenne : quelques instances très lentes ne la déplacent pas. Dans le run Octave de référence, le branch and bound prend 19 s sur l’instance 96 alors que sa médiane est de 9,5 ms.',
        'Les temps dépendent de la machine et de l’interpréteur : comparer les algorithmes au sein d’un même run, pas les valeurs absolues entre runs.',
      ],
    },
  },
};
