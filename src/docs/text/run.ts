import type { DocTexts } from '../widgets';

/** Run benchmark page (knapsack-server, plan §10); shown only when NEXT_PUBLIC_API_BASE is set. */
export const RUN: DocTexts = {
  'W-80': {
    en: {
      goal: 'What should the server run? The form builds a run request from the algorithm catalog of the server and starts the run in the chosen environments.',
      parameters: [
        { name: 'Environments', value: 'MATLAB (GNU Octave) and/or Python; at least one.' },
        {
          name: 'Instances',
          value:
            '`seed` and the generator settings `count` (≤ 100), `min_items` ≤ `max_items` (≤ 200), `max_coefficient` (≤ 1000), `capacity_ratio` (strictly between 0 and 1). Defaults: seed 2026, 100 instances of 10 to 48 items.',
        },
        {
          name: 'Algorithms',
          value:
            'Every algorithm of `GET /algorithms`, as chips; the reference `dp` is always run. Each one opens its top-level numeric and boolean settings, `repeats` at most 5.',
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
        { name: 'Environnements', value: 'MATLAB (GNU Octave) et/ou Python ; au moins un.' },
        {
          name: 'Instances',
          value:
            '`seed` et les réglages du générateur `count` (≤ 100), `min_items` ≤ `max_items` (≤ 200), `max_coefficient` (≤ 1000), `capacity_ratio` (strictement entre 0 et 1). Par défaut : graine 2026, 100 instances de 10 à 48 objets.',
        },
        {
          name: 'Algorithmes',
          value:
            'Chaque algorithme de `GET /algorithms`, en puces ; la référence `dp` est toujours exécutée. Chacun ouvre ses réglages numériques et booléens de premier niveau, `repeats` au plus 5.',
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
            'Loads the run file of each environment into its slot (MATLAB, Python), as W-01 would, then opens the Overview page.',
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
            'Charge le fichier de run de chaque environnement dans son emplacement (MATLAB, Python), comme W-01, puis ouvre la page Vue d’ensemble.',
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
