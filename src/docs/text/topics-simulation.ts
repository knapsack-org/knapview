import { formula, list, p, table, type Topic } from '../topics';

// Sources: documentation functional/parameters.md and instances.md; knapsack-server contracts run.ts, use-cases.ts;
// ADR 0018 (chunks and resume), 0025 (one simulation per user), 0029 and 0033 (computers), 0035 (cargo loading).
export const SIMULATION_TOPICS: Topic[] = [
  {
    id: 'sim-instances',
    category: 'simulation',
    group: 'docs.group.generation',
    text: {
      en: {
        title: 'Instance settings',
        lead: 'A run generates its simulations (instances) from these settings. The same settings give the same instances in MATLAB and Python.',
        sections: [
          {
            blocks: [
              table(
                ['Key', 'Default', 'Meaning'],
                [
                  ['count', '100', 'Number of simulations N'],
                  ['min_items', '10', 'Items in the first simulation'],
                  ['max_items', '48', 'Items in the last simulation'],
                  ['max_coefficient', '100', 'R: weights are drawn from 1 to R'],
                  ['capacity_ratio', '0.5', 'ρ: the share of the total weight that fits'],
                ],
                [0, 1],
              ),
            ],
          },
          {
            heading: 'Formulas',
            blocks: [
              formula(
                'nₖ = round(n_min + (n_max − n_min) · (k − 1) / (N − 1))',
                'wᵢ drawn uniformly from 1 … R',
                'C = ⌊ρ · Σ wᵢ⌋',
              ),
              p(
                'Sizes grow linearly from the first simulation to the last. Your account type caps the number of simulations and the items: see [Compare account types](#account-types).',
              ),
            ],
          },
        ],
      },
      fr: {
        title: 'Réglages des instances',
        lead: 'Un run génère ses simulations (instances) à partir de ces réglages. Les mêmes réglages donnent les mêmes instances en MATLAB et en Python.',
        sections: [
          {
            blocks: [
              table(
                ['Clé', 'Défaut', 'Signification'],
                [
                  ['count', '100', 'Nombre de simulations N'],
                  ['min_items', '10', 'Objets de la première simulation'],
                  ['max_items', '48', 'Objets de la dernière simulation'],
                  ['max_coefficient', '100', 'R : les poids sont tirés de 1 à R'],
                  ['capacity_ratio', '0.5', 'ρ : la part du poids total qui entre'],
                ],
                [0, 1],
              ),
            ],
          },
          {
            heading: 'Formules',
            blocks: [
              formula(
                'nₖ = round(n_min + (n_max − n_min) · (k − 1) / (N − 1))',
                'wᵢ tiré uniformément dans 1 … R',
                'C = ⌊ρ · Σ wᵢ⌋',
              ),
              p(
                'Les tailles croissent linéairement de la première simulation à la dernière. Votre type de compte plafonne le nombre de simulations et les objets : voir [Comparer les types de compte](#account-types).',
              ),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'sim-families',
    category: 'simulation',
    group: 'docs.group.generation',
    text: {
      en: {
        title: 'Families and ratios',
        lead: 'Simulations rotate through the chosen families in the order given. The family sets how values follow weights.',
        sections: [
          {
            blocks: [
              table(
                ['Family', 'Value of item i'],
                [
                  ['{{uncorrelated}}', 'vᵢ drawn from 1 … R'],
                  ['{{weakly_correlated}}', 'vᵢ = max(wᵢ + εᵢ, 1), εᵢ drawn from −a … a, a = ⌊α · R⌋'],
                  ['{{strongly_correlated}}', 'vᵢ = wᵢ + ⌊δ · R⌋'],
                ],
              ),
              table(
                ['Key', 'Default', 'Meaning'],
                [
                  ['weak_noise_ratio', '0.1', 'α in [0, 1]: noise of the weakly correlated values'],
                  ['strong_offset_ratio', '0.1', 'δ in [0, 1]: offset of the strongly correlated values'],
                ],
                [0, 1],
              ),
              p(
                'With the defaults, 100 simulations give 34 uncorrelated, 33 weakly and 33 strongly correlated ones.',
              ),
            ],
          },
        ],
      },
      fr: {
        title: 'Familles et ratios',
        lead: "Les simulations suivent les familles choisies à tour de rôle, dans l'ordre donné. La famille fixe la façon dont les valeurs suivent les poids.",
        sections: [
          {
            blocks: [
              table(
                ['Famille', "Valeur de l'objet i"],
                [
                  ['{{uncorrelated}}', 'vᵢ tiré dans 1 … R'],
                  ['{{weakly_correlated}}', 'vᵢ = max(wᵢ + εᵢ, 1), εᵢ tiré dans −a … a, a = ⌊α · R⌋'],
                  ['{{strongly_correlated}}', 'vᵢ = wᵢ + ⌊δ · R⌋'],
                ],
              ),
              table(
                ['Clé', 'Défaut', 'Signification'],
                [
                  ['weak_noise_ratio', '0.1', 'α dans [0, 1] : bruit des valeurs faiblement corrélées'],
                  ['strong_offset_ratio', '0.1', 'δ dans [0, 1] : décalage des valeurs fortement corrélées'],
                ],
                [0, 1],
              ),
              p(
                'Avec les défauts, 100 simulations donnent 34 non corrélées, 33 faiblement et 33 fortement corrélées.',
              ),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'sim-use-cases',
    category: 'simulation',
    group: 'docs.group.generation',
    text: {
      en: {
        title: 'Use cases',
        lead: 'A use case presets the instance settings and fixes some of them. The server refuses a request that breaks its rules; it never adjusts it.',
        sections: [
          {
            heading: 'Cargo loading',
            blocks: [
              table(
                ['Setting', 'Rule'],
                [
                  ['Simulations', '10 to 100, preset 10'],
                  ['Items', '80 to 100 containers'],
                  ['Max coefficient', '59, fixed'],
                  ['Capacity', 'The weight of 50 average containers, fixed'],
                  ['Families', '{{uncorrelated}}, fixed'],
                ],
              ),
              formula('C = ⌊50 · Σ wᵢ / n⌋'),
              list(
                '1 item is one 40 ft container and 1 weight unit is 100 kg: weights run from 0.1 t to 5.9 t, 3 t on average, and the ship takes about 150 t, so some containers always stay behind.',
                'Freight is paid per container, so value does not follow weight.',
                "The use case's item range applies to every account type, even above the account's item cap.",
              ),
            ],
          },
          { blocks: [p('A run without a use case, such as an uploaded run file, is shown as Custom.')] },
        ],
      },
      fr: {
        title: "Cas d'usage",
        lead: "Un cas d'usage préremplit les réglages des instances et en fixe certains. Le serveur refuse une demande qui enfreint ses règles ; il ne l'ajuste jamais.",
        sections: [
          {
            heading: 'Chargement de cargo',
            blocks: [
              table(
                ['Réglage', 'Règle'],
                [
                  ['Simulations', '10 à 100, 10 par défaut'],
                  ['Objets', '80 à 100 conteneurs'],
                  ['Coefficient max', '59, fixe'],
                  ['Capacité', 'Le poids de 50 conteneurs moyens, fixe'],
                  ['Familles', '{{uncorrelated}}, fixe'],
                ],
              ),
              formula('C = ⌊50 · Σ wᵢ / n⌋'),
              list(
                '1 objet est un conteneur de 40 pieds et 1 unité de poids vaut 100 kg : les poids vont de 0,1 t à 5,9 t, 3 t en moyenne, et le navire prend environ 150 t, si bien que des conteneurs restent toujours à quai.',
                'Le fret est payé au conteneur : la valeur ne suit pas le poids.',
                "La plage d'objets du cas d'usage vaut pour tous les types de compte, même au-delà du plafond d'objets du compte.",
              ),
            ],
          },
          {
            blocks: [
              p("Un run sans cas d'usage, comme un fichier de run importé, s'affiche comme Personnalisé."),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'sim-run-states',
    category: 'simulation',
    group: 'docs.group.progress',
    text: {
      en: {
        title: 'Run and environment states',
        lead: 'A run moves through one status at a time. Each environment, MATLAB and Python, has its own state on its own computer.',
        sections: [
          {
            heading: 'Run status',
            blocks: [
              table(
                ['Status', 'What happens'],
                [
                  ['queued', 'Waiting for its turn'],
                  ['preparing', 'The simulations are generated'],
                  ['starting', 'The computers start'],
                  ['running', 'The algorithms run'],
                  ['formatting', 'The results become the run files'],
                  ['succeeded', 'Final: the run files are ready'],
                  ['failed', 'Final: stopped with an error, credits given back'],
                  ['cancelled', 'Final: stopped on request, credits kept'],
                ],
                [0],
              ),
            ],
          },
          {
            heading: 'Environment state',
            blocks: [
              table(
                ['State', 'What happens'],
                [
                  ['pending', 'Waiting for its computer'],
                  ['booting', 'The computer starts and loads the benchmark'],
                  ['running', 'Simulations run in chunks, each uploaded as soon as it ends'],
                  ['uploading', 'Seen in older runs only: results now upload while running'],
                  ['done', 'Every simulation of this environment is in'],
                  ['failed', 'Stopped with an error; the run shows why'],
                ],
                [0],
              ),
              p(
                'Both appear in Progress on the Create a simulation page and in History on the Select a simulation page.',
              ),
            ],
          },
        ],
      },
      fr: {
        title: 'États du run et des environnements',
        lead: 'Un run passe par un statut à la fois. Chaque environnement, MATLAB et Python, a son propre état sur son propre ordinateur.',
        sections: [
          {
            heading: 'Statut du run',
            blocks: [
              table(
                ['Statut', 'Ce qui se passe'],
                [
                  ['queued', 'En attente de son tour'],
                  ['preparing', 'Les simulations sont générées'],
                  ['starting', 'Les ordinateurs démarrent'],
                  ['running', 'Les algorithmes tournent'],
                  ['formatting', 'Les résultats deviennent les fichiers du run'],
                  ['succeeded', 'Final : les fichiers du run sont prêts'],
                  ['failed', 'Final : arrêt sur erreur, crédits rendus'],
                  ['cancelled', 'Final : arrêt à la demande, crédits gardés'],
                ],
                [0],
              ),
            ],
          },
          {
            heading: "État d'un environnement",
            blocks: [
              table(
                ['État', 'Ce qui se passe'],
                [
                  ['pending', 'En attente de son ordinateur'],
                  ['booting', "L'ordinateur démarre et charge le benchmark"],
                  ['running', 'Les simulations tournent par lots, chacun envoyé dès sa fin'],
                  [
                    'uploading',
                    "Seulement dans d'anciens runs : les résultats s'envoient maintenant pendant le calcul",
                  ],
                  ['done', 'Toutes les simulations de cet environnement sont arrivées'],
                  ['failed', 'Arrêt sur erreur ; le run dit pourquoi'],
                ],
                [0],
              ),
              p(
                'Les deux apparaissent dans Progression sur la page Créer une simulation et dans Historique sur la page Choisir une simulation.',
              ),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'sim-spot',
    category: 'simulation',
    group: 'docs.group.progress',
    text: {
      en: {
        title: 'Computers, Spot interruption and resume',
        lead: 'Runs use Spot computers by default. AWS can take a Spot computer back at any time, so a run is built to resume.',
        sections: [
          {
            blocks: [
              list(
                'Each environment runs its simulations in chunks and uploads each chunk as soon as it ends.',
                'After a Spot interruption the job is retried once on an on-demand computer, and it skips the simulations already uploaded.',
                'An environment has 30 minutes. A heavy run on the smallest computer can reach that limit after an interruption.',
              ),
            ],
          },
          {
            heading: 'Computers',
            blocks: [
              table(
                ['Computer', 'vCPU', 'Accounts'],
                [
                  ['c7g.xlarge Spot (default)', '4', 'All'],
                  ['c7g.xlarge on-demand', '4', 'Premium, Administrator'],
                  ['c7g.2xlarge Spot', '8', 'Premium, Administrator'],
                  ['c7g.4xlarge Spot', '16', 'Premium, Administrator'],
                ],
                [1],
              ),
            ],
          },
        ],
      },
      fr: {
        title: 'Ordinateurs, interruption Spot et reprise',
        lead: 'Les runs utilisent par défaut des ordinateurs Spot. AWS peut reprendre un ordinateur Spot à tout moment : un run est donc fait pour reprendre.',
        sections: [
          {
            blocks: [
              list(
                'Chaque environnement fait tourner ses simulations par lots et envoie chaque lot dès sa fin.',
                'Après une interruption Spot, la tâche est relancée une fois sur un ordinateur à la demande, et elle saute les simulations déjà envoyées.',
                'Un environnement dispose de 30 minutes. Un run lourd sur le plus petit ordinateur peut atteindre cette limite après une interruption.',
              ),
            ],
          },
          {
            heading: 'Ordinateurs',
            blocks: [
              table(
                ['Ordinateur', 'vCPU', 'Comptes'],
                [
                  ['c7g.xlarge Spot (défaut)', '4', 'Tous'],
                  ['c7g.xlarge à la demande', '4', 'Premium, Administrateur'],
                  ['c7g.2xlarge Spot', '8', 'Premium, Administrateur'],
                  ['c7g.4xlarge Spot', '16', 'Premium, Administrateur'],
                ],
                [1],
              ),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'sim-one-run',
    category: 'simulation',
    group: 'docs.group.progress',
    text: {
      en: {
        title: 'One simulation at a time',
        lead: 'Each account runs one simulation at a time. Starting a second one while the first is queued or running is refused.',
        sections: [
          {
            blocks: [
              list(
                'New run is locked while your run is queued or running, and opens again once it has succeeded, failed or been cancelled.',
                'Uploading a run file does not count as a simulation.',
              ),
            ],
          },
        ],
      },
      fr: {
        title: 'Une simulation à la fois',
        lead: 'Chaque compte fait tourner une simulation à la fois. En lancer une deuxième pendant que la première attend ou tourne est refusé.',
        sections: [
          {
            blocks: [
              list(
                "Nouveau run est verrouillé tant que votre run attend ou tourne, et se rouvre une fois qu'il a réussi, échoué ou été annulé.",
                'Importer un fichier de run ne compte pas comme une simulation.',
              ),
            ],
          },
        ],
      },
    },
  },
];
