import type { DocTexts } from '../widgets';

export const INSTANCES: DocTexts = {
  'W-50': {
    en: {
      goal: 'Which instances to look at? The filters narrow the matrix (W-52) and the table (W-51) below, and each choice says beforehand how many instances it would leave.',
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
        'The size histogram shows where the heuristics fail. In the Python reference run, 1 instance per band of 4 sizes has a non-optimal result below 18 items, and 6 to 8 (of about 10) per band from 22 items up.',
        'Example: strongly correlated, 30 to 48 items, Some non-optimal leaves 16 instances, and “All optimal” reads 0: every large strongly correlated instance has a non-optimal result.',
      ],
    },
    fr: {
      goal: 'Quelles instances regarder ? Les filtres restreignent la matrice (W-52) et le tableau (W-51) ci-dessous, et chaque choix indique d’avance combien d’instances il laisserait.',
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
        'L’histogramme des tailles montre où les heuristiques échouent. Dans le run Python de référence, 1 instance par tranche de 4 tailles a un résultat non optimal sous 18 objets, et 6 à 8 (sur une dizaine) par tranche à partir de 22 objets.',
        'Exemple : fortement corrélées, 30 à 48 objets, Au moins un non optimal laisse 16 instances, et « Tous optimaux » affiche 0 : chaque grande instance fortement corrélée a un résultat non optimal.',
      ],
    },
  },
  'W-51': {
    en: {
      goal: 'The filtered instances with the result of every algorithm, to look up, sort and open an instance.',
      parameters: [
        {
          name: 'Rows',
          value:
            'One per instance kept by the filters (W-50), in file order; the id links to Instance detail.',
        },
        {
          name: 'Columns',
          value:
            'Instance, family, n, capacity, optimum, the gap of each algorithm, and the slowest algorithm with its time.',
        },
        {
          name: 'Sorting',
          value: 'Click a column header; click again to reverse. The table scrolls inside the card.',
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
            'Une par instance gardée par les filtres (W-50), dans l’ordre du fichier ; l’identifiant mène au Détail d’une instance.',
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
  'W-52': {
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
        'Reading on the gap: the three exact rows are uniformly light (gap 0), the two QUBO rows are identical, and their dark cells cluster on strongly correlated instances. On the time with its log scale, the QUBO rows are dark everywhere and branch and bound has a few dark cells.',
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
        'Lecture sur l’écart : les trois lignes exactes sont uniformément claires (écart 0), les deux lignes QUBO sont identiques et leurs cellules foncées se regroupent sur les instances fortement corrélées. Sur le temps, avec son échelle log, les lignes QUBO sont foncées partout et le branch and bound a quelques cellules foncées.',
      ],
    },
  },
};
