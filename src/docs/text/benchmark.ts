import type { DocTexts } from '../widgets';

export const BENCHMARK: DocTexts = {
  'W-20': {
    en: {
      goal: 'What did this run do, and how did each algorithm do overall? The header line gives the size of the run and whether its summary can be trusted; the scoreboard gives one line per algorithm with the two headline measures, quality and time.',
      parameters: [
        {
          name: 'Header',
          value:
            'Number of instances, `summary.total_time_seconds`, number of algorithms, and the consistency check: the summary figures recomputed from `instances[]` (`num_instances`, `num_optimal`, `num_feasible`, mean and max gap, median time). A difference turns the status into a warning and lists the figures.',
        },
        {
          name: 'Rows',
          value: 'One per algorithm, in file order. The chip links to the Algorithm detail page.',
        },
        {
          name: 'Columns',
          value:
            'Type (exact or heuristic, from `exact`), optimal solutions as a bar and “k / n” (`num_optimal`), mean gap (`mean_gap_percent`), median time (`median_wall_time_s`).',
        },
        {
          name: 'Hidden algorithms',
          value:
            'W-20 keeps every row and counts the algorithms hidden from the analysis pages in its header; the count links to W-14 on the Simulation page, where they are chosen.',
        },
        { name: 'Sorting', value: 'Click a column header; click again to reverse.' },
        {
          name: 'Colour',
          value:
            'The optimal bar takes the algorithm’s colour; the status uses green when consistent, amber otherwise.',
        },
      ],
      representation: [
        'A table rather than a chart: five algorithms and four measures with different units read best as rows and columns, and a sortable table answers “which is best on X?” directly.',
        'The bar inside the optimal column shows the proportion at a glance without leaving the table: in both reference runs DP, BnB and ILP reach 100 / 100, the two QUBO variants 44 / 100.',
        'The consistency check catches a file whose summary was edited or computed by an older version: every other widget of this page reads the summary.',
      ],
    },
    fr: {
      goal: 'Qu’a fait ce run, et quel est le bilan de chaque algorithme ? La ligne d’en-tête donne la taille du run et dit si son résumé est fiable ; le tableau de score donne une ligne par algorithme avec les deux mesures principales, qualité et temps.',
      parameters: [
        {
          name: 'En-tête',
          value:
            'Nombre d’instances, `summary.total_time_seconds`, nombre d’algorithmes, et le contrôle de cohérence : les chiffres du résumé recalculés depuis `instances[]` (`num_instances`, `num_optimal`, `num_feasible`, écart moyen et max, temps médian). Une différence passe le statut en avertissement et liste les chiffres.',
        },
        {
          name: 'Lignes',
          value:
            'Une par algorithme, dans l’ordre du fichier. La puce mène à la page Détail d’un algorithme.',
        },
        {
          name: 'Colonnes',
          value:
            'Type (exact ou heuristique, d’après `exact`), solutions optimales en barre et « k / n » (`num_optimal`), écart moyen (`mean_gap_percent`), temps médian (`median_wall_time_s`).',
        },
        {
          name: 'Algorithmes masqués',
          value:
            'W-20 garde toutes ses lignes et compte dans son en-tête les algorithmes masqués des pages d’analyse ; le compte renvoie à W-14, sur la page Simulation, où ils se choisissent.',
        },
        { name: 'Tri', value: 'Cliquer sur un en-tête de colonne ; cliquer à nouveau pour inverser.' },
        {
          name: 'Couleur',
          value:
            'La barre des optimaux prend la couleur de l’algorithme ; le statut est vert si cohérent, ambre sinon.',
        },
      ],
      representation: [
        'Un tableau plutôt qu’un graphique : cinq algorithmes et quatre mesures d’unités différentes se lisent mieux en lignes et colonnes, et un tableau triable répond directement à « lequel est le meilleur sur X ? ».',
        'La barre de la colonne des optimaux montre la proportion d’un coup d’œil sans quitter le tableau : dans les deux runs de référence, DP, BnB et ILP atteignent 100 / 100, les deux variantes QUBO 44 / 100.',
        'Le contrôle de cohérence repère un fichier dont le résumé a été modifié ou calculé par une ancienne version : tous les autres widgets de la page lisent le résumé.',
      ],
    },
  },
  'W-21': {
    en: {
      goal: 'On which machine and with which software was the run made? Times depend on it, so it is needed to interpret or reproduce the run.',
      parameters: [
        {
          name: 'Content',
          value:
            '`environment`: interpreter and version, computer, ILP solver, whether process memory could be measured; Python runs add `numpy` and `scipy`. Nested groups are collapsed.',
        },
      ],
      representation: [
        'A definition table (name → value) is the plain form for configuration: there is nothing to compare, only values to look up.',
        'The ILP solver line matters when reading results: the reference runs use GLPK under Octave and HiGHS under Python, which explains why ILP returns other optimal item sets on 30 instances.',
      ],
    },
    fr: {
      goal: 'Sur quelle machine et avec quels logiciels le run a-t-il été fait ? Les temps en dépendent : il faut les connaître pour interpréter ou reproduire le run.',
      parameters: [
        {
          name: 'Contenu',
          value:
            '`environment` : interpréteur et version, ordinateur, solveur ILP, mesure possible de la mémoire du processus ; les runs Python ajoutent `numpy` et `scipy`. Les groupes imbriqués sont repliés.',
        },
      ],
      representation: [
        'Un tableau de définitions (nom → valeur) est la forme simple pour une configuration : rien à comparer, seulement des valeurs à consulter.',
        'La ligne du solveur ILP compte pour lire les résultats : les runs de référence utilisent GLPK sous Octave et HiGHS sous Python, ce qui explique que l’ILP rende d’autres ensembles d’objets optimaux sur 30 instances.',
      ],
    },
  },
  'W-22': {
    en: {
      goal: 'Which instances did the run solve? The generator settings, with the seed, define the instance set: the same values give the same instances in both environments.',
      parameters: [
        {
          name: 'Content',
          value:
            '`instance_config`: `seed`, `count`, `min_items`, `max_items`, `max_coefficient` and `capacity_ratio`.',
        },
      ],
      representation: [
        'A definition table is enough: six values to look up, nothing to compare.',
        'Kept apart from the algorithm settings (W-23) because it describes the data, not the methods; the instance charts of W-26 to W-28 and the Instances pages read against it.',
      ],
    },
    fr: {
      goal: 'Quelles instances le run a-t-il résolues ? Les réglages du générateur, avec la graine, définissent le jeu d’instances : les mêmes valeurs donnent les mêmes instances dans les deux environnements.',
      parameters: [
        {
          name: 'Contenu',
          value:
            '`instance_config` : `seed`, `count`, `min_items`, `max_items`, `max_coefficient` et `capacity_ratio`.',
        },
      ],
      representation: [
        'Un tableau de définitions suffit : six valeurs à consulter, rien à comparer.',
        'Séparé des réglages des algorithmes (W-23) car il décrit les données, pas les méthodes ; les graphiques d’instances de W-26 à W-28 et les pages Instances se lisent avec lui.',
      ],
    },
  },
  'W-23': {
    en: {
      goal: 'With which settings did each algorithm run? Repeats, node limits, tabu or annealing settings change both times and results.',
      parameters: [
        {
          name: 'Content',
          value:
            '`parameters` without the seed and the instance settings: the algorithm list, one block per algorithm (every block has `repeats`) and `timing`. Algorithm blocks are titled with the algorithm chip; nested groups are collapsed.',
        },
      ],
      representation: [
        'A definition table is the plain form for settings: there is nothing to compare, only values to look up.',
        'Algorithm blocks carry their chip so a setting is tied to its algorithm by colour, as everywhere else.',
      ],
    },
    fr: {
      goal: 'Avec quels réglages chaque algorithme a-t-il tourné ? Les répétitions, les limites de nœuds, les réglages du tabou ou du recuit changent les temps comme les résultats.',
      parameters: [
        {
          name: 'Contenu',
          value:
            '`parameters` sans la graine et les réglages des instances : la liste des algorithmes, un bloc par algorithme (chaque bloc a `repeats`) et `timing`. Les blocs d’algorithme ont pour titre la puce de l’algorithme ; les groupes imbriqués sont repliés.',
        },
      ],
      representation: [
        'Un tableau de définitions est la forme simple pour des réglages : rien à comparer, seulement des valeurs à consulter.',
        'Les blocs d’algorithme portent leur puce : un réglage est rattaché à son algorithme par la couleur, comme partout ailleurs.',
      ],
    },
  },
  'W-24': {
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
        'Log time axis: in the Python reference run the medians go from 0.56 ms (DP) to 0.30 s (QUBO CHZ), a factor above 500. On a linear axis the three exact methods would sit on top of each other.',
        'Reading: the exact methods lie on the 0 % line; the two QUBO variants sit at 1.02 % and far to the right. Today they overlap because their results are identical.',
        'Median and mean are summaries: the spread behind each point is in W-32 (gaps) and W-33 (times).',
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
        'Axe des temps en log : dans le run Python de référence, les médianes vont de 0,56 ms (DP) à 0,30 s (QUBO CHZ), un facteur supérieur à 500. Sur un axe linéaire, les trois méthodes exactes se superposeraient.',
        'Lecture : les méthodes exactes sont sur la ligne 0 % ; les deux variantes QUBO sont à 1,02 % et loin à droite. Elles se superposent aujourd’hui car leurs résultats sont identiques.',
        'Médiane et moyenne résument : la dispersion derrière chaque point est dans W-32 (écarts) et W-33 (temps).',
      ],
    },
  },
  'W-25': {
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
        'Log scale by default: median times span several orders of magnitude (≈ 0.6 ms for DP to ≈ 0.3 s for QUBO in the Python reference run; up to ≈ 0.9 s in Octave). On a linear axis the fast algorithms would shrink to nothing. Switch to linear to compare absolute differences.',
        'Median rather than mean: a few very slow instances do not move it. In the Octave reference run, branch and bound takes 14 s on instance 96 while its median is 7.9 ms.',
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
        'Échelle log par défaut : les temps médians couvrent plusieurs ordres de grandeur (≈ 0,6 ms pour DP à ≈ 0,3 s pour QUBO dans le run Python de référence ; jusqu’à ≈ 0,9 s sous Octave). Sur un axe linéaire, les algorithmes rapides deviendraient invisibles. Passer en linéaire pour comparer des écarts absolus.',
        'Médiane plutôt que moyenne : quelques instances très lentes ne la déplacent pas. Dans le run Octave de référence, le branch and bound prend 14 s sur l’instance 96 alors que sa médiane est de 7,9 ms.',
        'Les temps dépendent de la machine et de l’interpréteur : comparer les algorithmes au sein d’un même run, pas les valeurs absolues entre runs.',
      ],
    },
  },
  'W-26': {
    en: {
      goal: 'How are the instances split between the three generator families? Results differ a lot by family, so the split tells how much each family weighs in every overall figure.',
      parameters: [
        { name: 'Chart type', value: 'Vertical bar chart, one bar per family.' },
        { name: 'Bar height', value: 'Number of instances of `instances[]` with that `family`.' },
        {
          name: 'Order',
          value:
            'Uncorrelated, weakly correlated, strongly correlated, then any other family found in the file.',
        },
        {
          name: 'Labels',
          value: 'Family chips (UC, WC, SC) under the bars; the count is printed on each bar.',
        },
        { name: 'Colour', value: 'A single colour: the family is already named by the axis.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: family, instances. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Counts of a few categories are a bar chart; a pie would make 34 against 33 hard to tell apart.',
        'Reading: both reference runs have 34 uncorrelated, 33 weakly and 33 strongly correlated instances. The generator cycles through the families, so the split is even by design; an uneven split would point to a change in the generator.',
        'Strongly correlated instances are the hard ones for the QUBO variants (7 / 33 optimal, see W-34 and W-72), so their share drives the overall optimal count.',
      ],
    },
    fr: {
      goal: 'Comment les instances se répartissent-elles entre les trois familles du générateur ? Les résultats varient beaucoup selon la famille : la répartition dit combien chaque famille pèse dans chaque chiffre global.',
      parameters: [
        { name: 'Type de graphique', value: 'Barres verticales, une barre par famille.' },
        { name: 'Hauteur des barres', value: 'Nombre d’instances de `instances[]` ayant cette `family`.' },
        {
          name: 'Ordre',
          value:
            'Non corrélée, faiblement corrélée, fortement corrélée, puis toute autre famille trouvée dans le fichier.',
        },
        {
          name: 'Étiquettes',
          value: 'Puces des familles (UC, WC, SC) sous les barres ; l’effectif est écrit sur chaque barre.',
        },
        { name: 'Couleur', value: 'Une seule couleur : la famille est déjà nommée par l’axe.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : famille, instances. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Des effectifs pour quelques catégories : un diagramme en barres ; un camembert rendrait 34 contre 33 difficiles à distinguer.',
        'Lecture : les deux runs de référence ont 34 instances non corrélées, 33 faiblement et 33 fortement corrélées. Le générateur alterne les familles : la répartition est égale par construction ; une répartition inégale signalerait un changement du générateur.',
        'Les instances fortement corrélées sont les difficiles pour les variantes QUBO (7 / 33 optimales, voir W-34 et W-72) : leur part pèse sur le nombre global d’optimaux.',
      ],
    },
  },
  'W-27': {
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
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance id and n. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'One numeric variable over many observations (100 instances) is a histogram: it shows the shape of the distribution (flat, skewed, gaps) at a glance. One bar per instance would be 100 thin bars; a box plot would hide the flat shape.',
        'Linear axes: n spans a narrow range and counts start at zero, so bar heights compare directly.',
        'Reading: with the default parameters every bin holds 12 or 13 instances (10 in the last, which is cut at 48), which confirms the linear growth of n. A missing bar would show sizes the run does not cover.',
        'The split by family is in W-26 and the weight/capacity check in W-28, so this chart stays one-dimensional.',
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
          value:
            'Menu d’actions → Tableau des données : identifiant et n de chaque instance. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Une variable numérique sur de nombreuses observations (100 instances) : un histogramme. Il montre d’un coup d’œil la forme de la distribution (plate, asymétrique, trous). Une barre par instance ferait 100 barres fines ; une boîte à moustaches cacherait la forme plate.',
        'Axes linéaires : n varie sur une plage étroite et les effectifs partent de zéro, donc les hauteurs se comparent directement.',
        'Lecture : avec les paramètres par défaut, chaque classe contient 12 ou 13 instances (10 dans la dernière, coupée à 48), ce qui confirme la croissance linéaire de n. Une barre manquante signalerait des tailles non couvertes.',
        'La répartition par famille est dans W-26 et le contrôle poids/capacité dans W-28 : ce graphique reste à une dimension.',
      ],
    },
  },
  'W-28': {
    en: {
      goal: 'Is every instance a real knapsack problem? If the items’ total weight fits in the capacity, the answer is “take everything” and the instance says nothing about the algorithms. The chart puts each instance against that limit.',
      parameters: [
        { name: 'Chart type', value: 'Scatter plot, one point per instance, with the diagonal y = x.' },
        { name: 'x axis', value: 'Sum of the item weights, linear from 0.' },
        { name: 'y axis', value: '`capacity`, linear from 0.' },
        {
          name: 'Subtitle',
          value:
            'Number of trivial instances (sum of weights ≤ capacity), or a statement that there is none.',
        },
        {
          name: 'Marks',
          value:
            'Family colour and shape. Tooltip: instance, family, sum of weights, capacity. Click a point to open the instance.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance, family, sum of weights, capacity. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'The test is a comparison of two numbers per instance, so the two numbers are the axes and the diagonal is the limit: a point on or above it is trivial.',
        'Reading: in both reference runs every capacity is 0.499 to 0.500 of the total weight (`capacity_ratio` = 0.5), so the points form a straight line with half the slope of the diagonal, well below it. No instance is trivial.',
        'Family colours show that all three families follow the same rule; a family off the line would point to a generator change.',
      ],
    },
    fr: {
      goal: 'Chaque instance est-elle un vrai problème de sac à dos ? Si le poids total des objets tient dans la capacité, la réponse est « tout prendre » et l’instance ne dit rien des algorithmes. Le graphique place chaque instance face à cette limite.',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Nuage de points, un point par instance, avec la diagonale y = x.',
        },
        { name: 'Axe x', value: 'Somme des poids des objets, linéaire depuis 0.' },
        { name: 'Axe y', value: '`capacity`, linéaire depuis 0.' },
        {
          name: 'Sous-titre',
          value:
            'Nombre d’instances triviales (somme des poids ≤ capacité), ou mention qu’il n’y en a aucune.',
        },
        {
          name: 'Marques',
          value:
            'Couleur et forme de la famille. Infobulle : instance, famille, somme des poids, capacité. Cliquer sur un point ouvre l’instance.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance, famille, somme des poids, capacité. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Le test compare deux nombres par instance : ces deux nombres sont les axes et la diagonale est la limite. Un point sur ou au-dessus de la diagonale est trivial.',
        'Lecture : dans les deux runs de référence, chaque capacité vaut 0,499 à 0,500 du poids total (`capacity_ratio` = 0,5) : les points forment une droite de pente moitié de la diagonale, bien en dessous. Aucune instance n’est triviale.',
        'Les couleurs de famille montrent que les trois familles suivent la même règle ; une famille hors de la droite signalerait un changement du générateur.',
      ],
    },
  },
};
