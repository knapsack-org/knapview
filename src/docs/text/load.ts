import type { DocTexts } from '../widgets';

export const LOAD: DocTexts = {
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
      goal: 'Which run is loaded in each slot, and is it the one the pages show? One card per project gives the identity of its run and the actions on it.',
      parameters: [
        { name: 'Layout', value: 'Two cards side by side (stacked on narrow screens): MATLAB, then Python.' },
        {
          name: 'Facts',
          value:
            'File name, `created`, `environment.interpreter` and `version`, number of instances, `summary.total_time_seconds`, `schema_version`, and the algorithms as chips.',
        },
        {
          name: 'Actions',
          value:
            '“Make active” switches every analysis page to this run; on the active run it becomes “Open the Overview page”. “Remove” empties the slot.',
        },
        { name: 'Empty slot', value: 'The card says that no run is loaded for this project.' },
      ],
      representation: [
        'A short fact list identifies a run at a glance: the interpreter and the creation date are enough to tell two runs apart.',
        'The reference runs read “GNU Octave 11.3.0”, 214.1 s and “Python 3.14.5”, 68.0 s: total times differ by interpreter, so they are shown here as context, not as a result.',
        'The validation notice confirms the file passed the schema check before any page relies on it.',
      ],
    },
    fr: {
      goal: 'Quel run est chargé dans chaque emplacement, et est-ce celui que les pages affichent ? Une carte par projet donne l’identité de son run et les actions possibles.',
      parameters: [
        {
          name: 'Disposition',
          value: 'Deux cartes côte à côte (empilées sur écran étroit) : MATLAB, puis Python.',
        },
        {
          name: 'Informations',
          value:
            'Nom du fichier, `created`, `environment.interpreter` et `version`, nombre d’instances, `summary.total_time_seconds`, `schema_version`, et les algorithmes en puces.',
        },
        {
          name: 'Actions',
          value:
            '« Rendre actif » bascule toutes les pages d’analyse sur ce run ; sur le run actif, le bouton devient « Ouvrir la page Vue d’ensemble ». « Retirer » vide l’emplacement.',
        },
        { name: 'Emplacement vide', value: 'La carte indique qu’aucun run n’est chargé pour ce projet.' },
      ],
      representation: [
        'Une courte liste d’informations identifie un run d’un coup d’œil : l’interpréteur et la date de création suffisent à distinguer deux runs.',
        'Les runs de référence affichent « GNU Octave 11.3.0 », 214,1 s et « Python 3.14.5 », 68,0 s : les temps totaux dépendent de l’interpréteur, ils sont donc donnés ici comme contexte, pas comme résultat.',
        'L’avis de validation confirme que le fichier a passé le contrôle du schéma avant qu’une page ne s’appuie dessus.',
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
            '“Progress” opens the run on the Run benchmark page; a succeeded run can also be opened in Knapview or downloaded (as in W-82).',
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
            '« Progression » ouvre le run sur la page Lancer le benchmark ; un run réussi peut aussi être ouvert dans Knapview ou téléchargé (comme dans W-82).',
        },
      ],
      representation: [
        'Le tableau triable partagé reprend les habitudes de la page Instances ; dates et durées sont formatées dans la langue de l’interface.',
        'Ouvrir un run remplit les mêmes emplacements que W-01 : toutes les pages d’analyse fonctionnent sur les runs serveur sans modification.',
      ],
    },
  },
};
