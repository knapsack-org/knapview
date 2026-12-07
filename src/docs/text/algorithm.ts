import type { DocTexts } from '../widgets';

export const ALGORITHM: DocTexts = {
  'W-50': {
    en: {
      goal: 'Who is this algorithm and what is its bottom line? The headline is how often it finds the optimum; the facts beside it give the size of its errors, its time and its memory.',
      parameters: [
        {
          name: 'Title',
          value:
            'Algorithm chip, its label (`algorithm` in the summary), and an Exact or Heuristic badge from `exact`.',
        },
        {
          name: 'Description',
          value:
            'The algorithm’s own one- or two-sentence description (`description` of its entry in `algorithms`).',
        },
        {
          name: 'Headline',
          value:
            '`num_optimal` out of the number of instances, with a bar in the algorithm’s colour, and `num_proven_optimal` below.',
        },
        {
          name: 'Facts',
          value:
            'Mean gap with the max gap, median wall time with the max time, median working memory (all from `summary.algorithms.<id>`).',
        },
        {
          name: 'Choice of algorithm',
          value: 'The selector in this card, or `?id=<algorithm>` in the address.',
        },
      ],
      representation: [
        'One big number and a short fact list, because this card answers one question first (“does it find the optimum?”) and the rest is context.',
        'Max next to mean and median: for QUBO the mean gap is 1.02 % but the worst instance is 4.80 % off; for branch and bound under Octave the median is 9.5 ms but the max is 18.9 s.',
        'Proven next to found: a heuristic can be right without knowing it; the QUBO variants find 44 optima and prove none.',
      ],
    },
    fr: {
      goal: 'Qui est cet algorithme et quel est son bilan ? Le chiffre principal est le nombre de fois où il trouve l’optimum ; les informations à côté donnent l’ampleur de ses erreurs, son temps et sa mémoire.',
      parameters: [
        {
          name: 'Titre',
          value:
            'Puce de l’algorithme, son libellé (`algorithm` du résumé) et un badge Exact ou Heuristique d’après `exact`.',
        },
        {
          name: 'Description',
          value:
            'La description en une ou deux phrases fournie par l’algorithme (`description` de son entrée dans `algorithms`).',
        },
        {
          name: 'Chiffre principal',
          value:
            '`num_optimal` sur le nombre d’instances, avec une barre à la couleur de l’algorithme, et `num_proven_optimal` en dessous.',
        },
        {
          name: 'Informations',
          value:
            'Écart moyen avec l’écart max, temps médian avec le temps max, mémoire de travail médiane (tous depuis `summary.algorithms.<id>`).',
        },
        {
          name: 'Choix de l’algorithme',
          value: 'Le sélecteur de cette carte, ou `?id=<algorithme>` dans l’adresse.',
        },
      ],
      representation: [
        'Un grand nombre et une courte liste, car cette carte répond d’abord à une question (« trouve-t-il l’optimum ? ») et le reste est du contexte.',
        'Le max à côté de la moyenne et de la médiane : pour QUBO, l’écart moyen est de 1,02 % mais la pire instance est à 4,80 % ; pour le branch and bound sous Octave, la médiane est de 9,5 ms mais le max de 18,9 s.',
        'Prouvé à côté de trouvé : une heuristique peut avoir raison sans le savoir ; les variantes QUBO trouvent 44 optimums et n’en prouvent aucun.',
      ],
    },
  },
  'W-51': {
    en: {
      goal: 'How are this algorithm’s gaps to the optimum spread? Are the misses small and frequent or rare and large?',
      parameters: [
        { name: 'Chart type', value: 'Histogram (vertical bars) of the gaps.' },
        { name: 'Input', value: '`gap_percent` of every instance for the algorithm.' },
        {
          name: 'Bins',
          value: 'About 12 equal-width intervals with round bounds chosen by D3. Empty bins are not drawn.',
        },
        { name: 'Axes', value: 'x: gap to the optimum (%), linear; y: number of instances, linear from 0.' },
        {
          name: 'All optimal',
          value: 'When every gap is 0 (DP, BnB, ILP) the chart is replaced by the statement “100 % optimal”.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance, gap. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots) (data formats only for the statement).',
        },
      ],
      representation: [
        'The distribution of one measure for one algorithm is a histogram; W-34 shows the same values as a box plot next to the other algorithms, this one shows the shape in detail.',
        'Replacing the chart by a sentence for an exact method avoids a single bar at 0 that looks like a bug.',
        'Reading for QUBO: the first bar holds the 44 optimal instances and the smallest gaps; the other bars spread up to the maximum of 4.80 % (instance 90, strongly correlated).',
      ],
    },
    fr: {
      goal: 'Comment se répartissent les écarts à l’optimum de cet algorithme ? Les erreurs sont-elles petites et fréquentes, ou rares et grandes ?',
      parameters: [
        { name: 'Type de graphique', value: 'Histogramme (barres verticales) des écarts.' },
        { name: 'Entrée', value: '`gap_percent` de chaque instance pour l’algorithme.' },
        {
          name: 'Classes',
          value:
            'Environ 12 intervalles de même largeur aux bornes rondes choisies par D3. Les classes vides ne sont pas dessinées.',
        },
        {
          name: 'Axes',
          value: 'x : écart à l’optimum (%), linéaire ; y : nombre d’instances, linéaire depuis 0.',
        },
        {
          name: 'Tout optimal',
          value:
            'Quand tous les écarts valent 0 (DP, BnB, ILP), le graphique est remplacé par la mention « 100 % optimal ».',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance, écart. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots) (formats de données seulement pour la mention).',
        },
      ],
      representation: [
        'La distribution d’une mesure pour un algorithme : un histogramme ; W-34 montre les mêmes valeurs en boîte à moustaches à côté des autres algorithmes, celui-ci montre la forme en détail.',
        'Remplacer le graphique par une phrase pour une méthode exacte évite une barre unique à 0 qui ressemble à une erreur.',
        'Lecture pour QUBO : la première barre contient les 44 instances optimales et les plus petits écarts ; les autres barres s’étalent jusqu’au maximum de 4,80 % (instance 90, fortement corrélée).',
      ],
    },
  },
  'W-52': {
    en: {
      goal: 'How does this algorithm’s time depend on the instance size and family? Every instance is shown, so the slow ones can be found and opened.',
      parameters: [
        { name: 'Chart type', value: 'Scatter plot, one point per instance.' },
        { name: 'x axis', value: 'Items n, linear.' },
        { name: 'y axis', value: '`cost.wall_time_s`. Log scale by default, linear from the Scale menu.' },
        {
          name: 'Marks',
          value:
            'Family colour and shape, with a legend. Tooltip: instance, family, n, time. Click a point to open the instance.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance, family, n, time (s). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Time against size per instance is a scatter plot; W-36 gives the medians per size class for all algorithms, this chart keeps every instance for one.',
        'Family colours separate effects that the size alone does not explain: for branch and bound, most points sit in a narrow band, while a few strongly correlated instances sit far above (instance 96: 18.9 s under Octave, 2.1 s under Python).',
        'Log time axis so that the regular points and the outliers are both readable.',
      ],
    },
    fr: {
      goal: 'Comment le temps de cet algorithme dépend-il de la taille et de la famille de l’instance ? Chaque instance est montrée : les lentes se repèrent et s’ouvrent.',
      parameters: [
        { name: 'Type de graphique', value: 'Nuage de points, un point par instance.' },
        { name: 'Axe x', value: 'Objets n, linéaire.' },
        {
          name: 'Axe y',
          value: '`cost.wall_time_s`. Échelle log par défaut, linéaire depuis le menu Échelle.',
        },
        {
          name: 'Marques',
          value:
            'Couleur et forme de la famille, avec une légende. Infobulle : instance, famille, n, temps. Cliquer sur un point ouvre l’instance.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance, famille, n, temps (s). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Le temps selon la taille, par instance : un nuage de points ; W-36 donne les médianes par classe de taille pour tous les algorithmes, ce graphique garde chaque instance pour un seul.',
        'Les couleurs de famille séparent des effets que la taille seule n’explique pas : pour le branch and bound, la plupart des points restent dans une bande étroite, tandis que quelques instances fortement corrélées sont très au-dessus (instance 96 : 18,9 s sous Octave, 2,1 s sous Python).',
        'Axe des temps en log pour lire à la fois les points réguliers et les valeurs atypiques.',
      ],
    },
  },
  'W-53': {
    en: {
      goal: 'The figures of this algorithm for each family, exactly as the benchmark summarised them.',
      parameters: [
        { name: 'Rows', value: 'One per family, from `summary.algorithms.<id>.by_family`.' },
        { name: 'Columns', value: 'Instances, optimal, mean gap, mean time, max time, mean working memory.' },
        { name: 'Sorting', value: 'Click a column header; click again to reverse.' },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table.' },
      ],
      representation: [
        'A small table because there are three rows and six measures; W-37 and W-38 already draw the mean gap and the mean time per family for all algorithms.',
        'Values come from the file’s summary, not recomputed, so they can be quoted as the benchmark’s own figures.',
        'Reading for QUBO: optimal on 29 / 34 uncorrelated, 8 / 33 weakly and 7 / 33 strongly correlated instances.',
      ],
    },
    fr: {
      goal: 'Les chiffres de cet algorithme pour chaque famille, tels que le benchmark les a résumés.',
      parameters: [
        { name: 'Lignes', value: 'Une par famille, depuis `summary.algorithms.<id>.by_family`.' },
        {
          name: 'Colonnes',
          value: 'Instances, optimal, écart moyen, temps moyen, temps max, mémoire de travail moyenne.',
        },
        { name: 'Tri', value: 'Cliquer sur un en-tête de colonne ; cliquer à nouveau pour inverser.' },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX.' },
      ],
      representation: [
        'Un petit tableau car il y a trois lignes et six mesures ; W-37 et W-38 dessinent déjà l’écart moyen et le temps moyen par famille pour tous les algorithmes.',
        'Les valeurs viennent du résumé du fichier, sans recalcul : on peut les citer comme les chiffres du benchmark lui-même.',
        'Lecture pour QUBO : optimal sur 29 / 34 instances non corrélées, 8 / 33 faiblement et 7 / 33 fortement corrélées.',
      ],
    },
  },
  'W-54': {
    en: {
      goal: 'What does this algorithm report about its own work? Each method records different details; the widget shows the ones present in the file.',
      parameters: [
        {
          name: 'DP',
          value:
            'Scatter of the table cells (`table_cells`) against n × capacity, by family. The table has n × (capacity + 1) cells, so every point sits just above the line y = x.',
        },
        {
          name: 'BnB',
          value:
            'Scatter of the nodes explored (`nodes`) against n, by family, log scale by default; a notice says whether `node_limit_reached` occurred.',
        },
        { name: 'ILP', value: 'Solver name (`solver`) and the count of each status code (`status`).' },
        {
          name: 'QUBO-type',
          value: 'A link to the Compare Algorithms page, which analyses the model and its search.',
        },
        {
          name: 'Table',
          value:
            'Every numeric field of `details`: number of instances, min, mean, max. Unknown fields are listed too.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table (the field table). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots) when a chart is shown.',
        },
      ],
      representation: [
        'The content follows the keys found in `details`, not the algorithm id, so a new or modified algorithm still gets its fields shown.',
        'Branch and bound: nodes vary by more than three orders of magnitude (median 113.5, max 284 157 on instance 96), hence the log axis; the limit of 5 000 000 nodes is never reached in the reference runs.',
        'ILP: every reference instance ends with the solver’s “optimal” code (GLPK status 5 under Octave, HiGHS status 0 under Python), so all ILP results are proven.',
      ],
    },
    fr: {
      goal: 'Que rapporte cet algorithme sur son propre travail ? Chaque méthode enregistre des détails différents ; le widget montre ceux présents dans le fichier.',
      parameters: [
        {
          name: 'DP',
          value:
            'Nuage des cellules de table (`table_cells`) selon n × capacité, par famille. La table a n × (capacité + 1) cellules : chaque point est juste au-dessus de la droite y = x.',
        },
        {
          name: 'BnB',
          value:
            'Nuage des nœuds explorés (`nodes`) selon n, par famille, échelle log par défaut ; un avis dit si `node_limit_reached` s’est produit.',
        },
        { name: 'ILP', value: 'Nom du solveur (`solver`) et nombre de chaque code de statut (`status`).' },
        {
          name: 'Type QUBO',
          value: 'Un lien vers la page Comparer les algorithmes, qui analyse le modèle et sa recherche.',
        },
        {
          name: 'Tableau',
          value:
            'Chaque champ numérique de `details` : nombre d’instances, min, moyenne, max. Les champs inconnus sont aussi listés.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données (le tableau des champs). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots) quand un graphique est affiché.',
        },
      ],
      representation: [
        'Le contenu suit les clés trouvées dans `details`, pas l’identifiant de l’algorithme : un algorithme nouveau ou modifié voit quand même ses champs affichés.',
        'Branch and bound : les nœuds varient de plus de trois ordres de grandeur (médiane 113,5, max 284 157 sur l’instance 96), d’où l’axe log ; la limite de 5 000 000 nœuds n’est jamais atteinte dans les runs de référence.',
        'ILP : chaque instance de référence se termine avec le code « optimal » du solveur (statut GLPK 5 sous Octave, statut HiGHS 0 sous Python) : tous les résultats ILP sont prouvés.',
      ],
    },
  },
  'W-55': {
    en: {
      goal: 'On which instances does this algorithm struggle most? The ten worst instances, to open and inspect one by one.',
      parameters: [
        {
          name: 'Selection',
          value:
            'All instances sorted by `gap_percent` (largest first), ties broken by wall time (longest first); the first 10 are kept.',
        },
        {
          name: 'Columns',
          value: 'Instance (link to Instance detail), family, n, optimum, value found, gap, time.',
        },
        { name: 'Sorting', value: 'Click a column header to re-sort the ten rows.' },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table.' },
      ],
      representation: [
        'A ranked list, because the next step is to open the instance; a chart would add nothing to ten rows.',
        'Gap first, then time: for a heuristic the worst instances are the ones with the largest error; for an exact method every gap is 0 and the list becomes the slowest instances.',
        'Reading: for QUBO Octave, QUBO MATLAB and QUBO A10 the top three are strongly correlated instances 90 (4.80 %), 81 (3.90 %) and 69 (3.45 %); for branch and bound the list starts with instance 96.',
      ],
    },
    fr: {
      goal: 'Sur quelles instances cet algorithme peine-t-il le plus ? Les dix pires instances, à ouvrir et examiner une à une.',
      parameters: [
        {
          name: 'Sélection',
          value:
            'Toutes les instances triées par `gap_percent` (le plus grand d’abord), égalités départagées par le temps (le plus long d’abord) ; les 10 premières sont gardées.',
        },
        {
          name: 'Colonnes',
          value:
            'Instance (lien vers le Détail d’une instance), famille, n, optimum, valeur trouvée, écart, temps.',
        },
        { name: 'Tri', value: 'Cliquer sur un en-tête de colonne pour retrier les dix lignes.' },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX.' },
      ],
      representation: [
        'Une liste classée, car l’étape suivante est d’ouvrir l’instance ; un graphique n’apporterait rien à dix lignes.',
        'L’écart d’abord, puis le temps : pour une heuristique, les pires instances sont celles où l’erreur est la plus grande ; pour une méthode exacte, tous les écarts valent 0 et la liste devient celle des instances les plus lentes.',
        'Lecture : pour QUBO Octave, QUBO MATLAB et QUBO A10, les trois premières sont les instances fortement corrélées 90 (4,80 %), 81 (3,90 %) et 69 (3,45 %) ; pour le branch and bound, la liste commence par l’instance 96.',
      ],
    },
  },
};
