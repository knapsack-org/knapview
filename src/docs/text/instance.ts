import type { DocTexts } from '../widgets';

export const INSTANCE: DocTexts = {
  'W-70': {
    en: {
      goal: 'Which instance is this, and how tight is it? The header gives the facts that frame every result below, and the way to the neighbouring instances.',
      parameters: [
        {
          name: 'Title',
          value:
            'Instance id. Choose another with the selector beside previous / next, or `?id=<id>` in the address.',
        },
        {
          name: 'Facts',
          value:
            'Family (chip and name), items n, capacity “of” the sum of the weights, optimum with the number of items it takes (`optimal_items`).',
        },
        { name: 'Navigation', value: 'Previous and next buttons, in file order, labelled with their ids.' },
        { name: 'Layout', value: 'One row of facts; a 2-column grid on phones.' },
      ],
      representation: [
        'A fact strip rather than a table: four values to read once, at the top, before the details.',
        'Capacity next to the total weight shows how tight the instance is. Example, instance 96: strongly correlated, 46 items, capacity 1 304 of 2 609, optimum 1 604 with 30 items.',
        'Previous / next lets one walk through the instances without going back to the list.',
      ],
    },
    fr: {
      goal: 'Quelle est cette instance, et à quel point est-elle serrée ? L’en-tête donne les informations qui cadrent tous les résultats en dessous, et le chemin vers les instances voisines.',
      parameters: [
        {
          name: 'Titre',
          value:
            'Identifiant de l’instance. En choisir une autre avec le sélecteur à côté de précédent / suivant, ou `?id=<id>` dans l’adresse.',
        },
        {
          name: 'Informations',
          value:
            'Famille (puce et nom), objets n, capacité « sur » la somme des poids, optimum avec le nombre d’objets qu’il prend (`optimal_items`).',
        },
        {
          name: 'Navigation',
          value: 'Boutons précédent et suivant, dans l’ordre du fichier, étiquetés par leur identifiant.',
        },
        { name: 'Disposition', value: 'Une ligne d’informations ; une grille à 2 colonnes sur téléphone.' },
      ],
      representation: [
        'Une bande d’informations plutôt qu’un tableau : quatre valeurs à lire une fois, en haut, avant les détails.',
        'La capacité à côté du poids total montre à quel point l’instance est serrée. Exemple, instance 96 : fortement corrélée, 46 objets, capacité 1 304 sur 2 609, optimum 1 604 avec 30 objets.',
        'Précédent / suivant permet de parcourir les instances sans revenir à la liste.',
      ],
    },
  },
  'W-71': {
    en: {
      goal: 'What do the items look like, and which ones does a solution take? Each item is a point; the items of the selected solution are filled.',
      parameters: [
        { name: 'Chart type', value: 'Scatter plot, one point per item.' },
        { name: 'Axes', value: 'x: weight; y: value; both linear from 0.' },
        {
          name: 'Solution',
          value:
            'The optimum (`optimal_items`, default) or one algorithm’s `items`, chosen with the Solution selector.',
        },
        {
          name: 'Marks',
          value:
            'Taken items are filled, in a darker grey for the optimum or in the algorithm’s colour; the others are hollow grey rings. Tooltip: item, weight, value, value/weight ratio, taken or not.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: item, weight, value, taken. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Weight and value are the two properties of an item, so they are the axes; the ratio value/weight is the slope from the origin, and good items sit high and to the left.',
        'Filled against hollow keeps every item visible while showing the selection, and works without colour.',
        'The family is visible in the shape of the cloud: on a strongly correlated instance every value is the weight + 10, so the items lie on one straight line and choosing among them is hard; on an uncorrelated instance they are scattered.',
        'Compare an algorithm with the optimum by switching the selector: on instance 96 QUBO reaches 1 584 instead of 1 604 with a different set of items.',
      ],
    },
    fr: {
      goal: 'À quoi ressemblent les objets, et lesquels une solution prend-elle ? Chaque objet est un point ; les objets de la solution choisie sont pleins.',
      parameters: [
        { name: 'Type de graphique', value: 'Nuage de points, un point par objet.' },
        { name: 'Axes', value: 'x : poids ; y : valeur ; tous deux linéaires depuis 0.' },
        {
          name: 'Solution',
          value:
            'L’optimum (`optimal_items`, par défaut) ou les `items` d’un algorithme, choisis avec le sélecteur Solution.',
        },
        {
          name: 'Marques',
          value:
            'Les objets pris sont pleins, en gris foncé pour l’optimum ou à la couleur de l’algorithme ; les autres sont des anneaux gris creux. Infobulle : objet, poids, valeur, rapport valeur/poids, pris ou non.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : objet, poids, valeur, pris. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Le poids et la valeur sont les deux propriétés d’un objet : ce sont les axes ; le rapport valeur/poids est la pente depuis l’origine, et les bons objets sont en haut à gauche.',
        'Plein contre creux garde chaque objet visible tout en montrant la sélection, et fonctionne sans la couleur.',
        'La famille se voit à la forme du nuage : sur une instance fortement corrélée, chaque valeur vaut le poids + 10, les objets sont sur une seule droite et choisir parmi eux est difficile ; sur une instance non corrélée, ils sont dispersés.',
        'Comparer un algorithme à l’optimum en changeant de sélection : sur l’instance 96, QUBO atteint 1 584 au lieu de 1 604 avec un autre ensemble d’objets.',
      ],
    },
  },
  'W-72': {
    en: {
      goal: 'Which items does each solution take, item by item? The matrix shows where the solutions agree with the optimum and where they differ.',
      parameters: [
        {
          name: 'Rows',
          value: 'One per item (1-based, as in the files): weight, value, value/weight ratio.',
        },
        { name: 'Columns', value: 'The optimum, then one column per algorithm; ● taken, · not taken.' },
        {
          name: 'Sorting',
          value:
            'Click a header: sort by ratio to see whether a solution takes the best items first, or by a solution to group its items.',
        },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table.' },
      ],
      representation: [
        'A table, because the question is exact membership item by item; W-71 gives the picture, this gives the list.',
        'Solutions as columns side by side make differences visible along a row: an item taken by the optimum and missed by QUBO stands out.',
        'Different item sets can have the same value: on 33 reference instances ILP takes other items than the stored optimum for the same value (see also W-91 on the Compare page).',
      ],
    },
    fr: {
      goal: 'Quels objets chaque solution prend-elle, objet par objet ? La matrice montre où les solutions rejoignent l’optimum et où elles s’en écartent.',
      parameters: [
        {
          name: 'Lignes',
          value:
            'Une par objet (numérotés à partir de 1, comme dans les fichiers) : poids, valeur, rapport valeur/poids.',
        },
        { name: 'Colonnes', value: 'L’optimum, puis une colonne par algorithme ; ● pris, · non pris.' },
        {
          name: 'Tri',
          value:
            'Cliquer sur un en-tête : trier par rapport pour voir si une solution prend d’abord les meilleurs objets, ou par une solution pour regrouper ses objets.',
        },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX.' },
      ],
      representation: [
        'Un tableau, car la question est l’appartenance exacte objet par objet ; W-71 donne l’image, celui-ci la liste.',
        'Les solutions en colonnes côte à côte rendent les différences visibles le long d’une ligne : un objet pris par l’optimum et manqué par QUBO ressort.',
        'Des ensembles d’objets différents peuvent avoir la même valeur : sur 33 instances de référence, l’ILP prend d’autres objets que l’optimum enregistré pour la même valeur (voir aussi W-91 sur la page Comparaison).',
      ],
    },
  },
  'W-73': {
    en: {
      goal: 'How much of the capacity does each solution fill? A solution far below the capacity left room for more value.',
      parameters: [
        { name: 'Chart type', value: 'Horizontal bars, one per algorithm.' },
        { name: 'Bar length', value: '100 × `weight` / `capacity` of the instance, in %.' },
        {
          name: 'Axis',
          value: 'Capacity used (%), linear from 0; the value is printed at the end of each bar.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: algorithm, weight, capacity, capacity used. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'One proportion per algorithm is a bar chart on a common scale.',
        'Above 100 % would mean an infeasible solution; none occurs in the reference runs.',
        'A full knapsack is not an optimal one: on instance 96 every algorithm, QUBO included, uses 1 304 of 1 304, yet QUBO’s value is 1.25 % below the optimum. Read this chart with W-74.',
      ],
    },
    fr: {
      goal: 'Quelle part de la capacité chaque solution remplit-elle ? Une solution bien en dessous de la capacité laissait de la place pour plus de valeur.',
      parameters: [
        { name: 'Type de graphique', value: 'Barres horizontales, une par algorithme.' },
        { name: 'Longueur des barres', value: '100 × `weight` / `capacity` de l’instance, en %.' },
        {
          name: 'Axe',
          value: 'Capacité utilisée (%), linéaire depuis 0 ; la valeur est écrite au bout de chaque barre.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : algorithme, poids, capacité, capacité utilisée. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Une proportion par algorithme : un diagramme en barres sur une échelle commune.',
        'Au-delà de 100 %, la solution serait non réalisable ; cela n’arrive pas dans les runs de référence.',
        'Un sac plein n’est pas un sac optimal : sur l’instance 96, chaque algorithme, QUBO compris, utilise 1 304 sur 1 304, et pourtant la valeur de QUBO est 1,25 % sous l’optimum. Lire ce graphique avec W-74.',
      ],
    },
  },
  'W-74': {
    en: {
      goal: 'What did every algorithm return on this instance, and at what cost? All per-instance results in one table.',
      parameters: [
        { name: 'Rows', value: 'One per algorithm.' },
        {
          name: 'Columns',
          value:
            'Value, gap, weight, feasible, optimal, proven, wall time, time relative to the reference algorithm (`reference_algorithm`, DP), working memory, operations with their unit.',
        },
        {
          name: 'Time ratio',
          value:
            'Recomputed from `cost.wall_time_s`; the `cost_ratio_vs_reference` field of the file is not used.',
        },
        { name: 'Sorting', value: 'Click a column header; click again to reverse.' },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table.' },
      ],
      representation: [
        'A table, because each row mixes measures of different kinds (yes/no, values, times, bytes).',
        'The time ratio to DP puts the times on one scale: on instance 96 under Python, branch and bound takes about 1 100 times as long as DP (2.10 s against 1.86 ms).',
        'The CPU ratios of the file are ignored because CPU time is often recorded as 0, which makes them meaningless.',
      ],
    },
    fr: {
      goal: 'Qu’a rendu chaque algorithme sur cette instance, et à quel coût ? Tous les résultats de l’instance dans un tableau.',
      parameters: [
        { name: 'Lignes', value: 'Une par algorithme.' },
        {
          name: 'Colonnes',
          value:
            'Valeur, écart, poids, réalisable, optimal, prouvé, temps, temps rapporté à l’algorithme de référence (`reference_algorithm`, DP), mémoire de travail, opérations avec leur unité.',
        },
        {
          name: 'Rapport de temps',
          value:
            'Recalculé depuis `cost.wall_time_s` ; le champ `cost_ratio_vs_reference` du fichier n’est pas utilisé.',
        },
        { name: 'Tri', value: 'Cliquer sur un en-tête de colonne ; cliquer à nouveau pour inverser.' },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX.' },
      ],
      representation: [
        'Un tableau, car chaque ligne mêle des mesures de natures différentes (oui/non, valeurs, temps, octets).',
        'Le rapport de temps à DP met les temps sur une même échelle : sur l’instance 96 sous Python, le branch and bound met environ 1 100 fois plus longtemps que DP (2,10 s contre 1,86 ms).',
        'Les rapports CPU du fichier sont ignorés car le temps CPU est souvent enregistré à 0, ce qui les rend sans signification.',
      ],
    },
  },
  'W-75': {
    en: {
      goal: 'How long did each algorithm take on this instance?',
      parameters: [
        { name: 'Chart type', value: 'Horizontal bars, one per algorithm, in file order.' },
        { name: 'Bar length', value: '`cost.wall_time_s` on this instance.' },
        {
          name: 'Axis',
          value:
            'Wall time. Log scale by default, linear from the Scale menu; the value is printed at the end of each bar.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: algorithm, time (s). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Same chart as the ranking W-32, for one instance instead of the median.',
        'Log scale because the times differ by orders of magnitude on one instance: on instance 96 under Octave, DP takes 7.8 ms and branch and bound 18.9 s.',
        'Comparing this chart with W-32 shows whether the instance is typical: on instance 96 under Octave branch and bound moves from third place to last.',
      ],
    },
    fr: {
      goal: 'Combien de temps chaque algorithme a-t-il mis sur cette instance ?',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Barres horizontales, une par algorithme, dans l’ordre du fichier.',
        },
        { name: 'Longueur des barres', value: '`cost.wall_time_s` sur cette instance.' },
        {
          name: 'Axe',
          value:
            'Temps d’exécution. Échelle log par défaut, linéaire depuis le menu Échelle ; la valeur est écrite au bout de chaque barre.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : algorithme, temps (s). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Même graphique que le classement W-32, pour une instance au lieu de la médiane.',
        'Échelle log car les temps diffèrent de plusieurs ordres de grandeur sur une même instance : sur l’instance 96 sous Octave, DP met 7,8 ms et le branch and bound 18,9 s.',
        'Comparer ce graphique à W-32 montre si l’instance est typique : sur l’instance 96 sous Octave, le branch and bound passe de la troisième place à la dernière.',
      ],
    },
  },
  'W-76': {
    en: {
      goal: 'What happened inside each algorithm on this instance? For QUBO-type algorithms the trace shows the model and the search; the other algorithms’ details are one click away.',
      parameters: [
        {
          name: 'QUBO trace',
          value:
            'One definition table per QUBO-type algorithm: `penalty`, `variables`, `slack_bits`, `model_memory_bytes`, `energy`, `iterations`, the raw solution (`raw_items`, `raw_value`, `raw_weight`), `feasible_before_repair`, `repaired`, and the build, solve and decode times.',
        },
        {
          name: 'Other algorithms',
          value:
            'Collapsed under “Details of the other algorithms”: `table_cells` (DP), `nodes` (BnB), `solver` and `status` (ILP).',
        },
        { name: 'Unknown fields', value: 'Every key of `details` is shown, known or not.' },
        {
          name: 'Exports',
          value: 'Actions menu → Export: CSV, Excel or LaTeX table (algorithm, field, value).',
        },
      ],
      representation: [
        'Definition tables, because these are heterogeneous fields of one run, read one by one.',
        'The raw solution next to the final one shows whether the repair step changed anything. On instance 96 under Python, QUBO has penalty 106, 57 variables (46 items + 11 slack bits), energy −1 584, and a raw solution that is already feasible: nothing was repaired.',
        'Showing unknown keys keeps the widget useful when `qubo_matlab` gains new fields.',
      ],
    },
    fr: {
      goal: 'Que s’est-il passé dans chaque algorithme sur cette instance ? Pour les algorithmes de type QUBO, la trace montre le modèle et la recherche ; les détails des autres algorithmes sont à un clic.',
      parameters: [
        {
          name: 'Trace QUBO',
          value:
            'Un tableau de définitions par algorithme de type QUBO : `penalty`, `variables`, `slack_bits`, `model_memory_bytes`, `energy`, `iterations`, la solution brute (`raw_items`, `raw_value`, `raw_weight`), `feasible_before_repair`, `repaired`, et les temps de construction, de résolution et de décodage.',
        },
        {
          name: 'Autres algorithmes',
          value:
            'Repliés sous « Détails des autres algorithmes » : `table_cells` (DP), `nodes` (BnB), `solver` et `status` (ILP).',
        },
        { name: 'Champs inconnus', value: 'Chaque clé de `details` est affichée, connue ou non.' },
        {
          name: 'Exports',
          value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX (algorithme, champ, valeur).',
        },
      ],
      representation: [
        'Des tableaux de définitions, car ce sont des champs hétérogènes d’une exécution, à lire un par un.',
        'La solution brute à côté de la solution finale montre si l’étape de réparation a changé quelque chose. Sur l’instance 96 sous Python, QUBO a une pénalité de 106, 57 variables (46 objets + 11 bits d’écart), une énergie de −1 584 et une solution brute déjà réalisable : rien n’a été réparé.',
        'Afficher les clés inconnues garde le widget utile quand `qubo_matlab` gagnera de nouveaux champs.',
      ],
    },
  },
};
