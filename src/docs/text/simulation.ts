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
        'Errors name the JSON path (for example `$.instances[3].results.qubo_octave`) so a broken file can be fixed or the benchmark re-run.',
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
        'Les erreurs donnent le chemin JSON (par exemple `$.instances[3].results.qubo_octave`) pour corriger le fichier ou relancer le benchmark.',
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
            'Read only, the instances summary of W-11: the use case of the run (`server.request.use_case`; Custom for an uploaded or CLI file), the `families` as chips in their rotation order (a run file without the block shows the defaults it was generated with); then the problem, the instances and the benchmark in words, with the run’s `count`, `min_items` to `max_items`, `max_coefficient`, `capacity_ratio` (or the ship’s capacity), algorithms and environments (cargo loading has its own bulleted text); and below, the use-case scene of W-11 with the run’s own values.',
        },
        {
          name: 'Environments',
          value:
            'Select, one at a time: one table with a column per project of the active dataset (MATLAB, Python): those loaded from the same server run as the active one (two CLI files count as one dataset); a project with no run loaded, or loaded from another server run, has no column. Compare Environments is offered only when both columns are there, headed by a radio button, the interpreter logo, the name and `summary.total_time_seconds`. Minimal view (the default) is the header row only, with the interpreter name where it differs (GNU Octave); Advanced adds rows read across: interpreter and version, libraries, `created`, `project`, the file name, `schema_version`, the ILP solver, the computer and process memory. The chosen column (tinted) is the run the analysis pages use.',
        },
        {
          name: 'Algorithms',
          value:
            'Select: one row per algorithm with a checkbox, its chip and its name; the “Algorithm” header cell shows the settings each one ran with. Unchecked algorithms leave the Algorithms, Instances and Compare pages (both runs). The reference algorithm (`reference_algorithm`, `dp`) is always checked. The choice is remembered in this browser.',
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
            'En lecture seule, le résumé des instances de W-11 : le cas d’usage du run (`server.request.use_case` ; Personnalisé pour un fichier importé ou CLI), puis les `families` en puces dans leur ordre d’alternance (un fichier sans le bloc `correlation` montre les valeurs par défaut de sa génération) ; ensuite le problème, les instances et le benchmark en phrases, avec `count`, `min_items` à `max_items`, `max_coefficient`, `capacity_ratio` (ou la capacité du navire), les algorithmes et les environnements du run (le chargement de porte-conteneurs a son propre texte à puces) ; et en bas, la scène du cas d’usage de W-11 avec les valeurs du run.',
        },
        {
          name: 'Environnements',
          value:
            'Choix d’un seul : un tableau avec une colonne par projet du jeu de données actif (MATLAB, Python) : ceux chargés depuis le même run serveur que le run actif (deux fichiers CLI comptent comme un seul jeu) ; un projet sans run chargé, ou chargé depuis un autre run serveur, n’a pas de colonne. Comparer les environnements n’est proposé que quand les deux colonnes sont là, en tête un bouton radio, le logo de l’interpréteur, le nom et `summary.total_time_seconds`. L’affichage minimal (par défaut) n’a que la ligne d’en-tête, avec le nom de l’interpréteur quand il diffère (GNU Octave) ; l’affichage avancé ajoute des lignes lues en travers : interpréteur et version, bibliothèques, `created`, `project`, le nom du fichier, `schema_version`, le solveur ILP, la machine et la mémoire du processus. La colonne choisie (teintée) est le run utilisé par les pages d’analyse.',
        },
        {
          name: 'Algorithmes',
          value:
            'Choix : une ligne par algorithme avec une case, sa puce et son nom ; la cellule d’en-tête « Algorithme » affiche les réglages de chacun. Les algorithmes décochés quittent les pages Algorithmes, Instances et Comparer (les deux runs). L’algorithme de référence (`reference_algorithm`, `dp`) est toujours coché. Le choix est mémorisé dans ce navigateur.',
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
      goal: 'Which of my datasets can I open? The table lists your succeeded simulations and the run files you loaded from this computer, newest first, plus your run in progress and the showcase runs everyone sees. Signed out (a guest), it lists only the showcase runs. Failed and cancelled runs, and other users’ runs, are not listed.',
      parameters: [
        {
          name: 'Columns',
          value:
            'Run (the last 8 characters of its id, the full id on hover), use case (icon and name: Cargo-ship loading, Cutting stock, or None for uploads and older runs), created (Today, Yesterday or the date, over the time), source (server icon for Simulation, file icon for Uploaded with the file name, eye icon for Showcase), environments as interpreter logos (GNU Octave for MATLAB, Python), number of instances, actions.',
        },
        {
          name: 'Run in progress',
          value:
            'Your queued or running simulation stays in the list; a bar behind its id grows with the instances done over every environment (live, from the same updates as W-12), with the share in percent. When it ends the list reloads.',
        },
        {
          name: 'Active run',
          value:
            'The run open as the active dataset has a tinted row, bold text and “Active run” with a check. On any other row, hovering (or tabbing to it) shows “Select as active run” with the play icon; that button or a click on the row opens it as the active dataset (as in W-13).',
        },
        {
          name: 'Filters',
          value:
            'Run id (any part, any case), created between two days, source (All, Simulation, Uploaded, Showcase) and use case (All, each use case, None). “Clear filters” resets them. They are not remembered.',
        },
        {
          name: 'Sorting and pages',
          value:
            'Every column but actions sorts on click; created, newest first, at start. 10 runs per page in a box of fixed height, with previous, page numbers and next below. Your whole list is loaded at once (`GET /runs`, followed to the last `nextCursor`).',
        },
        {
          name: 'Actions menu',
          value:
            '“...” on each row: Details (dialog with the run date, use case, source, run time per environment from its result files, and the instance settings), Download JSON (its files, as in W-13), Delete run. Download and Delete wait for a run in progress to end; the active run cannot be deleted (select another run first), nor can a showcase run.',
        },
        {
          name: 'Delete',
          value:
            'A confirmation names the run and says it cannot be undone; “Delete run” removes it and its result files from the server (`DELETE /runs/{id}`), “Keep run” closes. A copy already open in this browser stays until another run replaces it.',
        },
        {
          name: 'Load',
          value:
            'The load button at the end of the filters picks one or more `.json` run files. Each is checked here as in W-15 (`schema_version` 4, every field typed; problems listed with their JSON path), then stored on the server (`POST /runs/uploads`) as a succeeded run with a new id; the list reloads. The file must hold its instances. It is not opened: select it on its row.',
        },
        {
          name: 'Accounts',
          value:
            'A guest (not signed in) sees the showcase runs (source Showcase, eye icon), read only, and can open or download them; the load button is off with “Sign in to upload run files”. A signed-in account without a type (viewer) cannot upload either. Showcase runs are never deleted from here.',
        },
      ],
      representation: [
        'One short line per run, with the id first, because the id is what the server, the files and the other pages use; the Created column takes two short lines instead of one long one.',
        'Rarely used actions sit in one menu, so each row keeps a single visible action: selecting the run.',
        'Opening a run fills the same slots as W-15, so every analysis page works on server runs and uploaded files without a change.',
      ],
    },
    fr: {
      goal: 'Lesquels de mes jeux de données puis-je ouvrir ? Le tableau liste vos simulations réussies et les fichiers de run chargés depuis cet ordinateur, du plus récent au plus ancien, ainsi que votre run en cours et les runs de démonstration que tout le monde voit. Déconnecté (invité), il ne liste que les runs de démonstration. Les runs en échec ou annulés, et ceux des autres utilisateurs, n’y figurent pas.',
      parameters: [
        {
          name: 'Colonnes',
          value:
            'Run (les 8 derniers caractères de son identifiant, l’identifiant complet au survol), cas d’usage (icône et nom : Chargement de porte-conteneurs, Découpe de barres, ou Aucun pour les fichiers importés et les runs plus anciens), créé (Aujourd’hui, Hier ou la date, au-dessus de l’heure), source (icône serveur pour Simulation, icône fichier pour Importé avec le nom du fichier, icône œil pour Démonstration), environnements en logos d’interpréteur (GNU Octave pour MATLAB, Python), nombre d’instances, actions.',
        },
        {
          name: 'Run en cours',
          value:
            'Votre simulation en attente ou en cours reste dans la liste ; une barre derrière son identifiant avance avec les instances faites sur tous les environnements (en direct, avec les mêmes mises à jour que W-12), avec la part en pourcentage. À la fin, la liste se recharge.',
        },
        {
          name: 'Run actif',
          value:
            'Le run ouvert comme jeu de données actif a une ligne teintée, un texte en gras et « Run actif » avec une coche. Sur toute autre ligne, le survol (ou la touche Tab) affiche « Choisir comme run actif » avec l’icône lecture ; ce bouton ou un clic sur la ligne l’ouvre comme jeu de données actif (comme dans W-13).',
        },
        {
          name: 'Filtres',
          value:
            'Identifiant du run (n’importe quelle partie, majuscules ou minuscules), créé entre deux jours, source (Tous, Simulation, Importé, Démonstration) et cas d’usage (Tous, chaque cas d’usage, Aucun). « Effacer les filtres » les remet à zéro. Ils ne sont pas mémorisés.',
        },
        {
          name: 'Tri et pages',
          value:
            'Chaque colonne sauf actions se trie d’un clic ; au départ, par date de création, du plus récent au plus ancien. 10 runs par page dans une zone de hauteur fixe, avec précédent, numéros de page et suivant en dessous. Toute votre liste est chargée d’un coup (`GET /runs`, suivi jusqu’au dernier `nextCursor`).',
        },
        {
          name: 'Menu d’actions',
          value:
            '« ... » sur chaque ligne : Détails (fenêtre avec la date du run, le cas d’usage, la source, la durée par environnement tirée de ses fichiers de résultat, et les réglages des instances), Télécharger le JSON (ses fichiers, comme dans W-13), Supprimer le run. Téléchargement et suppression attendent la fin d’un run en cours ; le run actif ne peut pas être supprimé (choisissez d’abord un autre run), un run de démonstration non plus.',
        },
        {
          name: 'Suppression',
          value:
            'Une confirmation nomme le run et précise que l’action est définitive ; « Supprimer le run » le retire du serveur avec ses fichiers de résultat (`DELETE /runs/{id}`), « Garder le run » ferme. Une copie déjà ouverte dans ce navigateur reste jusqu’à ce qu’un autre run la remplace.',
        },
        {
          name: 'Chargement',
          value:
            'Le bouton de chargement, au bout des filtres, choisit un ou plusieurs fichiers de run `.json`. Chacun est vérifié ici comme dans W-15 (`schema_version` 4, chaque champ typé ; problèmes listés avec leur chemin JSON), puis enregistré sur le serveur (`POST /runs/uploads`) comme run réussi avec un nouvel identifiant ; la liste se recharge. Le fichier doit contenir ses instances. Il n’est pas ouvert : choisissez-le sur sa ligne.',
        },
        {
          name: 'Comptes',
          value:
            'Un invité (non connecté) voit les runs de démonstration (source Démonstration, icône œil), en lecture seule, et peut les ouvrir ou les télécharger ; le bouton de chargement est désactivé avec « Connectez-vous pour importer des fichiers de run ». Un compte connecté sans type (lecteur) ne peut pas importer non plus. Les runs de démonstration ne sont jamais supprimés d’ici.',
        },
      ],
      representation: [
        'Une ligne courte par run, l’identifiant en premier, parce que c’est lui que le serveur, les fichiers et les autres pages utilisent ; la colonne Créé tient sur deux lignes courtes au lieu d’une longue.',
        'Les actions rares sont réunies dans un menu, pour que chaque ligne n’ait qu’une action visible : choisir le run.',
        'Ouvrir un run remplit les mêmes emplacements que W-15 : toutes les pages d’analyse fonctionnent sur les runs serveur et les fichiers importés sans modification.',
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
            'Cards above the instance settings, one per use case: Cargo-ship loading (one Panamax, uncorrelated, 1 item = one 40 ft container, 1 weight unit = 100 kg, weights of 0.1 to 5.9 t, 3 t on average; each simulation offers 80 to 100 containers and the ship takes the weight of 50 average ones, `capacity_items` in place of the capacity ratio) and Custom (no use case, the default). Each card has an icon, the name, one line, the unit and the families it fixes; the chosen card’s story is below. Cutting stock is hidden for now (runs that used it still read with its name). Picking one fills in its preset; it fixes some settings (a lock, no slider) and limits others to a range (the slider then runs from the range’s minimum to its maximum, the range as caption); a status line says what it changed. The request carries `use_case`, and the server rejects values outside its rules at their field. At the bottom of the instances, a 3D scene with the items bottom left and the knapsack top right. For Custom, one solid cube per item of the item maximum (its volume is the weight, its shade the value, by the rule of the first checked family) and a glass cube that grows with the items and the capacity ratio; its size shows more or less capacity, not an exact volume. For cargo loading, a port: a Panamax at anchor top right, the yard bottom left with one box per container of the item maximum, and a parked reach stacker bottom right. The clouds, the waves near the quay and the sun’s glow move; with reduced motion the scene stays still. The scene loads when it comes into view; a value that is not a number yet keeps the last picture.',
        },
        {
          name: 'Instances',
          value:
            'The generator settings of each simulation, in one block: items, max coefficient, capacity ratio, families; the server draws the `seed` of each run. Each value is typed in place, with a slider under it that runs over the run limits, or over the use case range when there is one. Defaults: 10 to 48 items, the three families, both ratios 0.1. The number of simulations, the environments and the computers are chosen in Settings › Simulation (below).',
        },
        {
          name: 'Number of simulations',
          value:
            '`count`: how many simulations (instances) the run generates; every algorithm solves each of them. Chosen in Settings › Simulation among 10, 50 and 100, up to what the account allows (pro: 50; default 100). If the use case does not allow that number, the run takes the largest allowed choice below it, else the smallest, and says so beside the summary; if none fits, the run cannot start.',
        },
        {
          name: 'Number of items per simulation',
          value:
            '`min_items` < `max_items`, 1 to 200, on one track with two handles that cannot cross: the number of items of the first and of the last instance; sizes grow linearly in between, so later instances are bigger. For Cargo-ship loading (80 to 100) it sits under the 3D scene, whose yard follows the maximum.',
        },
        {
          name: 'Max coefficient',
          value:
            '`max_coefficient`, 1 to 1000: the largest weight. Weights are drawn uniformly from 1 to this value, and values follow from the family. A larger value makes capacities larger, so `dp` (whose cost is items × capacity) gets slower.',
        },
        {
          name: 'Capacity ratio',
          value:
            '`capacity_ratio`, strictly between 0 and 1: the knapsack capacity as a share of the total weight of the instance (capacity = ⌊ratio × Σ weights⌋). 0.5 means about half the items fit. Under it, Capacity gives the expected range for the fewest and the most items (ratio × items × mean weight, the mean weight being (1 + `max_coefficient`) / 2), without a unit for Custom. Cargo-ship loading shows Ship capacity instead: 50 containers, fixed (`capacity_items`, capacity = ⌊50 × Σ weights / items⌋), and its capacity in tonnes (50 × mean weight, about 150 t).',
        },
        {
          name: 'Families',
          value:
            '`families`, at least one: how an item’s value relates to its weight. Uncorrelated: value drawn on its own, 1 to `max_coefficient`. Weakly correlated: value = weight plus a small random noise. Strongly correlated: value = weight plus a fixed offset (the hardest for branch and bound). Instances take the checked families in turn, in the order shown. One tile per family: a checkbox, the chip, the name and its ratio; a selected tile is tinted. When the use case fixes the families, they stay selected with a lock, the others are unavailable, and a line says why.',
        },
        {
          name: 'Weak noise ratio',
          value:
            '“Noise ratio” in the Weakly correlated tile: a field while that family is checked, text otherwise. `weak_noise_ratio`, 0 to 1: for weakly correlated instances, the noise is drawn from −a to a with a = ⌊ratio × `max_coefficient`⌋. 0 gives value = weight.',
        },
        {
          name: 'Strong offset ratio',
          value:
            '“Offset ratio” in the Strongly correlated tile: a field while that family is checked, text otherwise. `strong_offset_ratio`, 0 to 1: for strongly correlated instances, every value is its weight plus ⌊ratio × `max_coefficient`⌋.',
        },
        {
          name: 'Environments',
          value:
            'Chosen in Settings › Simulation, with the computer of each one, and shown here read only beside the summary with a link to Settings. Settings shows one table with a column per environment of the catalog, checked in its header (at least one), with rows read across: interpreter and version, libraries such as `numpy` and `scipy`, the ILP solver and the computer. On the live site the Computer row is a list of the computers the account may use: `c7g.xlarge` on Spot (the default, the only one for Pro), on-demand, or a larger `c7g.2xlarge` / `c7g.4xlarge` on Spot; Spot still falls back to on-demand when it has no capacity.',
        },
        {
          name: 'Algorithms',
          value:
            'Every algorithm of `GET /algorithms`; the reference `dp` is always run. Minimal view (the default): a checkbox and the chip. Advanced view: one card per algorithm with its top-level numeric and boolean settings as `key value`; Edit opens them in the card, a setting with both bounds (`repeats`: 1 to 5) gets a slider, and a changed setting offers its default back.',
        },
        {
          name: 'Account',
          value:
            'Only an administrator, premium or pro account runs (a guest is asked to sign in, a viewer is told why not). The account caps the sliders (pro: 100 items) and leaves out what it may not run (pro: without `ising` and `qubo_a10`), said in a note above the form; Settings offers only the numbers of simulations it allows. A line under the start button gives the run’s cost, simulations × environments credits, and what is left this week (renewed Monday 00:00 UTC); the button is off, with “Not enough credits”, when the cost is higher. Administrators have unlimited credits. A failed run gives its credits back.',
        },
        {
          name: 'One run at a time',
          value:
            'A user has at most one simulation queued or running. While it is, the form is read only (its values stay visible) and the server answers a second start with 409 `run-in-progress`; opening the page shows that run in W-12. The form unlocks when the run ends.',
        },
        {
          name: 'Request',
          value:
            'Only settings changed from their defaults are sent (`algorithm_config`); the server validates the request again and answers with problem details on an error. The algorithms start from Settings › Simulation and can be changed for this run only (“Use my defaults” goes back); the form is kept while the user visits another page, until a reload or a sign-out. The instances summary shows the settings as they will run (the same component as W-14); the round play button on its bottom border starts the run.',
        },
      ],
      representation: [
        'The fields come from the catalog, so a new algorithm or setting appears without a Knapview change.',
        'The same components show the settings of a run in W-14 (the instances summary, and select) and W-95, so a value reads the same way before and after the run.',
        'Each error is shown under its field before anything is sent, with the bound that was broken; server errors (queue full, runs disabled) are shown above the button.',
      ],
    },
    fr: {
      goal: 'Que doit exécuter le serveur ? Le formulaire construit une requête de run à partir du catalogue d’algorithmes du serveur et lance le run dans les environnements choisis.',
      parameters: [
        {
          name: 'Cas d’usage',
          value:
            'Des cartes au-dessus des réglages des instances, une par cas d’usage : Chargement de porte-conteneurs (un Panamax, non corrélé, 1 objet = un conteneur de 40 pieds, 1 unité de poids = 100 kg, poids de 0,1 à 5,9 t, 3 t en moyenne ; chaque simulation propose de 80 à 100 conteneurs et le navire prend le poids de 50 conteneurs moyens, `capacity_items` à la place du ratio de capacité) et Personnalisé (aucun cas d’usage, par défaut). Chaque carte porte une icône, le nom, une ligne, l’unité et les familles qu’elle fixe ; l’histoire de la carte choisie est dessous. La découpe de barres est masquée pour l’instant (les runs qui l’ont utilisée gardent son nom). En choisir un remplit ses valeurs prédéfinies ; il fixe certains réglages (un cadenas, pas de curseur) et en limite d’autres à une plage (le curseur va alors du minimum au maximum de la plage, la plage en légende) ; une ligne d’état dit ce qu’il a changé. La requête porte `use_case`, et le serveur refuse les valeurs hors de ses règles, à leur champ. En bas des instances, une scène 3D avec les objets en bas à gauche et le sac à dos en haut à droite. Pour Personnalisé, un cube plein par objet du maximum d’objets (son volume est le poids, sa teinte la valeur, selon la règle de la première famille cochée) et un cube de verre qui grandit avec les objets et le ratio de capacité ; sa taille montre plus ou moins de capacité, pas un volume exact. Pour le chargement de porte-conteneurs, un port : un Panamax au mouillage en haut à droite, le parc en bas à gauche avec une boîte par conteneur du maximum d’objets, et un chariot porte-conteneurs garé en bas à droite. Les nuages, les vagues près du quai et l’éclat du soleil bougent ; si le mouvement est réduit, la scène reste fixe. La scène se charge quand elle arrive à l’écran ; une valeur qui n’est pas encore un nombre garde la dernière image.',
        },
        {
          name: 'Instances',
          value:
            'Les réglages du générateur de chaque simulation, en un bloc : objets, coefficient max, ratio de capacité, familles ; le serveur tire la `seed` de chaque run. Chaque valeur se saisit sur place, avec un curseur dessous qui couvre les limites du run, ou la plage du cas d’usage s’il y en a une. Par défaut : 10 à 48 objets, les trois familles, les deux ratios à 0,1. Le nombre de simulations, les environnements et les machines se choisissent dans Paramètres › Simulation (ci-dessous).',
        },
        {
          name: 'Nombre de simulations',
          value:
            '`count` : combien de simulations (instances) le run génère ; chaque algorithme les résout toutes. Choisi dans Paramètres › Simulation parmi 10, 50 et 100, jusqu’à ce que le compte autorise (pro : 50 ; 100 par défaut). Si le cas d’usage n’autorise pas ce nombre, le run prend le plus grand choix autorisé en dessous, sinon le plus petit, et le dit à côté du résumé ; si aucun ne convient, le run ne peut pas démarrer.',
        },
        {
          name: 'Nombre d’objets par simulation',
          value:
            '`min_items` < `max_items`, 1 à 200, sur une piste à deux poignées qui ne peuvent pas se croiser : le nombre d’objets de la première et de la dernière instance ; la taille croît linéairement entre les deux, les dernières instances sont donc les plus grandes. Pour le chargement de porte-conteneurs (80 à 100), elle est sous la scène 3D, dont le parc suit le maximum.',
        },
        {
          name: 'Coefficient max',
          value:
            '`max_coefficient`, 1 à 1000 : le poids le plus grand. Les poids sont tirés uniformément de 1 à cette valeur, et les valeurs en découlent selon la famille. Une valeur plus grande donne des capacités plus grandes, donc un `dp` (dont le coût est objets × capacité) plus lent.',
        },
        {
          name: 'Ratio de capacité',
          value:
            '`capacity_ratio`, strictement entre 0 et 1 : la capacité du sac en part du poids total de l’instance (capacité = ⌊ratio × Σ poids⌋). 0,5 signifie qu’environ la moitié des objets tient. Dessous, Capacité donne la plage attendue pour le moins et le plus d’objets (ratio × objets × poids moyen, le poids moyen étant (1 + `max_coefficient`) / 2), sans unité pour Personnalisé. Le chargement de porte-conteneurs affiche à la place Capacité du navire : 50 conteneurs, fixe (`capacity_items`, capacité = ⌊50 × Σ poids / objets⌋), et sa capacité en tonnes (50 × poids moyen, environ 150 t).',
        },
        {
          name: 'Familles',
          value:
            '`families`, au moins une : le lien entre la valeur d’un objet et son poids. Non corrélée : valeur tirée seule, de 1 à `max_coefficient`. Faiblement corrélée : valeur = poids plus un petit bruit aléatoire. Fortement corrélée : valeur = poids plus un décalage fixe (la plus difficile pour le branch and bound). Les instances prennent les familles cochées à tour de rôle, dans l’ordre affiché. Une tuile par famille : une case, la puce, le nom et son ratio ; une tuile choisie est teintée. Quand le cas d’usage fixe les familles, elles restent choisies avec un cadenas, les autres sont indisponibles et une ligne dit pourquoi.',
        },
        {
          name: 'Ratio du bruit faible',
          value:
            '« Ratio de bruit » dans la tuile Faiblement corrélée : un champ quand cette famille est cochée, du texte sinon. `weak_noise_ratio`, 0 à 1 : pour les instances faiblement corrélées, le bruit est tiré de −a à a avec a = ⌊ratio × `max_coefficient`⌋. 0 donne valeur = poids.',
        },
        {
          name: 'Ratio du décalage fort',
          value:
            '« Ratio de décalage » dans la tuile Fortement corrélée : un champ quand cette famille est cochée, du texte sinon. `strong_offset_ratio`, 0 à 1 : pour les instances fortement corrélées, chaque valeur vaut son poids plus ⌊ratio × `max_coefficient`⌋.',
        },
        {
          name: 'Environnements',
          value:
            'Choisis dans Paramètres › Simulation, avec la machine de chacun, et affichés ici en lecture seule à côté du résumé, avec un lien vers les paramètres. Les paramètres montrent un tableau avec une colonne par environnement du catalogue, cochée dans son en-tête (au moins une), et des lignes lues en travers : interpréteur et version, bibliothèques comme `numpy` et `scipy`, le solveur ILP et la machine. Sur le site en ligne, la ligne Machine est une liste des machines que le compte peut utiliser : `c7g.xlarge` en Spot (par défaut, la seule pour Pro), à la demande, ou un `c7g.2xlarge` / `c7g.4xlarge` plus grand en Spot ; le Spot repasse à la demande quand il n’a pas de capacité.',
        },
        {
          name: 'Algorithmes',
          value:
            'Chaque algorithme de `GET /algorithms` ; la référence `dp` est toujours exécutée. Affichage minimal (par défaut) : une case et la puce. Affichage avancé : une carte par algorithme avec ses réglages numériques et booléens de premier niveau en `clé valeur` ; Modifier les ouvre dans la carte, un réglage aux deux bornes connues (`repeats` : 1 à 5) a un curseur, et un réglage modifié propose sa valeur par défaut.',
        },
        {
          name: 'Compte',
          value:
            'Seul un compte administrateur, premium ou pro lance des runs (un invité est invité à se connecter, un lecteur apprend pourquoi non). Le compte plafonne les curseurs (pro : 100 objets) et retire ce qu’il ne peut pas lancer (pro : sans `ising` ni `qubo_a10`), indiqué dans une note au-dessus du formulaire ; les paramètres ne proposent que les nombres de simulations qu’il autorise. Une ligne sous le bouton de lancement donne le coût du run, simulations × environnements crédits, et ce qu’il reste cette semaine (renouvelés le lundi à 00:00 UTC) ; le bouton est désactivé, avec « Crédits insuffisants », si le coût dépasse. Les administrateurs ont des crédits illimités. Un run en échec rend ses crédits.',
        },
        {
          name: 'Un run à la fois',
          value:
            'Un utilisateur a au plus une simulation en file ou en cours. Pendant ce temps, le formulaire est en lecture seule (ses valeurs restent visibles) et le serveur répond à un second lancement par 409 `run-in-progress` ; ouvrir la page affiche ce run dans W-12. Le formulaire se débloque quand le run se termine.',
        },
        {
          name: 'Requête',
          value:
            'Seuls les réglages modifiés sont envoyés (`algorithm_config`) ; le serveur valide à nouveau la requête et répond par des « problem details » en cas d’erreur. Les algorithmes partent des Paramètres › Simulation et peuvent être modifiés pour ce run seulement (« Utiliser mes valeurs par défaut » y revient) ; le formulaire est gardé pendant que l’utilisateur visite une autre page, jusqu’à un rechargement ou une déconnexion. Le résumé des instances montre les réglages tels qu’ils tourneront (le même composant que W-14) ; le bouton lecture rond sur son bord inférieur lance le run.',
        },
      ],
      representation: [
        'Les champs viennent du catalogue : un nouvel algorithme ou réglage apparaît sans modifier Knapview.',
        'Les mêmes composants montrent les réglages d’un run dans W-14 (le résumé des instances, et choix) et W-95 : une valeur se lit de la même façon avant et après le run.',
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
