import type { DocTexts } from '../widgets';

export const SIMULATION: DocTexts = {
  'W-15': {
    en: {
      goal: 'How do run files get into a Knapview built without the server? The drop zone reads the JSON files written by the two benchmark projects and puts each one in the slot of its project. With the server, W-10 loads files instead and stores them on the server.',
      parameters: [
        {
          name: 'Input',
          value: 'One or two `.json` files, dropped on the zone or chosen with “Choose files…”.',
        },
        {
          name: 'Slot',
          value:
            'Decided by the `project` field: `knapsack-benchmark-matlab` → MATLAB, `knapsack-benchmark-python` → Python. Loading a project again replaces its run.',
        },
        {
          name: 'Validation',
          value:
            '`schema_version` must be 4 and every field must have its expected type. A file that fails is not loaded; each problem is listed with its JSON path.',
        },
        {
          name: 'Storage',
          value: 'Loaded runs are kept in this browser (IndexedDB) so a reload does not lose them.',
        },
        { name: 'Privacy', value: 'Files are read in the browser only; nothing is uploaded.' },
      ],
      representation: [
        'A drop zone with a button covers both habits: dragging from a file explorer and picking from a dialog.',
        'The slot is read from the file rather than chosen by hand, so a MATLAB run cannot end up in the Python slot.',
        'Errors name the JSON path (for example `$.instances[3].results.qubo`) so a broken file can be fixed or the benchmark re-run.',
      ],
    },
    fr: {
      goal: 'Comment les fichiers de run entrent-ils dans un Knapview construit sans le serveur ? La zone de dépôt lit les fichiers JSON écrits par les deux projets de benchmark et place chacun dans l’emplacement de son projet. Avec le serveur, W-10 charge les fichiers à sa place et les enregistre sur le serveur.',
      parameters: [
        {
          name: 'Entrée',
          value:
            'Un ou deux fichiers `.json`, déposés sur la zone ou choisis avec « Choisir des fichiers… ».',
        },
        {
          name: 'Emplacement',
          value:
            'Décidé par le champ `project` : `knapsack-benchmark-matlab` → MATLAB, `knapsack-benchmark-python` → Python. Recharger un projet remplace son run.',
        },
        {
          name: 'Validation',
          value:
            '`schema_version` doit valoir 4 et chaque champ doit avoir le type attendu. Un fichier en échec n’est pas chargé ; chaque problème est listé avec son chemin JSON.',
        },
        {
          name: 'Stockage',
          value:
            'Les runs chargés sont conservés dans ce navigateur (IndexedDB) : un rechargement ne les perd pas.',
        },
        {
          name: 'Confidentialité',
          value: 'Les fichiers sont lus dans le navigateur uniquement ; rien n’est envoyé.',
        },
      ],
      representation: [
        'Une zone de dépôt avec un bouton couvre les deux habitudes : glisser depuis l’explorateur de fichiers ou choisir dans une boîte de dialogue.',
        'L’emplacement est lu dans le fichier plutôt que choisi à la main : un run MATLAB ne peut pas finir dans l’emplacement Python.',
        'Les erreurs donnent le chemin JSON (par exemple `$.instances[3].results.qubo`) pour corriger le fichier ou relancer le benchmark.',
      ],
    },
  },
  'W-14': {
    en: {
      goal: 'Which dataset do the analysis pages use, and which of its algorithms do they show? The widget shows the active dataset in the layout of W-11: its instance settings, the environment the analysis pages use and the algorithms they show.',
      parameters: [
        {
          name: 'Instances',
          value:
            'Read only, the instances summary of W-11: the use case of the run (`server.request.use_case`; Custom for an uploaded or CLI file), then each value of `instance_config` and its `correlation` block (`count`, `min_items` to `max_items`, `max_coefficient`, `capacity_ratio`, `weak_noise_ratio`, `strong_offset_ratio`) on a scale of the run limits, with the band its use case allows and a lock on what it fixes; the `families` as chips in their rotation order (a run file without the block shows the defaults it was generated with); the `seed` under it, and the empty use-case animation block below.',
        },
        {
          name: 'Environments',
          value:
            'Select, one at a time: one table with a column per project of the active dataset (MATLAB, Python): those loaded from the same server run as the active one (two CLI files count as one dataset); a project with no run loaded, or loaded from another server run, has no column. Compare Environments is offered only when both columns are there, headed by a radio button, the interpreter logo, the name and `summary.total_time_seconds`. Minimal view (the default) is the header row only, with the interpreter name where it differs (GNU Octave); Advanced adds rows read across: interpreter and version, libraries, `created`, `project`, the file name, `schema_version`, the ILP solver, the computer and process memory. The chosen column (tinted) is the run the analysis pages use.',
        },
        {
          name: 'Algorithms',
          value:
            'Select: the cards of W-41 with a checkbox (Minimal view: checkbox and chip). Unchecked algorithms leave the Algorithms, Instances and Compare pages (both runs); W-20 keeps every row. The reference algorithm (`reference_algorithm`, `dp`) is always checked. The choice is remembered in this browser.',
        },
        {
          name: 'Empty',
          value: 'Without a loaded run, the widget says so and points to the Select page.',
        },
      ],
      representation: [
        'The same components as W-11 (the instances summary shown above its button), so a dataset reads the same way before its run (W-11) and after it (W-14).',
        'The reference runs read “GNU Octave 11.3.0”, 1 168.2 s and “Python 3.14.5”, 146.6 s: total times differ by interpreter, so they are shown as context, not as a result.',
        'The environment and the algorithm choices sit next to the instances they apply to, so the set of displayed results is read together with the run it comes from.',
      ],
    },
    fr: {
      goal: 'Quel jeu de données les pages d’analyse utilisent-elles, et lesquels de ses algorithmes montrent-elles ? Le widget montre le jeu de données actif dans la disposition de W-11 : les réglages des instances, l’environnement utilisé par les pages d’analyse et les algorithmes qu’elles affichent.',
      parameters: [
        {
          name: 'Instances',
          value:
            'En lecture seule, le résumé des instances de W-11 : le cas d’usage du run (`server.request.use_case` ; Personnalisé pour un fichier importé ou CLI), puis chaque valeur de `instance_config` et de son bloc `correlation` (`count`, `min_items` à `max_items`, `max_coefficient`, `capacity_ratio`, `weak_noise_ratio`, `strong_offset_ratio`) sur une échelle des limites du run, avec la plage que permet son cas d’usage et un cadenas sur ce qu’il fixe ; les `families` en puces dans leur ordre d’alternance (un fichier de run sans ce bloc affiche les valeurs par défaut avec lesquelles il a été généré) ; la `seed` dessous, et le bloc vide de l’animation du cas d’usage en bas.',
        },
        {
          name: 'Environnements',
          value:
            'Choix d’un seul : un tableau avec une colonne par projet du jeu de données actif (MATLAB, Python) : ceux chargés depuis le même run serveur que le run actif (deux fichiers CLI comptent comme un seul jeu) ; un projet sans run chargé, ou chargé depuis un autre run serveur, n’a pas de colonne. Comparer les environnements n’est proposé que quand les deux colonnes sont là, en tête un bouton radio, le logo de l’interpréteur, le nom et `summary.total_time_seconds`. L’affichage minimal (par défaut) n’a que la ligne d’en-tête, avec le nom de l’interpréteur quand il diffère (GNU Octave) ; l’affichage avancé ajoute des lignes lues en travers : interpréteur et version, bibliothèques, `created`, `project`, le nom du fichier, `schema_version`, le solveur ILP, la machine et la mémoire du processus. La colonne choisie (teintée) est le run utilisé par les pages d’analyse.',
        },
        {
          name: 'Algorithmes',
          value:
            'Choix : les cartes de W-41 avec une case (affichage minimal : case et puce). Les algorithmes décochés quittent les pages Algorithmes, Instances et Comparer (les deux runs) ; W-20 garde toutes ses lignes. L’algorithme de référence (`reference_algorithm`, `dp`) est toujours coché. Le choix est mémorisé dans ce navigateur.',
        },
        {
          name: 'Vide',
          value: 'Sans run chargé, le widget l’indique et renvoie vers la page Choisir.',
        },
      ],
      representation: [
        'Les mêmes composants que W-11 (le résumé des instances affiché au-dessus de son bouton) : un jeu de données se lit de la même façon avant son run (W-11) et après (W-14).',
        'Les runs de référence indiquent « GNU Octave 11.3.0 », 1 168,2 s et « Python 3.14.5 », 146,6 s : les temps totaux diffèrent selon l’interpréteur, ils sont donc donnés comme contexte, pas comme résultat.',
        'Les choix d’environnement et d’algorithmes sont à côté des instances auxquelles ils s’appliquent : les résultats affichés se lisent avec le run dont ils viennent.',
      ],
    },
  },
  'W-10': {
    en: {
      goal: 'Which datasets do I have, and which can I open? The table lists the simulations run on the server and the run files loaded from this computer, newest first, with the two showcase runs that everyone sees. Signed out (a guest), it lists only the showcase runs.',
      parameters: [
        {
          name: 'Columns',
          value:
            'Status (icon and word: succeeded, failed, cancelled; every unfinished status shows the running icon), source (Simulation with the play icon, or Uploaded with the load icon and the file name), created (date and how many days ago), environments as interpreter logos (GNU Octave for MATLAB, Python; the name on hover), number of instances, actions. The run open as the active dataset has the selected-row surface and bold text.',
        },
        {
          name: 'Load',
          value:
            'The load icon button above the table picks one or more `.json` run files. Each is checked here as in W-15 (`schema_version` 4, every field typed; problems listed with their JSON path), then stored on the server (`POST /runs/uploads`) as a succeeded run with a new id; the list reloads. The file must hold its instances (a file that still points at a server instance set is refused). It is not opened: use play on its row.',
        },
        {
          name: 'Accounts',
          value:
            'A guest (not signed in) sees the showcase runs (source Showcase, eye icon), read only, and can open or download them; the load button is off with “Sign in to upload run files”. A signed-in account without a type (viewer) cannot upload either. Showcase runs are never deleted from here.',
        },
        {
          name: 'Sorting',
          value: 'Every column but actions sorts on click; created, newest first, at start.',
        },
        {
          name: 'Filter',
          value:
            '“Hide failed and cancelled runs” leaves those runs out of the table; the number left out shows beside it. Unticked when the page opens.',
        },
        {
          name: 'Paging',
          value:
            'The 50 newest runs first; “Load older runs” adds the next 50 (`nextCursor` of `GET /runs`) while there are more.',
        },
        {
          name: 'Actions',
          value:
            'A run still going, or one that failed, has “Progress”, which opens it on the Create page (live state or error). A succeeded run has two icon buttons: play opens it as the active dataset (a filled check takes its place on the run already open), download saves its files (as in W-13).',
        },
      ],
      representation: [
        'The shared sortable table keeps the habits of the Instances page; dates are formatted in the interface language. Algorithms and phase times are left out to keep one short line per run.',
        'Opening a run fills the same slots as W-15, so every analysis page works on server runs and uploaded files without a change.',
        'Uploaded files sit in the same table as simulations, so one list holds every dataset; the Source column tells them apart and sorts them together.',
      ],
    },
    fr: {
      goal: 'Quels jeux de données ai-je, et lesquels puis-je ouvrir ? Le tableau liste les simulations lancées sur le serveur et les fichiers de run chargés depuis cet ordinateur, du plus récent au plus ancien, avec les deux runs de démonstration que tout le monde voit. Déconnecté (invité), il ne liste que les runs de démonstration.',
      parameters: [
        {
          name: 'Colonnes',
          value:
            'Statut (icône et mot : réussi, en échec, annulé ; tout statut non terminé a l’icône « en cours »), source (Simulation avec l’icône lecture, ou Importé avec l’icône de chargement et le nom du fichier), créé (date et il y a combien de jours), environnements en logos d’interpréteur (GNU Octave pour MATLAB, Python ; le nom au survol), nombre d’instances, actions. Le run ouvert comme jeu de données actif a le fond de ligne sélectionnée et un texte en gras.',
        },
        {
          name: 'Chargement',
          value:
            'Le bouton icône de chargement au-dessus du tableau choisit un ou plusieurs fichiers de run `.json`. Chacun est vérifié ici comme dans W-15 (`schema_version` 4, chaque champ typé ; problèmes listés avec leur chemin JSON), puis enregistré sur le serveur (`POST /runs/uploads`) comme run réussi avec un nouvel identifiant ; la liste se recharge. Le fichier doit contenir ses instances (un fichier qui renvoie encore à un jeu d’instances du serveur est refusé). Il n’est pas ouvert : utilisez lecture sur sa ligne.',
        },
        {
          name: 'Comptes',
          value:
            'Un invité (non connecté) voit les runs de démonstration (source Démonstration, icône œil), en lecture seule, et peut les ouvrir ou les télécharger ; le bouton de chargement est désactivé avec « Connectez-vous pour importer des fichiers de run ». Un compte connecté sans type (lecteur) ne peut pas importer non plus.',
        },
        {
          name: 'Tri',
          value:
            'Chaque colonne sauf actions se trie d’un clic ; au départ, par date de création, du plus récent au plus ancien.',
        },
        {
          name: 'Filtre',
          value:
            '« Masquer les runs en échec et annulés » retire ces runs du tableau ; le nombre retiré s’affiche à côté. Décoché à l’ouverture de la page.',
        },
        {
          name: 'Pagination',
          value:
            'Les 50 runs les plus récents d’abord ; « Charger les runs plus anciens » ajoute les 50 suivants (`nextCursor` de `GET /runs`) tant qu’il en reste.',
        },
        {
          name: 'Actions',
          value:
            'Un run en cours, ou en échec, a « Progression », qui l’ouvre sur la page Créer (état en direct ou erreur). Un run réussi a deux boutons icônes : lecture l’ouvre comme jeu de données actif (une coche pleine le remplace sur le run déjà ouvert), téléchargement enregistre ses fichiers (comme dans W-13).',
        },
      ],
      representation: [
        'Le tableau triable partagé reprend les habitudes de la page Instances ; les dates sont formatées dans la langue de l’interface. Algorithmes et durées des phases sont laissés de côté pour garder une ligne courte par run.',
        'Ouvrir un run remplit les mêmes emplacements que W-15 : toutes les pages d’analyse fonctionnent sur les runs serveur et les fichiers importés sans modification.',
        'Les fichiers importés sont dans le même tableau que les simulations, une seule liste pour tous les jeux de données ; la colonne Source les distingue et les trie ensemble.',
      ],
    },
  },
  'W-11': {
    en: {
      goal: 'What should the server run? The form builds a run request from the algorithm catalog of the server and starts the run in the chosen environments.',
      parameters: [
        {
          name: 'Use case',
          value:
            'Cards above the instance settings, one per use case: Cargo-ship loading (containers on a cargo ship, weakly correlated, 1 weight unit = 1 kg) and Custom (no use case, the default). Each card has an icon, the name, one line, the unit and the families it fixes; the chosen card’s story is below. Cutting stock is hidden for now (runs that used it still read with its name). Picking one fills in its preset; it fixes some settings (a lock, no slider) and limits others to a range (the slider then runs from the range’s minimum to its maximum, the range as caption); a status line says what it changed. The request carries `use_case`, and the server rejects values outside its rules at their field. An empty block at the bottom of the instances will hold an animation of the use case.',
        },
        {
          name: 'Instances',
          value:
            'The generator settings in two blocks: Run (the number of simulations) and Each simulation (items, max coefficient, capacity ratio, families); the server draws the `seed` of each run; each value is typed in place, with a slider under it that runs over the run limits, or over the use case range when there is one. Defaults: 100 instances of 10 to 48 items, the three families, both ratios 0.1. Each setting below.',
        },
        {
          name: 'Number of simulations',
          value:
            '`count`, 1 to 100: how many simulations (instances) the run generates. Every algorithm solves each of them.',
        },
        {
          name: 'Number of items per simulation',
          value:
            '`min_items` < `max_items`, 1 to 200, on one track with two handles that cannot cross: the number of items of the first and of the last instance; sizes grow linearly in between, so later instances are bigger.',
        },
        {
          name: 'Max coefficient',
          value:
            '`max_coefficient`, 1 to 1000: the largest weight. Weights are drawn uniformly from 1 to this value, and values follow from the family. A larger value makes capacities larger, so `dp` (whose cost is items × capacity) gets slower.',
        },
        {
          name: 'Capacity ratio',
          value:
            '`capacity_ratio`, strictly between 0 and 1: the knapsack capacity as a share of the total weight of the instance (capacity = ⌊ratio × Σ weights⌋). 0.5 means about half the items fit. Under it, Capacity gives the expected range for the fewest and the most items (ratio × items × mean weight, the mean weight being (1 + `max_coefficient`) / 2), in tonnes for Cargo-ship loading and without a unit for Custom.',
        },
        {
          name: 'Families',
          value:
            '`families`, at least one: how an item’s value relates to its weight. Uncorrelated: value drawn on its own, 1 to `max_coefficient`. Weakly correlated: value = weight plus a small random noise. Strongly correlated: value = weight plus a fixed offset (the hardest for branch and bound). Instances take the checked families in turn, in the order shown. One card per family, with a checkbox (locked when the use case fixes the families) and a line on what it does; the weakly and strongly correlated cards hold their ratio.',
        },
        {
          name: 'Weak noise ratio',
          value:
            'In the Weakly correlated card, usable only while that family is checked. `weak_noise_ratio`, 0 to 1: for weakly correlated instances, the noise is drawn from −a to a with a = ⌊ratio × `max_coefficient`⌋. 0 gives value = weight.',
        },
        {
          name: 'Strong offset ratio',
          value:
            'In the Strongly correlated card, usable only while that family is checked. `strong_offset_ratio`, 0 to 1: for strongly correlated instances, every value is its weight plus ⌊ratio × `max_coefficient`⌋.',
        },
        {
          name: 'Environments',
          value:
            'One table with a column per environment of the catalog, checked in its header to run it (at least one); the header has the interpreter logo and the name. The Environment button in the first cell (chevron down) shows only the header row, with the interpreter name where it differs (GNU Octave), in a table as narrow as its content; opened (chevron up) it adds rows read across: interpreter and version, libraries such as `numpy` and `scipy`, the date of the active dataset of that environment, the ILP solver and the computer. On the live site the Computer row is a list per environment: `c7g.xlarge` on Spot (the default), on-demand, or a larger `c7g.2xlarge` / `c7g.4xlarge` on Spot; Spot still falls back to on-demand when it has no capacity. Checked columns are tinted. The worker image sets the other attributes.',
        },
        {
          name: 'Algorithms',
          value:
            'Every algorithm of `GET /algorithms`; the reference `dp` is always run. Minimal view (the default): a checkbox and the chip. Advanced view: one card per algorithm with its top-level numeric and boolean settings as `key value`; Edit opens them in the card, a setting with both bounds (`repeats`: 1 to 5) gets a slider, and a changed setting offers its default back.',
        },
        {
          name: 'Account',
          value:
            'Only an administrator, premium or pro account runs (a guest is asked to sign in, a viewer is told why not). The account caps the sliders (pro: at most 50 instances and 100 items) and leaves out what it may not run (pro: Python only, without `ising` and `qc`), said in a note above the form. A line beside Run gives its cost, instances × environments credits, and what is left this week (renewed Monday 00:00 UTC); Run is off when the cost is higher. Administrators have unlimited credits. A failed run gives its credits back.',
        },
        {
          name: 'One run at a time',
          value:
            'A user has at most one simulation queued or running. While it is, the form is read only (its values stay visible) and the server answers a second start with 409 `run-in-progress`; opening the page shows that run in W-12. The form unlocks when the run ends.',
        },
        {
          name: 'Request',
          value:
            'Only settings changed from their defaults are sent (`algorithm_config`); the server validates the request again and answers with problem details on an error. Above Start the run, the instances summary shows the settings as they will run (the same component as W-14).',
        },
      ],
      representation: [
        'The fields come from the catalog, so a new algorithm or setting appears without a Knapview change.',
        'The same components show the settings of a run in W-14 (the instances summary, and select), W-41 and W-95, so a value reads the same way before and after the run.',
        'Each error is shown under its field before anything is sent, with the bound that was broken; server errors (queue full, runs disabled) are shown above the button.',
      ],
    },
    fr: {
      goal: 'Que doit exécuter le serveur ? Le formulaire construit une requête de run à partir du catalogue d’algorithmes du serveur et lance le run dans les environnements choisis.',
      parameters: [
        {
          name: 'Cas d’usage',
          value:
            'Des cartes au-dessus des réglages des instances, une par cas d’usage : Chargement de porte-conteneurs (des conteneurs sur un navire, faiblement corrélés, 1 unité de poids = 1 kg) et Personnalisé (aucun cas d’usage, par défaut). Chaque carte porte une icône, le nom, une ligne, l’unité et les familles qu’elle fixe ; l’histoire de la carte choisie est dessous. La découpe de barres est masquée pour l’instant (les runs qui l’ont utilisée gardent son nom). En choisir un remplit ses valeurs prédéfinies ; il fixe certains réglages (un cadenas, pas de curseur) et en limite d’autres à une plage (le curseur va alors du minimum au maximum de la plage, la plage en légende) ; une ligne d’état dit ce qu’il a changé. La requête porte `use_case`, et le serveur refuse les valeurs hors de ses règles, à leur champ. Un bloc vide en bas des instances accueillera une animation du cas d’usage.',
        },
        {
          name: 'Instances',
          value:
            'Les réglages du générateur en deux blocs : Run (le nombre de simulations) et Chaque simulation (objets, coefficient max, ratio de capacité, familles) ; le serveur tire la `seed` de chaque run ; chaque valeur se saisit sur place, avec un curseur dessous qui couvre les limites du run, ou la plage du cas d’usage s’il y en a une. Par défaut : 100 instances de 10 à 48 objets, les trois familles, les deux ratios à 0,1. Chaque réglage ci-dessous.',
        },
        {
          name: 'Nombre de simulations',
          value:
            '`count`, 1 à 100 : combien de simulations (instances) le run génère. Chaque algorithme les résout toutes.',
        },
        {
          name: 'Nombre d’objets par simulation',
          value:
            '`min_items` < `max_items`, 1 à 200, sur une piste à deux poignées qui ne peuvent pas se croiser : le nombre d’objets de la première et de la dernière instance ; la taille croît linéairement entre les deux, les dernières instances sont donc les plus grandes.',
        },
        {
          name: 'Coefficient max',
          value:
            '`max_coefficient`, 1 à 1000 : le poids le plus grand. Les poids sont tirés uniformément de 1 à cette valeur, et les valeurs en découlent selon la famille. Une valeur plus grande donne des capacités plus grandes, donc un `dp` (dont le coût est objets × capacité) plus lent.',
        },
        {
          name: 'Ratio de capacité',
          value:
            '`capacity_ratio`, strictement entre 0 et 1 : la capacité du sac en part du poids total de l’instance (capacité = ⌊ratio × Σ poids⌋). 0,5 signifie qu’environ la moitié des objets tient. Dessous, Capacité donne la plage attendue pour le moins et le plus d’objets (ratio × objets × poids moyen, le poids moyen étant (1 + `max_coefficient`) / 2), en tonnes pour le chargement de porte-conteneurs et sans unité pour Personnalisé.',
        },
        {
          name: 'Familles',
          value:
            '`families`, au moins une : le lien entre la valeur d’un objet et son poids. Non corrélée : valeur tirée seule, de 1 à `max_coefficient`. Faiblement corrélée : valeur = poids plus un petit bruit aléatoire. Fortement corrélée : valeur = poids plus un décalage fixe (la plus difficile pour le branch and bound). Les instances prennent les familles cochées à tour de rôle, dans l’ordre affiché. Une carte par famille, avec une case (verrouillée quand le cas d’usage fixe les familles) et une ligne sur son effet ; les cartes faiblement et fortement corrélées portent leur ratio.',
        },
        {
          name: 'Ratio du bruit faible',
          value:
            'Dans la carte Faiblement corrélée, utilisable seulement quand cette famille est cochée. `weak_noise_ratio`, 0 à 1 : pour les instances faiblement corrélées, le bruit est tiré de −a à a avec a = ⌊ratio × `max_coefficient`⌋. 0 donne valeur = poids.',
        },
        {
          name: 'Ratio du décalage fort',
          value:
            'Dans la carte Fortement corrélée, utilisable seulement quand cette famille est cochée. `strong_offset_ratio`, 0 à 1 : pour les instances fortement corrélées, chaque valeur vaut son poids plus ⌊ratio × `max_coefficient`⌋.',
        },
        {
          name: 'Environnements',
          value:
            'Un tableau avec une colonne par environnement du catalogue, cochée dans son en-tête pour l’exécuter (au moins un) ; l’en-tête porte le logo de l’interpréteur et le nom. Le bouton Environnement de la première cellule (chevron vers le bas) n’affiche que la ligne d’en-tête, avec le nom de l’interpréteur quand il diffère (GNU Octave), dans un tableau aussi étroit que son contenu ; ouvert (chevron vers le haut), il ajoute des lignes lues en travers : interpréteur et version, bibliothèques comme `numpy` et `scipy`, la date du jeu de données actif de cet environnement, le solveur ILP et la machine. Sur le site en ligne, la ligne Machine est une liste par environnement : `c7g.xlarge` en Spot (par défaut), à la demande, ou un `c7g.2xlarge` / `c7g.4xlarge` plus grand en Spot ; le Spot repasse à la demande quand il n’a pas de capacité. Les colonnes cochées sont teintées. L’image du worker fixe les autres attributs.',
        },
        {
          name: 'Algorithmes',
          value:
            'Chaque algorithme de `GET /algorithms` ; la référence `dp` est toujours exécutée. Affichage minimal (par défaut) : une case et la puce. Affichage avancé : une carte par algorithme avec ses réglages numériques et booléens de premier niveau en `clé valeur` ; Modifier les ouvre dans la carte, un réglage aux deux bornes connues (`repeats` : 1 à 5) a un curseur, et un réglage modifié propose sa valeur par défaut.',
        },
        {
          name: 'Compte',
          value:
            'Seul un compte administrateur, premium ou pro lance des runs (un invité est invité à se connecter, un lecteur apprend pourquoi non). Le compte plafonne les curseurs (pro : au plus 50 instances et 100 objets) et retire ce qu’il ne peut pas lancer (pro : Python uniquement, sans `ising` ni `qc`), indiqué dans une note au-dessus du formulaire. Une ligne à côté de Lancer donne son coût, instances × environnements crédits, et ce qu’il reste cette semaine (renouvelés le lundi à 00:00 UTC) ; Lancer est désactivé si le coût dépasse. Les administrateurs ont des crédits illimités. Un run en échec rend ses crédits.',
        },
        {
          name: 'Un run à la fois',
          value:
            'Un utilisateur a au plus une simulation en file ou en cours. Pendant ce temps, le formulaire est en lecture seule (ses valeurs restent visibles) et le serveur répond à un second lancement par 409 `run-in-progress` ; ouvrir la page affiche ce run dans W-12. Le formulaire se débloque quand le run se termine.',
        },
        {
          name: 'Requête',
          value:
            'Seuls les réglages modifiés sont envoyés (`algorithm_config`) ; le serveur valide à nouveau la requête et répond par des « problem details » en cas d’erreur. Au-dessus de Lancer le run, le résumé des instances montre les réglages tels qu’ils vont tourner (le même composant que W-14).',
        },
      ],
      representation: [
        'Les champs viennent du catalogue : un nouvel algorithme ou réglage apparaît sans modifier Knapview.',
        'Les mêmes composants montrent les réglages d’un run dans W-14 (le résumé des instances, et choix), W-41 et W-95 : une valeur se lit de la même façon avant et après le run.',
        'Chaque erreur s’affiche sous son champ avant tout envoi, avec la borne dépassée ; les erreurs du serveur (file pleine, runs désactivés) s’affichent au-dessus du bouton.',
      ],
    },
  },
  'W-12': {
    en: {
      goal: 'How far has the run got, and when will it end? The card follows the run live and lets it be cancelled.',
      parameters: [
        {
          name: 'Start',
          value: 'After Start the run in W-11, the page scrolls to this card.',
        },
        {
          name: 'Status',
          value:
            'The run `status`: queued, preparing, starting, running, formatting, then succeeded, failed or cancelled (with the error message).',
        },
        {
          name: 'Phases',
          value:
            'Queue, instances, machine start, execution, result files, each with its duration (`phases`); the running phase is marked.',
        },
        {
          name: 'Per environment',
          value:
            'Machine state, `instancesDone` / `instancesTotal` with a bar, the current algorithm as a chip, the estimated time left (`etaSeconds`), the machine type and market, the number of processes.',
        },
        {
          name: 'Updates',
          value:
            'Server-sent events (`GET /runs/{id}/events`), reconnecting with `Last-Event-ID`; the stream ends with the run. After 3 failed connections it falls back to polling `GET /runs/{id}` every 2 s with `If-None-Match`.',
        },
      ],
      representation: [
        'A phase timeline answers “where is it?” at a glance; the per-environment blocks answer “how much is left?” because the two environments run in parallel at very different speeds.',
        'The time left is the server’s estimate (mean instance time × remaining instances / processes), so it is labelled an estimate.',
      ],
    },
    fr: {
      goal: 'Où en est le run, et quand finira-t-il ? La carte suit le run en direct et permet de l’annuler.',
      parameters: [
        {
          name: 'Lancement',
          value: 'Après Lancer le run dans W-11, la page défile jusqu’à cette carte.',
        },
        {
          name: 'Statut',
          value:
            'Le `status` du run : en file d’attente, préparation, démarrage, en cours, écriture des résultats, puis réussi, échec ou annulé (avec le message d’erreur).',
        },
        {
          name: 'Phases',
          value:
            'File d’attente, instances, démarrage machine, exécution, fichiers de résultat, chacune avec sa durée (`phases`) ; la phase en cours est marquée.',
        },
        {
          name: 'Par environnement',
          value:
            'État de la machine, `instancesDone` / `instancesTotal` avec une barre, l’algorithme en cours en puce, le temps restant estimé (`etaSeconds`), le type et le marché de la machine, le nombre de processus.',
        },
        {
          name: 'Mises à jour',
          value:
            'Événements serveur (`GET /runs/{id}/events`), reconnexion avec `Last-Event-ID` ; le flux se termine avec le run. Après 3 connexions en échec, la carte interroge `GET /runs/{id}` toutes les 2 s avec `If-None-Match`.',
        },
      ],
      representation: [
        'Une frise des phases répond d’un coup d’œil à « où en est-il ? » ; les blocs par environnement répondent à « combien reste-t-il ? », car les deux environnements tournent en parallèle à des vitesses très différentes.',
        'Le temps restant est l’estimation du serveur (temps moyen par instance × instances restantes / processus) : il est donc présenté comme une estimation.',
      ],
    },
  },
  'W-13': {
    en: {
      goal: 'How do I look at the result? Once the run has succeeded, it can be made the active dataset or its files downloaded.',
      parameters: [
        {
          name: 'Make active',
          value:
            'Loads the run file of each environment into its slot (MATLAB, Python) and makes the run the active dataset (the active environment stays when the run has it); the page stays here and the button then reads Active.',
        },
        {
          name: 'Download',
          value:
            'One `run-<id>-<env>.json` per environment, schema 4, with the weights and values of the instances joined in from `instances.json.gz`.',
        },
      ],
      representation: [
        'The server stores the instances once per run (`instance_set`); joining them in the browser gives files that load and analyse exactly like a CLI run.',
      ],
    },
    fr: {
      goal: 'Comment consulter le résultat ? Une fois le run réussi, il peut devenir le jeu de données actif ou ses fichiers peuvent être téléchargés.',
      parameters: [
        {
          name: 'Rendre actif',
          value:
            'Charge le fichier de run de chaque environnement dans son emplacement (MATLAB, Python) et fait du run le jeu de données actif (l’environnement actif reste s’il est dans le run) ; la page reste ici et le bouton affiche alors Actif.',
        },
        {
          name: 'Télécharger',
          value:
            'Un `run-<id>-<env>.json` par environnement, schéma 4, avec les poids et valeurs des instances joints depuis `instances.json.gz`.',
        },
      ],
      representation: [
        'Le serveur stocke les instances une seule fois par run (`instance_set`) ; les joindre dans le navigateur donne des fichiers qui se chargent et s’analysent exactement comme un run lancé en ligne de commande.',
      ],
    },
  },
};
