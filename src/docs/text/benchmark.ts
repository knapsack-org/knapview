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
            'W-20 keeps every row and counts the algorithms hidden from the analysis pages in its header; the count links to W-14 on the Dataset page, where they are chosen.',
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
            'W-20 garde toutes ses lignes et compte dans son en-tête les algorithmes masqués des pages d’analyse ; le compte renvoie à W-14, sur la page Jeu de données, où ils se choisissent.',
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
      goal: 'Which instances did the run solve? The generator settings, with the seed, define the instance set: the same values give the same instances in both environments.',
      parameters: [
        {
          name: 'Content',
          value:
            '`instance_config` in one strip: `count`, `min_items` to `max_items`, `max_coefficient` and `capacity_ratio`, each with its bound; the `seed` under it.',
        },
      ],
      representation: [
        'One strip of four values reads at a glance; it is the Instances part of W-11 shown read-only, so a setting sits where it was set.',
        'Kept apart from the algorithm settings (W-41) because it describes the data, not the methods; the instance charts of W-60 to W-61 and the Instances pages read against it.',
      ],
    },
    fr: {
      goal: 'Quelles instances le run a-t-il résolues ? Les réglages du générateur, avec la graine, définissent le jeu d’instances : les mêmes valeurs donnent les mêmes instances dans les deux environnements.',
      parameters: [
        {
          name: 'Contenu',
          value:
            '`instance_config` sur une bande : `count`, `min_items` à `max_items`, `max_coefficient` et `capacity_ratio`, chacun avec sa borne ; la `seed` dessous.',
        },
      ],
      representation: [
        'Une bande de quatre valeurs se lit d’un coup d’œil ; c’est la partie Instances de W-11 en lecture seule : un réglage est là où il a été choisi.',
        'Séparé des réglages des algorithmes (W-41) car il décrit les données, pas les méthodes ; les graphiques d’instances de W-60 à W-61 et les pages Instances se lisent avec lui.',
      ],
    },
  },
  'W-22': {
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
        'The split by family is in W-60 and the weight/capacity check in W-61, both on the Instances, Correlation page, so this chart stays one-dimensional.',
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
        'La répartition par famille est dans W-60 et le contrôle poids/capacité dans W-61, sur la page Instances, Corrélation : ce graphique reste à une dimension.',
      ],
    },
  },
};
