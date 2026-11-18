import type { DocTexts } from '../widgets';

export const INSTANCES: DocTexts = {
  'W-40': {
    en: {
      goal: 'Which instances to look at? The filters narrow the matrix (W-42) and the table (W-41) below to the instances of interest.',
      parameters: [
        { name: 'Family', value: 'All families, or one of them (its chip is shown next to the selector).' },
        {
          name: 'Items',
          value:
            '“Items from … to …”: a range of n, set to the smallest and largest n of the run when the page opens.',
        },
        {
          name: 'Non-optimal only',
          value:
            '“At least one non-optimal result”: keeps the instances where some algorithm has `is_optimal` false.',
        },
        { name: 'Instance id', value: 'Keeps the ids that contain the typed digits.' },
        { name: 'Count', value: 'The subtitle gives the number of instances shown out of the total.' },
        { name: 'Reset', value: 'The filters reset when the active run changes.' },
      ],
      representation: [
        'Filters in one row above both views, because the matrix and the table answer the same question at two levels of detail and should always show the same instances.',
        'The non-optimal filter isolates the instances that matter for the heuristics: 56 of the 100 reference instances, since every exact method is always optimal.',
        'A range on n instead of size classes, so any interval can be studied (for example the largest instances only).',
      ],
    },
    fr: {
      goal: 'Quelles instances regarder ? Les filtres restreignent la matrice (W-42) et le tableau (W-41) ci-dessous aux instances qui intéressent.',
      parameters: [
        {
          name: 'Famille',
          value: 'Toutes les familles, ou l’une d’elles (sa puce est affichée à côté du sélecteur).',
        },
        {
          name: 'Objets',
          value:
            '« Objets de … à … » : un intervalle de n, réglé sur le plus petit et le plus grand n du run à l’ouverture de la page.',
        },
        {
          name: 'Non optimaux seulement',
          value:
            '« Au moins un résultat non optimal » : garde les instances où un algorithme a `is_optimal` à faux.',
        },
        {
          name: 'Identifiant d’instance',
          value: 'Garde les identifiants qui contiennent les chiffres saisis.',
        },
        { name: 'Effectif', value: 'Le sous-titre donne le nombre d’instances affichées sur le total.' },
        { name: 'Réinitialisation', value: 'Les filtres se réinitialisent quand le run actif change.' },
      ],
      representation: [
        'Les filtres sur une ligne au-dessus des deux vues, car la matrice et le tableau répondent à la même question à deux niveaux de détail et doivent toujours montrer les mêmes instances.',
        'Le filtre des non optimaux isole les instances qui comptent pour les heuristiques : 56 des 100 instances de référence, puisque chaque méthode exacte est toujours optimale.',
        'Un intervalle de n plutôt que des classes de taille, pour étudier n’importe quelle plage (par exemple les plus grandes instances seulement).',
      ],
    },
  },
  'W-41': {
    en: {
      goal: 'The filtered instances with the result of every algorithm, to look up, sort and open an instance.',
      parameters: [
        {
          name: 'Rows',
          value:
            'One per instance kept by the filters (W-40), in file order; the id links to Instance detail.',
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
        { name: 'Exports', value: 'Actions menu → Export: CSV of the filtered table.' },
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
            'Une par instance gardée par les filtres (W-40), dans l’ordre du fichier ; l’identifiant mène au Détail d’une instance.',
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
        { name: 'Exports', value: 'Menu d’actions → Export : CSV du tableau filtré.' },
      ],
      representation: [
        'Un tableau, car on cherche ici une instance et un nombre exact ; la matrice au-dessus donne la vue d’ensemble.',
        'Une colonne d’écart par algorithme : trier dessus liste les instances les plus difficiles pour cet algorithme.',
        'L’algorithme le plus lent est nommé avec son temps, ce qui repère les cas où une méthode exacte devient coûteuse : sur l’instance 96, c’est le branch and bound dans les deux runs de référence.',
      ],
    },
  },
  'W-42': {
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
            'Actions menu → Data table: instance and the value of each algorithm. Export: CSV, SVG, PNG.',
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
            'Menu d’actions → Tableau des données : instance et valeur de chaque algorithme. Export : CSV, SVG, PNG.',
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
