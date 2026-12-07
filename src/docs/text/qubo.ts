import type { DocTexts } from '../widgets';

export const QUBO: DocTexts = {
  'W-80': {
    en: {
      goal: 'Which of the two QUBO formulations gives better solutions? The verdict counts, instance by instance, which one has the smaller gap; the two columns give each variant’s key figures.',
      parameters: [
        {
          name: 'Variants',
          value:
            'Variant A and B from the selectors at the top of the page (by default `qubo_octave` and `qubo_matlab` when the file has them, otherwise the first two QUBO-type algorithms of the file).',
        },
        {
          name: 'Verdict',
          value:
            '“Same gap on all n instances”, “Each has the smaller gap on k of n instances” or “X has the smaller gap on k of n instances”, with the number of ties below. Two gaps count as equal within 1e-9.',
        },
        {
          name: 'Columns',
          value:
            'Per variant: instances with the smaller gap, mean gap, optimal count, median time (from `summary.algorithms`).',
        },
        { name: 'Layout', value: 'The two columns face each other; they stack on phones.' },
      ],
      representation: [
        'A sentence first, because the question has a one-line answer; the figures follow for the detail.',
        'Counting wins per instance is stricter than comparing means: two variants can have the same mean gap with different instances solved.',
        'Reading: in both reference runs `qubo_matlab` is still a copy of `qubo_octave`, so the verdict is “Same gap on all 100 instances” and both columns show 1.02 % and 44 / 100. This widget is meant for the day `qubo_matlab` hosts the MathWorks `knapsack2qubo` formulation.',
      ],
    },
    fr: {
      goal: 'Laquelle des deux formulations QUBO donne les meilleures solutions ? Le verdict compte, instance par instance, laquelle a le plus petit écart ; les deux colonnes donnent les chiffres clés de chaque variante.',
      parameters: [
        {
          name: 'Variantes',
          value:
            'Variantes A et B des sélecteurs en haut de la page (par défaut `qubo_octave` et `qubo_matlab` quand le fichier les contient, sinon les deux premiers algorithmes de type QUBO du fichier).',
        },
        {
          name: 'Verdict',
          value:
            '« Même écart sur les n instances », « Chacune a le plus petit écart sur k des n instances » ou « X a le plus petit écart sur k des n instances », avec le nombre d’égalités en dessous. Deux écarts sont égaux à 1e-9 près.',
        },
        {
          name: 'Colonnes',
          value:
            'Par variante : instances où son écart est le plus petit, écart moyen, nombre d’optimaux, temps médian (depuis `summary.algorithms`).',
        },
        { name: 'Disposition', value: 'Les deux colonnes se font face ; elles s’empilent sur téléphone.' },
      ],
      representation: [
        'Une phrase d’abord, car la question a une réponse en une ligne ; les chiffres suivent pour le détail.',
        'Compter les victoires par instance est plus strict que comparer des moyennes : deux variantes peuvent avoir le même écart moyen en résolvant des instances différentes.',
        'Lecture : dans les deux runs de référence, `qubo_matlab` est encore une copie de `qubo_octave` : le verdict est « Même écart sur les 100 instances » et les deux colonnes affichent 1,02 % et 44 / 100. Ce widget est fait pour le jour où `qubo_matlab` accueillera la formulation `knapsack2qubo` de MathWorks.',
      ],
    },
  },
  'W-81': {
    en: {
      goal: 'On which instances is one variant better than the other, and by how much? Each instance is placed by the gap of both variants.',
      parameters: [
        { name: 'Chart type', value: 'Scatter plot, one point per instance, with the diagonal y = x.' },
        { name: 'Axes', value: 'x: gap of variant A (%); y: gap of variant B (%); both linear from 0.' },
        {
          name: 'Reading',
          value: 'On the diagonal the gaps are equal; below it B is better, above it A is better.',
        },
        {
          name: 'Marks',
          value:
            'Family colour and shape, with a legend. Tooltip: instance, family, both gaps. Click a point to open the instance.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance, family, both gaps. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Two values of the same measure per instance is a scatter against the diagonal: the distance to the diagonal is the difference, and the side says who wins.',
        'Same scale on both axes, from 0, so that the diagonal is the line of equality.',
        'Reading: today all 100 points lie on the diagonal, from 0 to 4.80 %, because the two variants return the same solutions. Once `qubo_matlab` changes, points leaving the diagonal show where, and the family colours show for which kind of instance.',
      ],
    },
    fr: {
      goal: 'Sur quelles instances une variante fait-elle mieux que l’autre, et de combien ? Chaque instance est placée selon l’écart des deux variantes.',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Nuage de points, un point par instance, avec la diagonale y = x.',
        },
        {
          name: 'Axes',
          value:
            'x : écart de la variante A (%) ; y : écart de la variante B (%) ; tous deux linéaires depuis 0.',
        },
        {
          name: 'Lecture',
          value: 'Sur la diagonale, les écarts sont égaux ; en dessous B fait mieux, au-dessus A fait mieux.',
        },
        {
          name: 'Marques',
          value:
            'Couleur et forme de la famille, avec une légende. Infobulle : instance, famille, les deux écarts. Cliquer sur un point ouvre l’instance.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance, famille, les deux écarts. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Deux valeurs d’une même mesure par instance : un nuage face à la diagonale. La distance à la diagonale est la différence, et le côté dit qui gagne.',
        'Même échelle sur les deux axes, depuis 0, pour que la diagonale soit la ligne d’égalité.',
        'Lecture : aujourd’hui les 100 points sont sur la diagonale, de 0 à 4,80 %, car les deux variantes rendent les mêmes solutions. Quand `qubo_matlab` changera, les points qui quittent la diagonale montreront où, et les couleurs de famille pour quel type d’instance.',
      ],
    },
  },
  'W-82': {
    en: {
      goal: 'How does each QUBO variant’s mean gap depend on the family?',
      parameters: [
        { name: 'Chart type', value: 'Grouped vertical bars: one group per family, one bar per variant.' },
        {
          name: 'Bar height',
          value:
            'Mean `gap_percent` over the instances of the family, recomputed from `instances[]`; the value is printed on each bar.',
        },
        { name: 'y axis', value: 'Mean gap (%), linear from 0.' },
        { name: 'Colour', value: 'Variant colours, with a legend.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: family and the mean gap of each variant. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'A grouped bar chart puts the variants to compare next to each other within each family.',
        'Reading: 0.10 % on uncorrelated, 1.09 % on weakly and 1.91 % on strongly correlated instances, for both variants. Strongly correlated instances are the target for an improved formulation.',
        'Shown with a single variant too, when the file has only one QUBO-type algorithm.',
      ],
    },
    fr: {
      goal: 'Comment l’écart moyen de chaque variante QUBO dépend-il de la famille ?',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Barres verticales groupées : un groupe par famille, une barre par variante.',
        },
        {
          name: 'Hauteur des barres',
          value:
            'Moyenne de `gap_percent` sur les instances de la famille, recalculée depuis `instances[]` ; la valeur est écrite sur chaque barre.',
        },
        { name: 'Axe y', value: 'Écart moyen (%), linéaire depuis 0.' },
        { name: 'Couleur', value: 'Couleurs des variantes, avec une légende.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : famille et écart moyen de chaque variante. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Des barres groupées placent côte à côte les variantes à comparer dans chaque famille.',
        'Lecture : 0,10 % sur les instances non corrélées, 1,09 % sur les faiblement et 1,91 % sur les fortement corrélées, pour les deux variantes. Les instances fortement corrélées sont la cible d’une formulation améliorée.',
        'Affiché aussi avec une seule variante, quand le fichier n’a qu’un algorithme de type QUBO.',
      ],
    },
  },
  'W-83': {
    en: {
      goal: 'How big is each QUBO model? The number of binary variables is the size of the search space, and the slack bits are what the capacity constraint adds to it.',
      parameters: [
        { name: 'Chart type', value: 'Scatter plot, two points per instance and variant.' },
        { name: 'x axis', value: 'Items n, linear.' },
        { name: 'y axis', value: 'Binary variables, linear from 0.' },
        {
          name: 'Marks',
          value:
            'Filled: `variables` of the model; hollow: `slack_bits`. Variant colour, with a legend. Tooltip: instance, variant, n, value.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance, n, and variables and slack bits of each variant. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Model size against instance size is a scatter: the filled points show how the model grows with n, the hollow ones how much of it is overhead.',
        'Filled against hollow separates the two counts without a second colour, so the colour stays the variant’s.',
        'Reading: in the reference runs `variables` = n + `slack_bits` on every instance; the slack takes 8 to 11 bits (it grows with the logarithm of the capacity) and the models have 18 to 59 variables. Both variants overlap today; a formulation with fewer slack bits would show lower hollow points.',
      ],
    },
    fr: {
      goal: 'Quelle est la taille de chaque modèle QUBO ? Le nombre de variables binaires est la taille de l’espace de recherche, et les bits d’écart sont ce que la contrainte de capacité y ajoute.',
      parameters: [
        { name: 'Type de graphique', value: 'Nuage de points, deux points par instance et par variante.' },
        { name: 'Axe x', value: 'Objets n, linéaire.' },
        { name: 'Axe y', value: 'Variables binaires, linéaire depuis 0.' },
        {
          name: 'Marques',
          value:
            'Pleins : `variables` du modèle ; creux : `slack_bits`. Couleur de la variante, avec une légende. Infobulle : instance, variante, n, valeur.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance, n, et variables et bits d’écart de chaque variante. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'La taille du modèle selon la taille de l’instance : un nuage. Les points pleins montrent comment le modèle croît avec n, les creux quelle part en est du surcoût.',
        'Plein contre creux sépare les deux comptes sans seconde couleur : la couleur reste celle de la variante.',
        'Lecture : dans les runs de référence, `variables` = n + `slack_bits` sur chaque instance ; l’écart prend 8 à 11 bits (il croît avec le logarithme de la capacité) et les modèles ont 18 à 59 variables. Les deux variantes se superposent aujourd’hui ; une formulation avec moins de bits d’écart montrerait des points creux plus bas.',
      ],
    },
  },
  'W-84': {
    en: {
      goal: 'Where does a QUBO run spend its time: building the model, searching it, or decoding the answer?',
      parameters: [
        { name: 'Chart type', value: 'Stacked horizontal bars, one bar per variant.' },
        {
          name: 'Segments',
          value:
            'Median over the instances of `build_time_s`, `solve_time_s` and `decode_time_s` (each phase’s median, stacked).',
        },
        { name: 'Axis', value: 'Median time, linear.' },
        { name: 'Colour', value: 'One fixed colour per phase, with a legend.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: variant and the three medians (s). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Parts of a total per variant is a stacked bar; the phases keep their order from left to right.',
        'Linear axis on purpose: the point is the share of each phase, and a log axis would distort the segments.',
        'Reading: the search is almost all of the time. In the Python reference run the medians are 84 µs to build, 324 ms to solve and 64 µs to decode for `qubo_octave`; under Octave 1.9 ms, 263 ms and 1.0 ms. A new formulation pays off in the solve phase, not in the build.',
        'The segments are medians of each phase, so their sum is close to, but not exactly, the median total time.',
      ],
    },
    fr: {
      goal: 'Où une exécution QUBO passe-t-elle son temps : à construire le modèle, à le résoudre, ou à décoder la réponse ?',
      parameters: [
        { name: 'Type de graphique', value: 'Barres horizontales empilées, une barre par variante.' },
        {
          name: 'Segments',
          value:
            'Médiane sur les instances de `build_time_s`, `solve_time_s` et `decode_time_s` (médiane de chaque phase, empilée).',
        },
        { name: 'Axe', value: 'Temps médian, linéaire.' },
        { name: 'Couleur', value: 'Une couleur fixe par phase, avec une légende.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : variante et les trois médianes (s). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Les parts d’un total par variante : une barre empilée ; les phases gardent leur ordre de gauche à droite.',
        'Axe linéaire à dessein : il s’agit de la part de chaque phase, et un axe log déformerait les segments.',
        'Lecture : la recherche fait presque tout le temps. Dans le run Python de référence, les médianes sont de 84 µs pour construire, 324 ms pour résoudre et 64 µs pour décoder pour `qubo_octave` ; sous Octave 1,9 ms, 263 ms et 1,0 ms. Une nouvelle formulation se joue dans la phase de résolution, pas dans la construction.',
        'Les segments sont les médianes de chaque phase : leur somme est proche du temps total médian, sans lui être exactement égale.',
      ],
    },
  },
  'W-85': {
    en: {
      goal: 'How many tabu iterations does each QUBO variant need? Iterations measure the work of the search independently of the machine.',
      parameters: [
        { name: 'Chart type', value: 'Box plot with strip (same construction as W-34).' },
        { name: 'Values', value: '`details.iterations` per instance, one box per QUBO variant.' },
        { name: 'Axis', value: 'Log scale by default, linear from the Scale menu.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance and iterations of each variant. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Counts, unlike times, do not depend on the interpreter: the reference runs report the same values under Octave and Python, so this chart compares formulations, not machines.',
        'The box shows the spread over the instances; the dots show every instance.',
        'Reading: iterations go from 4 122 to 31 617 (median 14 508). Both variants are identical today.',
      ],
    },
    fr: {
      goal: 'Combien d’itérations tabou chaque variante QUBO demande-t-elle ? Les itérations mesurent le travail de la recherche indépendamment de la machine.',
      parameters: [
        { name: 'Type de graphique', value: 'Boîte à moustaches avec points (même construction que W-34).' },
        { name: 'Valeurs', value: '`details.iterations` par instance, une boîte par variante QUBO.' },
        { name: 'Axe', value: 'Échelle log par défaut, linéaire depuis le menu Échelle.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance et itérations de chaque variante. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Les comptes, contrairement aux temps, ne dépendent pas de l’interpréteur : les runs de référence donnent les mêmes valeurs sous Octave et Python, ce graphique compare donc des formulations, pas des machines.',
        'La boîte montre la dispersion sur les instances ; les points montrent chaque instance.',
        'Lecture : les itérations vont de 4 122 à 31 617 (médiane 14 508). Les deux variantes sont identiques aujourd’hui.',
      ],
    },
  },
  'W-86': {
    en: {
      goal: 'How many move evaluations does each QUBO variant make? Operations measure the work of the search independently of the machine; W-85 counts the iterations behind them.',
      parameters: [
        { name: 'Chart type', value: 'Box plot with strip (same construction as W-34).' },
        {
          name: 'Values',
          value: '`cost.operations` (move evaluations) per instance, one box per QUBO variant.',
        },
        { name: 'Axis', value: 'Log scale by default, linear from the Scale menu.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance and operations of each variant. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'A count like W-85, so it is the same under Octave and Python and compares formulations, not machines.',
        'Box plot and dots as in W-85, on their own axis because operations are about 28 times the iterations.',
        'Reading: move evaluations have a median of 405 870 and a maximum of 1 485 999. Both variants are identical today.',
      ],
    },
    fr: {
      goal: 'Combien d’évaluations de mouvement chaque variante QUBO fait-elle ? Les opérations mesurent le travail de la recherche indépendamment de la machine ; W-85 compte les itérations qui les produisent.',
      parameters: [
        { name: 'Type de graphique', value: 'Boîte à moustaches avec points (même construction que W-34).' },
        {
          name: 'Valeurs',
          value: '`cost.operations` (évaluations de mouvement) par instance, une boîte par variante QUBO.',
        },
        { name: 'Axe', value: 'Échelle log par défaut, linéaire depuis le menu Échelle.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance et opérations de chaque variante. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Un compte comme W-85 : identique sous Octave et Python, il compare des formulations, pas des machines.',
        'Boîte et points comme dans W-85, sur leur propre axe car les opérations valent environ 28 fois les itérations.',
        'Lecture : les évaluations de mouvement ont une médiane de 405 870 et un maximum de 1 485 999. Les deux variantes sont identiques aujourd’hui.',
      ],
    },
  },
  'W-87': {
    en: {
      goal: 'Does the QUBO search land on a valid solution by itself, or does the decoding have to repair it?',
      parameters: [
        { name: 'Chart type', value: 'Stacked horizontal bars, one bar per variant.' },
        {
          name: 'Segments',
          value:
            'Feasible without repair (`feasible_before_repair` true and not `repaired`), feasible after repair (`feasible_before_repair` false or `repaired` true), infeasible (final `feasible` false).',
        },
        { name: 'Axis', value: 'Number of instances, linear from 0.' },
        { name: 'Colour', value: 'One fixed colour per outcome, with a legend.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: variant and the three counts. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Parts of a fixed total per variant is a stacked bar, as in W-33.',
        'The penalty weight decides this balance: too small and the search prefers overweight solutions that need repair, too large and it stops exploring. The chart checks the automatic penalty.',
        'Reading: in both reference runs the raw solution is feasible on all 100 instances for both variants; nothing is repaired and nothing is infeasible.',
      ],
    },
    fr: {
      goal: 'La recherche QUBO tombe-t-elle d’elle-même sur une solution valide, ou le décodage doit-il la réparer ?',
      parameters: [
        { name: 'Type de graphique', value: 'Barres horizontales empilées, une barre par variante.' },
        {
          name: 'Segments',
          value:
            'Réalisable sans réparation (`feasible_before_repair` vrai et pas `repaired`), réalisable après réparation (`feasible_before_repair` faux ou `repaired` vrai), non réalisable (`feasible` final faux).',
        },
        { name: 'Axe', value: 'Nombre d’instances, linéaire depuis 0.' },
        { name: 'Couleur', value: 'Une couleur fixe par issue, avec une légende.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : variante et les trois effectifs. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Les parts d’un total fixe par variante : une barre empilée, comme dans W-33.',
        'Le poids de pénalité règle cet équilibre : trop faible, la recherche préfère des solutions trop lourdes à réparer ; trop fort, elle cesse d’explorer. Le graphique contrôle la pénalité automatique.',
        'Lecture : dans les deux runs de référence, la solution brute est réalisable sur les 100 instances pour les deux variantes ; rien n’est réparé et rien n’est non réalisable.',
      ],
    },
  },
  'W-88': {
    en: {
      goal: 'Does the QUBO model take more or less memory than the exact reference method? Each instance compares the model’s size with the working memory of the reference algorithm (`reference_algorithm`, DP).',
      parameters: [
        {
          name: 'Chart type',
          value: 'Scatter plot, one point per instance and variant, with the diagonal y = x.',
        },
        { name: 'x axis', value: 'Working memory of the reference algorithm, `cost.working_memory_bytes`.' },
        { name: 'y axis', value: 'QUBO model memory, `details.model_memory_bytes`.' },
        { name: 'Axes', value: 'Both log by default, linear from the Scale menu.' },
        {
          name: 'Marks',
          value: 'Variant colour (legend when there are two). Tooltip: instance, variant, both sizes.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance, reference memory and model memory of each variant (bytes). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Two sizes per instance against the diagonal, as in W-81: below the diagonal the QUBO model is smaller.',
        'Log-log because both sizes span an order of magnitude or more: DP’s table takes 17.7 kB to 495 kB in the Python reference run, the QUBO models 2.7 kB to 28.3 kB.',
        'Reading: all 100 points are below the diagonal: the QUBO model is always smaller than the DP table, whose size grows with n × capacity while the model grows with the square of the number of variables.',
      ],
    },
    fr: {
      goal: 'Le modèle QUBO prend-il plus ou moins de mémoire que la méthode exacte de référence ? Chaque instance compare la taille du modèle à la mémoire de travail de l’algorithme de référence (`reference_algorithm`, DP).',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Nuage de points, un point par instance et par variante, avec la diagonale y = x.',
        },
        {
          name: 'Axe x',
          value: 'Mémoire de travail de l’algorithme de référence, `cost.working_memory_bytes`.',
        },
        { name: 'Axe y', value: 'Mémoire du modèle QUBO, `details.model_memory_bytes`.' },
        { name: 'Axes', value: 'Tous deux en log par défaut, linéaires depuis le menu Échelle.' },
        {
          name: 'Marques',
          value:
            'Couleur de la variante (légende quand il y en a deux). Infobulle : instance, variante, les deux tailles.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance, mémoire de référence et mémoire du modèle de chaque variante (octets). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Deux tailles par instance face à la diagonale, comme dans W-81 : sous la diagonale, le modèle QUBO est plus petit.',
        'Log-log car les deux tailles couvrent un ordre de grandeur ou plus : la table de DP prend de 17,7 ko à 495 ko dans le run Python de référence, les modèles QUBO de 2,7 ko à 28,3 ko.',
        'Lecture : les 100 points sont sous la diagonale : le modèle QUBO est toujours plus petit que la table de DP, dont la taille croît avec n × capacité alors que le modèle croît avec le carré du nombre de variables.',
      ],
    },
  },
  'W-89': {
    en: {
      goal: 'What does each QUBO variant cost against each exact method, for what loss of quality?',
      parameters: [
        {
          name: 'Rows',
          value:
            'One per pair (QUBO variant, exact method); the exact methods are the algorithms with `exact` true.',
        },
        {
          name: 'Columns',
          value:
            'Mean gap and optimal count of the variant, median time of the variant and of the exact method, and the time ratio.',
        },
        {
          name: 'Time ratio',
          value:
            'Median over the instances of (variant time ÷ exact time) on the same instance; not the ratio of the two medians.',
        },
        { name: 'Sorting', value: 'Click a column header; click again to reverse.' },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table.' },
      ],
      representation: [
        'A table, because the answer is a few exact numbers per pair.',
        'The median of per-instance ratios compares the methods on the same instances, so an instance that is hard for both does not tilt the result.',
        'Reading, Python reference run: `qubo_octave` takes a median 538 times as long as DP, 272 times as long as branch and bound and 13.4 times as long as ILP (the slowest exact method in that run), for a mean gap of 1.02 %. Under Octave the ratios are 61.0, 22.9 and 69.7.',
      ],
    },
    fr: {
      goal: 'Que coûte chaque variante QUBO face à chaque méthode exacte, pour quelle perte de qualité ?',
      parameters: [
        {
          name: 'Lignes',
          value:
            'Une par paire (variante QUBO, méthode exacte) ; les méthodes exactes sont les algorithmes ayant `exact` à vrai.',
        },
        {
          name: 'Colonnes',
          value:
            'Écart moyen et nombre d’optimaux de la variante, temps médian de la variante et de la méthode exacte, et le rapport de temps.',
        },
        {
          name: 'Rapport de temps',
          value:
            'Médiane sur les instances de (temps de la variante ÷ temps exact) sur la même instance ; pas le rapport des deux médianes.',
        },
        { name: 'Tri', value: 'Cliquer sur un en-tête de colonne ; cliquer à nouveau pour inverser.' },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX.' },
      ],
      representation: [
        'Un tableau, car la réponse est quelques nombres exacts par paire.',
        'La médiane des rapports par instance compare les méthodes sur les mêmes instances : une instance difficile pour les deux ne fait pas pencher le résultat.',
        'Lecture, run Python de référence : `qubo_octave` met en médiane 538 fois plus longtemps que DP, 272 fois plus que le branch and bound et 13,4 fois plus que l’ILP (la méthode exacte la plus lente de ce run), pour un écart moyen de 1,02 %. Sous Octave, les rapports sont de 61,0, 22,9 et 69,7.',
      ],
    },
  },
};
