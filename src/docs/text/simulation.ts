import type { DocTexts } from '../widgets';

export const SIMULATION: DocTexts = {
  'W-01': {
    en: {
      goal: 'How do run files get into the application? The drop zone reads the JSON files written by the two benchmark projects and puts each one in the slot of its project.',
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
      goal: 'Comment les fichiers de run entrent-ils dans l’application ? La zone de dépôt lit les fichiers JSON écrits par les deux projets de benchmark et place chacun dans l’emplacement de son projet.',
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
  'W-02': {
    en: {
      goal: 'Which dataset do the analysis pages use, and which of its algorithms do they show? The widget gives the identity of the active run and the choice of displayed algorithms.',
      parameters: [
        {
          name: 'Switch',
          value:
            'MATLAB or Python: the project whose run is active. A project with no loaded run is disabled.',
        },
        {
          name: 'Facts',
          value:
            'Project, file name, `created`, `environment.interpreter` and `version`, number of instances, `summary.total_time_seconds` and `schema_version`.',
        },
        {
          name: 'Algorithms',
          value:
            'One checkbox per algorithm of the run. Unchecked algorithms leave the Algorithms, Instances and Compare pages (both runs); W-10 on the Dataset page keeps every row. The reference algorithm (`reference_algorithm`, `dp`) is always checked. The choice is remembered in this browser.',
        },
        {
          name: 'Actions',
          value: '“Open the Dataset page” shows the run’s summary. “Remove” empties the active run’s slot.',
        },
        {
          name: 'Empty',
          value: 'Without a loaded run, the widget says so and points to History and the file loader.',
        },
      ],
      representation: [
        'A short fact list identifies a run at a glance: the interpreter and the creation date are enough to tell two runs apart.',
        'The reference runs read “GNU Octave 11.3.0”, 214.1 s and “Python 3.14.5”, 68.0 s: total times differ by interpreter, so they are shown here as context, not as a result.',
        'The algorithm choice sits next to the dataset it filters, so the set of displayed algorithms is read together with the run it comes from.',
      ],
    },
    fr: {
      goal: 'Quel jeu de données les pages d’analyse utilisent-elles, et lesquels de ses algorithmes montrent-elles ? Le widget donne l’identité du run actif et le choix des algorithmes affichés.',
      parameters: [
        {
          name: 'Sélecteur',
          value:
            'MATLAB ou Python : le projet dont le run est actif. Un projet sans run chargé est désactivé.',
        },
        {
          name: 'Informations',
          value:
            'Projet, nom du fichier, `created`, `environment.interpreter` et `version`, nombre d’instances, `summary.total_time_seconds` et `schema_version`.',
        },
        {
          name: 'Algorithmes',
          value:
            'Une case par algorithme du run. Les algorithmes décochés quittent les pages Algorithmes, Instances et Comparer (les deux runs) ; W-10, sur la page Jeu de données, garde toutes ses lignes. L’algorithme de référence (`reference_algorithm`, `dp`) est toujours coché. Le choix est mémorisé dans ce navigateur.',
        },
        {
          name: 'Actions',
          value:
            '« Ouvrir la page Jeu de données » montre le résumé du run. « Retirer » vide l’emplacement du run actif.',
        },
        {
          name: 'Vide',
          value:
            'Sans run chargé, le widget l’indique et renvoie vers l’historique et le chargement de fichier.',
        },
      ],
      representation: [
        'Une courte liste d’informations identifie un run d’un coup d’œil : l’interpréteur et la date de création suffisent à distinguer deux runs.',
        'Les runs de référence indiquent « GNU Octave 11.3.0 », 214,1 s et « Python 3.14.5 », 68,0 s : les temps totaux diffèrent selon l’interpréteur, ils sont donc donnés ici comme contexte, pas comme résultat.',
        'Le choix des algorithmes se trouve à côté du jeu de données qu’il filtre : les algorithmes affichés se lisent avec le run dont ils viennent.',
      ],
    },
  },
  'W-03': {
    en: {
      goal: 'Which runs has the server done, and which can I open? The table lists the server runs, newest first; it is shown only when signed in.',
      parameters: [
        {
          name: 'Columns',
          value:
            'Created, status, environments, number of instances, algorithms as chips, execution time and total time (sum of the phase durations).',
        },
        {
          name: 'Sorting',
          value: 'Every column but algorithms and actions sorts on click; created, newest first, at start.',
        },
        {
          name: 'Paging',
          value:
            'The 50 newest runs first; “Load older runs” adds the next 50 (`nextCursor` of `GET /runs`) while there are more.',
        },
        {
          name: 'Actions',
          value:
            '“Progress” opens the run on this page; a succeeded run can also be opened in Knapview or downloaded (as in W-82).',
        },
      ],
      representation: [
        'The shared sortable table keeps the habits of the Instances page; dates and durations are formatted in the interface language.',
        'Opening a run fills the same slots as W-01, so every analysis page works on server runs without a change.',
      ],
    },
    fr: {
      goal: 'Quels runs le serveur a-t-il faits, et lesquels puis-je ouvrir ? Le tableau liste les runs serveur, du plus récent au plus ancien ; il n’est affiché qu’une fois connecté.',
      parameters: [
        {
          name: 'Colonnes',
          value:
            'Créé, statut, environnements, nombre d’instances, algorithmes en puces, temps d’exécution et temps total (somme des durées des phases).',
        },
        {
          name: 'Tri',
          value:
            'Chaque colonne sauf algorithmes et actions se trie d’un clic ; au départ, par date de création, du plus récent au plus ancien.',
        },
        {
          name: 'Pagination',
          value:
            'Les 50 runs les plus récents d’abord ; « Charger les runs plus anciens » ajoute les 50 suivants (`nextCursor` de `GET /runs`) tant qu’il en reste.',
        },
        {
          name: 'Actions',
          value:
            '« Progression » ouvre le run sur cette page ; un run réussi peut aussi être ouvert dans Knapview ou téléchargé (comme dans W-82).',
        },
      ],
      representation: [
        'Le tableau triable partagé reprend les habitudes de la page Instances ; dates et durées sont formatées dans la langue de l’interface.',
        'Ouvrir un run remplit les mêmes emplacements que W-01 : toutes les pages d’analyse fonctionnent sur les runs serveur sans modification.',
      ],
    },
  },
  'W-80': {
    en: {
      goal: 'What should the server run? The form builds a run request from the algorithm catalog of the server and starts the run in the chosen environments.',
      parameters: [
        {
          name: 'Instances',
          value:
            '`seed` and the generator settings, each one a slider with a field beside it for an exact value: `count` (1 to 100), `min_items` < `max_items` on one slider with two handles that cannot cross (1 to 200), `max_coefficient` (1 to 1000), `capacity_ratio` (strictly between 0 and 1). Defaults: seed 2026, 100 instances of 10 to 48 items.',
        },
        { name: 'Environments', value: 'MATLAB (GNU Octave) and/or Python; at least one.' },
        {
          name: 'Algorithms',
          value:
            'Every algorithm of `GET /algorithms`, as chips; the reference `dp` is always run. Each one opens its top-level numeric and boolean settings; a setting with both bounds (`repeats`: 1 to 5) is a slider.',
        },
        {
          name: 'Request',
          value:
            'Only settings changed from their defaults are sent (`algorithm_config`); the server validates the request again and answers with problem details on an error.',
        },
      ],
      representation: [
        'The fields come from the catalog, so a new algorithm or setting appears without a Knapview change.',
        'Each error is shown under its field before anything is sent, with the bound that was broken; server errors (queue full, runs disabled) are shown above the button.',
      ],
    },
    fr: {
      goal: 'Que doit exécuter le serveur ? Le formulaire construit une requête de run à partir du catalogue d’algorithmes du serveur et lance le run dans les environnements choisis.',
      parameters: [
        {
          name: 'Instances',
          value:
            '`seed` et les réglages du générateur, chacun borné par un curseur avec un champ à côté pour une valeur exacte : `count` (1 à 100), `min_items` < `max_items` sur un seul curseur à deux poignées qui ne peuvent pas se croiser (1 à 200), `max_coefficient` (1 à 1000), `capacity_ratio` (strictement entre 0 et 1). Par défaut : graine 2026, 100 instances de 10 à 48 objets.',
        },
        { name: 'Environnements', value: 'MATLAB (GNU Octave) et/ou Python ; au moins un.' },
        {
          name: 'Algorithmes',
          value:
            'Chaque algorithme de `GET /algorithms`, en puces ; la référence `dp` est toujours exécutée. Chacun ouvre ses réglages numériques et booléens de premier niveau ; un réglage aux deux bornes connues (`repeats` : 1 à 5) est un curseur.',
        },
        {
          name: 'Requête',
          value:
            'Seuls les réglages modifiés sont envoyés (`algorithm_config`) ; le serveur valide à nouveau la requête et répond par des « problem details » en cas d’erreur.',
        },
      ],
      representation: [
        'Les champs viennent du catalogue : un nouvel algorithme ou réglage apparaît sans modifier Knapview.',
        'Chaque erreur s’affiche sous son champ avant tout envoi, avec la borne dépassée ; les erreurs du serveur (file pleine, runs désactivés) s’affichent au-dessus du bouton.',
      ],
    },
  },
  'W-81': {
    en: {
      goal: 'How far has the run got, and when will it end? The card follows the run live and lets it be cancelled.',
      parameters: [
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
  'W-82': {
    en: {
      goal: 'How do I look at the result? Once the run has succeeded, its files can be opened in Knapview or downloaded.',
      parameters: [
        {
          name: 'Open in Knapview',
          value:
            'Loads the run file of each environment into its slot (MATLAB, Python), as W-01 would, then opens the Dataset page.',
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
      goal: 'Comment consulter le résultat ? Une fois le run réussi, ses fichiers peuvent être ouverts dans Knapview ou téléchargés.',
      parameters: [
        {
          name: 'Ouvrir dans Knapview',
          value:
            'Charge le fichier de run de chaque environnement dans son emplacement (MATLAB, Python), comme W-01, puis ouvre la page Jeu de données.',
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
