import type { DocTexts } from '../widgets';

export const INSTANCES: DocTexts = {
  'W-62': {
    en: {
      goal: 'Which instances to look at? The filters narrow the matrix (W-64) and the table (W-63) below, and each choice says beforehand how many instances it would leave.',
      parameters: [
        {
          name: 'Family',
          value:
            'All, or one family (chip and name). Each choice shows how many instances it would leave with the other filters kept.',
        },
        {
          name: 'Items (n)',
          value:
            'Histogram of n in about 10 bands, from the smallest to the largest n of the run: light bars are all instances, dark bars those that pass the other filters; the chosen range is boxed. Two fields set the range, “from” and “to”.',
        },
        {
          name: 'Outcome',
          value:
            'All, Some non-optimal (some algorithm has `is_optimal` false) or All optimal, each with its count.',
        },
        { name: 'Instance id', value: 'Keeps the ids that contain the typed digits.' },
        {
          name: 'Active filters',
          value:
            'One removable tag per filter in use, “Clear all” when there are several, and the number of instances shown out of the total.',
        },
        { name: 'Reset', value: 'The filters reset when the active run changes.' },
      ],
      representation: [
        'Facets with counts instead of a row of inputs: the count says whether a choice is worth clicking, and a 0 says it would empty the views.',
        'The size histogram shows where the heuristics fail. In the reference runs, only instances 1 and 2 (10 items) have no non-optimal result: with Greedy and Ising in the run, every band is almost entirely non-optimal; leave them out in W-14 to see where the other heuristics fail.',
        'Example: strongly correlated, 30 to 48 items, Some non-optimal leaves 16 instances, and “All optimal” reads 0: every large strongly correlated instance has a non-optimal result.',
      ],
    },
    fr: {
      goal: 'Quelles instances regarder ? Les filtres restreignent la matrice (W-64) et le tableau (W-63) ci-dessous, et chaque choix indique d’avance combien d’instances il laisserait.',
      parameters: [
        {
          name: 'Famille',
          value:
            'Toutes, ou une famille (puce et nom). Chaque choix indique combien d’instances il laisserait, les autres filtres gardés.',
        },
        {
          name: 'Objets (n)',
          value:
            'Histogramme de n en une dizaine de tranches, du plus petit au plus grand n du run : barres claires pour toutes les instances, foncées pour celles qui passent les autres filtres ; l’intervalle choisi est encadré. Deux champs règlent l’intervalle, « de » et « jusqu’à ».',
        },
        {
          name: 'Résultat',
          value:
            'Toutes, Au moins un non optimal (un algorithme a `is_optimal` à faux) ou Tous optimaux, chacun avec son effectif.',
        },
        {
          name: 'Identifiant d’instance',
          value: 'Garde les identifiants qui contiennent les chiffres saisis.',
        },
        {
          name: 'Filtres actifs',
          value:
            'Une étiquette amovible par filtre utilisé, « Tout effacer » quand il y en a plusieurs, et le nombre d’instances affichées sur le total.',
        },
        { name: 'Réinitialisation', value: 'Les filtres se réinitialisent quand le run actif change.' },
      ],
      representation: [
        'Des facettes avec effectifs plutôt qu’une ligne de champs : l’effectif dit si un choix vaut le clic, et un 0 dit qu’il viderait les vues.',
        'L’histogramme des tailles montre où les heuristiques échouent. Dans les runs de référence, seules les instances 1 et 2 (10 objets) n’ont aucun résultat non optimal : avec Greedy et Ising dans le run, chaque tranche est presque entièrement non optimale ; les retirer dans W-14 montre où échouent les autres heuristiques.',
        'Exemple : fortement corrélées, 30 à 48 objets, Au moins un non optimal laisse 16 instances, et « Tous optimaux » affiche 0 : chaque grande instance fortement corrélée a un résultat non optimal.',
      ],
    },
  },
  'W-63': {
    en: {
      goal: 'The filtered instances with the result of every algorithm, to look up, sort and open an instance.',
      parameters: [
        {
          name: 'Rows',
          value:
            'One per instance kept by the filters (W-62), in file order; the id links to Instance detail.',
        },
        {
          name: 'Columns',
          value:
            'Instance, family, n, capacity, optimum, the gap of each algorithm, and the slowest algorithm with its time.',
        },
        {
          name: 'Sorting',
          value:
            'Click a column header; click again to reverse. 25 instances per page, in a box that scrolls inside the card.',
        },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table of the filtered rows.' },
      ],
      representation: [
        'A table, because a single instance and an exact number are what one looks for here; the matrix above gives the overview.',
        'One gap column per algorithm, so sorting on it lists the hardest instances for that algorithm.',
        'The slowest algorithm is named with its time, which finds the cases where an exact method becomes expensive: on instance 96 it is branch and bound in both reference runs.',
      ],
    },
    fr: {
      goal: 'Les instances filtrées avec le résultat de chaque algorithme, pour retrouver, trier et ouvrir une instance.',
      parameters: [
        {
          name: 'Lignes',
          value:
            'Une par instance gardée par les filtres (W-62), dans l’ordre du fichier ; l’identifiant mène au Détail d’une instance.',
        },
        {
          name: 'Colonnes',
          value:
            'Instance, famille, n, capacité, optimum, l’écart de chaque algorithme et l’algorithme le plus lent avec son temps.',
        },
        {
          name: 'Tri',
          value:
            'Cliquer sur un en-tête de colonne ; cliquer à nouveau pour inverser. Le tableau défile dans la carte.',
        },
        {
          name: 'Exports',
          value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX des lignes filtrées.',
        },
      ],
      representation: [
        'Un tableau, car on cherche ici une instance et un nombre exact ; la matrice au-dessus donne la vue d’ensemble.',
        'Une colonne d’écart par algorithme : trier dessus liste les instances les plus difficiles pour cet algorithme.',
        'L’algorithme le plus lent est nommé avec son temps, ce qui repère les cas où une méthode exacte devient coûteuse : sur l’instance 96, c’est le branch and bound dans les deux runs de référence.',
      ],
    },
  },
  'W-64': {
    en: {
      goal: 'Where, across all instances and algorithms, are the errors or the long times? The matrix shows every result at once so patterns stand out.',
      parameters: [
        {
          name: 'Chart type',
          value: 'Heatmap: one row per algorithm, one column per filtered instance (file order).',
        },
        {
          name: 'Metric',
          value: 'Gap to the optimum (default) or wall time, chosen with the Metric selector.',
        },
        {
          name: 'Colour scale',
          value:
            'One hue from light (smallest value) to dark (largest), between the smallest and largest value shown. Linear for the gap, logarithmic for the time. A legend gives both ends.',
        },
        { name: 'Missing values', value: 'Drawn in a neutral grey.' },
        {
          name: 'Interaction',
          value: 'Tooltip: instance, algorithm, value. Click a column to open the instance.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance and the value of each algorithm. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Hundreds of values on two categorical axes is a heatmap: colour packs one value into each cell, and rows and columns stay aligned for comparison.',
        'A single-hue ramp because the values are magnitudes with no midpoint; darker always means worse (larger gap or longer time).',
        'Reading on the gap: the three exact rows are uniformly light (gap 0), the QUBO Octave, QUBO MATLAB and QUBO A10 rows are identical with dark cells clustered on strongly correlated instances, and Ising is the darkest row. On the time with its log scale, the QUBO, SA and Ising rows are dark everywhere and branch and bound has a few dark cells.',
      ],
    },
    fr: {
      goal: 'Où sont, sur toutes les instances et tous les algorithmes, les erreurs ou les temps longs ? La matrice montre tous les résultats à la fois pour faire ressortir les motifs.',
      parameters: [
        {
          name: 'Type de graphique',
          value:
            'Carte de chaleur : une ligne par algorithme, une colonne par instance filtrée (ordre du fichier).',
        },
        {
          name: 'Métrique',
          value: 'Écart à l’optimum (par défaut) ou temps d’exécution, choisi avec le sélecteur Métrique.',
        },
        {
          name: 'Échelle de couleur',
          value:
            'Une teinte, du clair (plus petite valeur) au foncé (plus grande), entre la plus petite et la plus grande valeur affichées. Linéaire pour l’écart, logarithmique pour le temps. Une légende donne les deux bornes.',
        },
        { name: 'Valeurs manquantes', value: 'Dessinées en gris neutre.' },
        {
          name: 'Interaction',
          value: 'Infobulle : instance, algorithme, valeur. Cliquer sur une colonne ouvre l’instance.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance et valeur de chaque algorithme. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Des centaines de valeurs sur deux axes de catégories : une carte de chaleur. La couleur loge une valeur dans chaque cellule, et lignes et colonnes restent alignées pour comparer.',
        'Une rampe à une teinte car les valeurs sont des grandeurs sans point milieu ; plus foncé signifie toujours pire (écart plus grand ou temps plus long).',
        'Lecture sur l’écart : les trois lignes exactes sont uniformément claires (écart 0), les lignes QUBO Octave, QUBO MATLAB et QUBO A10 sont identiques, avec des cellules foncées regroupées sur les instances fortement corrélées, et Ising est la ligne la plus foncée. Sur le temps, avec son échelle log, les lignes QUBO, SA et Ising sont foncées partout et le branch and bound a quelques cellules foncées.',
      ],
    },
  },
  'W-60': {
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
        'Strongly correlated instances are the hard ones for the QUBO variants (7 / 33 optimal, see W-37 and W-82), so their share drives the overall optimal count.',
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
        'Les instances fortement corrélées sont les difficiles pour les variantes QUBO (7 / 33 optimales, voir W-37 et W-82) : leur part pèse sur le nombre global d’optimaux.',
      ],
    },
  },
  'W-61': {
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
