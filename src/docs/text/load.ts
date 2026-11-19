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
            '`schema_version` must be 3 and every field must have its expected type. A file that fails is not loaded; each problem is listed with its JSON path.',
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
            '`schema_version` doit valoir 3 et chaque champ doit avoir le type attendu. Un fichier en échec n’est pas chargé ; chaque problème est listé avec son chemin JSON.',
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
};
