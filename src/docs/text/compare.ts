import type { DocTexts } from '../widgets';

export const COMPARE: DocTexts = {
  'W-90': {
    en: {
      goal: 'Did the MATLAB and Python runs solve the same problems with the same settings? Every comparison on this page assumes so; this widget checks it first.',
      parameters: [
        {
          name: 'Parameters',
          value:
            'Every leaf of `parameters` in either run, compared as text. `timing.trace_memory` is left out because it exists only in the Python project.',
        },
        {
          name: 'Instances',
          value: 'Same ids, and for each id the same `capacity`, `weights` and `values`.',
        },
        {
          name: 'Algorithms',
          value: 'A warning lists the algorithms present in one run only; the page compares the common ones.',
        },
        {
          name: 'Detail',
          value:
            'The parameter table, collapsed unless something differs: parameter, MATLAB value, Python value, same.',
        },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table of the parameters.' },
      ],
      representation: [
        'A checklist with green or red notices, because the answer is yes or no and a “no” must be impossible to miss.',
        'Reading: the reference runs have the same 62 parameters and the same 100 instances, so the differences found on this page come from the implementations and solvers, not from the inputs.',
      ],
    },
    fr: {
      goal: 'Les runs MATLAB et Python ont-ils résolu les mêmes problèmes avec les mêmes réglages ? Toutes les comparaisons de la page le supposent ; ce widget le vérifie d’abord.',
      parameters: [
        {
          name: 'Paramètres',
          value:
            'Chaque feuille de `parameters` des deux runs, comparée comme texte. `timing.trace_memory` est exclu car il n’existe que dans le projet Python.',
        },
        {
          name: 'Instances',
          value: 'Mêmes identifiants, et pour chacun les mêmes `capacity`, `weights` et `values`.',
        },
        {
          name: 'Algorithmes',
          value:
            'Un avertissement liste les algorithmes présents dans un seul run ; la page compare les communs.',
        },
        {
          name: 'Détail',
          value:
            'Le tableau des paramètres, replié sauf si quelque chose diffère : paramètre, valeur MATLAB, valeur Python, identique.',
        },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX des paramètres.' },
      ],
      representation: [
        'Une liste de contrôle avec des avis verts ou rouges, car la réponse est oui ou non et un « non » ne doit pas pouvoir passer inaperçu.',
        'Lecture : les runs de référence ont les mêmes 62 paramètres et les mêmes 100 instances : les différences trouvées sur cette page viennent des implémentations et des solveurs, pas des entrées.',
      ],
    },
  },
  'W-91': {
    en: {
      goal: 'Do the two projects find the same solutions? For each algorithm, how many instances give the same value and the same items.',
      parameters: [
        { name: 'Rows', value: 'One per algorithm common to both runs.' },
        {
          name: 'Columns',
          value:
            'Compared (instances present in both), identical (same `value` and same item set), same value with other items, different value.',
        },
        { name: 'Notice', value: 'Green when no value differs anywhere, red with the count otherwise.' },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table.' },
      ],
      representation: [
        'A table of counts, because there are three exclusive outcomes per algorithm and the numbers are what is checked.',
        '“Same value, other items” is kept apart from “different value”: an instance can have several optimal solutions, and two exact solvers may legitimately return different ones.',
        'Reading: the ten algorithms other than ILP are identical on all 100 instances; ILP is identical on 70 and returns other optimal items on 30 (GLPK against HiGHS); no value differs.',
      ],
    },
    fr: {
      goal: 'Les deux projets trouvent-ils les mêmes solutions ? Pour chaque algorithme, combien d’instances donnent la même valeur et les mêmes objets.',
      parameters: [
        { name: 'Lignes', value: 'Une par algorithme commun aux deux runs.' },
        {
          name: 'Colonnes',
          value:
            'Comparées (instances présentes dans les deux), identiques (même `value` et même ensemble d’objets), même valeur avec d’autres objets, valeur différente.',
        },
        { name: 'Avis', value: 'Vert quand aucune valeur ne diffère, rouge avec le nombre sinon.' },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX.' },
      ],
      representation: [
        'Un tableau d’effectifs, car il y a trois issues exclusives par algorithme et ce sont les nombres qu’on contrôle.',
        '« Même valeur, autres objets » est séparé de « valeur différente » : une instance peut avoir plusieurs solutions optimales, et deux solveurs exacts peuvent légitimement en rendre des différentes.',
        'Lecture : les dix algorithmes autres que l’ILP sont identiques sur les 100 instances ; l’ILP est identique sur 70 et rend d’autres objets optimaux sur 30 (GLPK contre HiGHS) ; aucune valeur ne diffère.',
      ],
    },
  },
  'W-92': {
    en: {
      goal: 'Which results differ between the two runs, exactly? The list behind the counts of W-91.',
      parameters: [
        { name: 'Rows', value: 'One per (instance, algorithm) whose value or item set differs.' },
        {
          name: 'Columns',
          value:
            'Instance, algorithm, kind of difference, value in each run, item set in each run (1-based).',
        },
        { name: 'Title', value: 'The number of differences.' },
        {
          name: 'Sorting',
          value: 'Click a column header (item sets are not sortable). The table scrolls inside the card.',
        },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table.' },
      ],
      representation: [
        'A list, because each difference is examined individually: comparing the item sets side by side shows that both reach the same value.',
        'Reading: the reference runs give 30 rows, all ILP, all “same value, other items”.',
      ],
    },
    fr: {
      goal: 'Quels résultats diffèrent entre les deux runs, exactement ? La liste derrière les effectifs de W-91.',
      parameters: [
        {
          name: 'Lignes',
          value: 'Une par (instance, algorithme) dont la valeur ou l’ensemble d’objets diffère.',
        },
        {
          name: 'Colonnes',
          value:
            'Instance, algorithme, type de différence, valeur dans chaque run, ensemble d’objets dans chaque run (numérotés à partir de 1).',
        },
        { name: 'Titre', value: 'Le nombre de différences.' },
        {
          name: 'Tri',
          value:
            'Cliquer sur un en-tête de colonne (les ensembles d’objets ne se trient pas). Le tableau défile dans la carte.',
        },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX.' },
      ],
      representation: [
        'Une liste, car chaque différence s’examine individuellement : comparer les ensembles d’objets côte à côte montre que les deux atteignent la même valeur.',
        'Lecture : les runs de référence donnent 30 lignes, toutes ILP, toutes « même valeur, autres objets ».',
      ],
    },
  },
  'W-93': {
    en: {
      goal: 'How much faster is one implementation than the other, algorithm by algorithm?',
      parameters: [
        { name: 'Chart type', value: 'Horizontal bars, one per common algorithm, from a baseline at 1.' },
        {
          name: 'Bar length',
          value:
            'Median wall time in the MATLAB run ÷ median wall time in the Python run, each median over the instances.',
        },
        {
          name: 'Axis',
          value:
            'Ratio. Log scale by default, linear from the Scale menu; the value is printed at the end of each bar.',
        },
        { name: 'Reading', value: 'Above 1 the MATLAB run is slower; below 1 it is faster.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: algorithm, both medians (s), ratio. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Bars from a baseline at 1 show the direction (slower or faster) and the size of the ratio at once.',
        'Log scale so that “twice as slow” and “twice as fast” are the same length on either side of 1.',
        'Reading: the Octave run is slower for Greedy (55.0), Ising (44.1), SA (22.8), BnB (9.47), FPTAS (8.71) and DP (7.40), and faster for ILP (0.15), where GLPK beats HiGHS on these instances, GA (0.63) and the three QUBO variants (0.83 to 0.87).',
      ],
    },
    fr: {
      goal: 'De combien une implémentation est-elle plus rapide que l’autre, algorithme par algorithme ?',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Barres horizontales, une par algorithme commun, depuis une ligne de base à 1.',
        },
        {
          name: 'Longueur des barres',
          value: 'Temps médian du run MATLAB ÷ temps médian du run Python, chaque médiane sur les instances.',
        },
        {
          name: 'Axe',
          value:
            'Rapport. Échelle log par défaut, linéaire depuis le menu Échelle ; la valeur est écrite au bout de chaque barre.',
        },
        {
          name: 'Lecture',
          value: 'Au-dessus de 1, le run MATLAB est plus lent ; en dessous, il est plus rapide.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : algorithme, les deux médianes (s), rapport. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Des barres depuis une base à 1 montrent à la fois le sens (plus lent ou plus rapide) et l’ampleur du rapport.',
        'Échelle log pour que « deux fois plus lent » et « deux fois plus rapide » aient la même longueur de part et d’autre de 1.',
        'Lecture : le run Octave est plus lent pour Greedy (55,0), Ising (44,1), SA (22,8), BnB (9,47), FPTAS (8,71) et DP (7,40), et plus rapide pour l’ILP (0,15), où GLPK devance HiGHS sur ces instances, le GA (0,63) et les trois variantes QUBO (0,83 à 0,87).',
      ],
    },
  },
  'W-94': {
    en: {
      goal: 'Is the speed difference between the two implementations the same on every instance, or does it depend on the instance?',
      parameters: [
        {
          name: 'Chart type',
          value: 'Scatter plot, one point per instance and common algorithm, with the diagonal y = x.',
        },
        {
          name: 'Axes',
          value:
            'x: wall time in the MATLAB run; y: wall time in the Python run. Both log by default, linear from the Scale menu.',
        },
        { name: 'Reading', value: 'Below the diagonal Python is faster; above it MATLAB is faster.' },
        {
          name: 'Marks',
          value: 'Algorithm colour and shape, with a legend. Tooltip: instance, algorithm, both times.',
        },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance, algorithm, both times (s). Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'Two times per instance against the diagonal; on log-log axes a constant speed ratio is a line parallel to the diagonal, so a cloud that bends shows a ratio that changes with the instance.',
        'Log-log because the times span from about 20 µs to 22 s across algorithms.',
        'Reading: DP, BnB, FPTAS, Greedy, SA and Ising form bands below the diagonal (Python faster); most ILP points sit above it (Octave with GLPK faster), except on 6 strongly correlated instances such as 96; GA and the three QUBO variants straddle it, Octave being faster on 85 and about 64 instances. Branch and bound’s slow strongly correlated instances stay in its band in both runs.',
      ],
    },
    fr: {
      goal: 'L’écart de vitesse entre les deux implémentations est-il le même sur chaque instance, ou dépend-il de l’instance ?',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Nuage de points, un point par instance et algorithme commun, avec la diagonale y = x.',
        },
        {
          name: 'Axes',
          value:
            'x : temps dans le run MATLAB ; y : temps dans le run Python. Tous deux en log par défaut, linéaires depuis le menu Échelle.',
        },
        {
          name: 'Lecture',
          value: 'Sous la diagonale, Python est plus rapide ; au-dessus, MATLAB est plus rapide.',
        },
        {
          name: 'Marques',
          value:
            'Couleur et forme de l’algorithme, avec une légende. Infobulle : instance, algorithme, les deux temps.',
        },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : instance, algorithme, les deux temps (s). Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Deux temps par instance face à la diagonale ; en log-log, un rapport de vitesse constant est une droite parallèle à la diagonale : un nuage qui s’incurve montre un rapport qui change avec l’instance.',
        'Log-log car les temps vont d’environ 20 µs à 22 s selon les algorithmes.',
        'Lecture : DP, BnB, FPTAS, Greedy, SA et Ising forment des bandes sous la diagonale (Python plus rapide) ; la plupart des points ILP sont au-dessus (Octave avec GLPK plus rapide), sauf sur 6 instances fortement corrélées comme la 96 ; le GA et les trois variantes QUBO sont de part et d’autre, Octave étant plus rapide sur 85 et environ 64 instances. Les instances fortement corrélées lentes du branch and bound restent dans sa bande dans les deux runs.',
      ],
    },
  },
  'W-95': {
    en: {
      goal: 'What differs between the two environments? Interpreter, solver and machine explain the speed differences of W-93 and W-94.',
      parameters: [
        {
          name: 'Table',
          value:
            'One column per run, headed by the interpreter logo, the name and `summary.total_time_seconds`. Minimal view (the default) is the header row only, with the interpreter name where it differs (GNU Octave); Advanced adds rows read across: interpreter and version, libraries, the creation date (and how long ago), `project`, `schema_version`, the ILP solver, the computer and process memory.',
        },
        { name: 'Exports', value: 'Actions menu → Export: CSV, Excel or LaTeX table.' },
      ],
      representation: [
        'The Environments part of W-11 shown read-only, as a table: each attribute sits on one row, so the two values to compare are side by side and each environment is named once.',
        'Reading: GNU Octave 11.3.0 with GLPK against Python 3.14.5 with SciPy’s `milp` (HiGHS); `numpy` and `scipy` exist only on the Python side. Total time: 1 168.2 s against 146.6 s.',
      ],
    },
    fr: {
      goal: 'Qu’est-ce qui diffère entre les deux environnements ? L’interpréteur, le solveur et la machine expliquent les écarts de vitesse de W-93 et W-94.',
      parameters: [
        {
          name: 'Tableau',
          value:
            'Une colonne par run, en tête le logo de l’interpréteur, le nom et `summary.total_time_seconds`. L’affichage minimal (par défaut) n’a que la ligne d’en-tête, avec le nom de l’interpréteur quand il diffère (GNU Octave) ; l’affichage avancé ajoute des lignes lues en travers : interpréteur et version, bibliothèques, la date de création (et il y a combien de temps), `project`, `schema_version`, le solveur ILP, la machine et la mémoire du processus.',
        },
        { name: 'Exports', value: 'Menu d’actions → Export : CSV, Excel ou tableau LaTeX.' },
      ],
      representation: [
        'La partie Environnements de W-11 en lecture seule, en tableau : chaque attribut tient sur une ligne, donc les deux valeurs à comparer sont côte à côte et chaque environnement n’est nommé qu’une fois.',
        'Lecture : GNU Octave 11.3.0 avec GLPK contre Python 3.14.5 avec `milp` de SciPy (HiGHS) ; `numpy` et `scipy` n’existent que côté Python. Temps total : 1 168,2 s contre 146,6 s.',
      ],
    },
  },
};
