import { facts, formula, list, p, steps, table, type Topic } from '../topics';

// Source: knapsack-org/documentation functional/algorithms/*.md, parameters.md, metrics.md (main 2026-12-04).
const KEY = { en: ['Key', 'Default', 'Meaning'], fr: ['Clé', 'Défaut', 'Signification'] };
const REPEATS = { en: 'Timed runs per instance', fr: 'Exécutions chronométrées par instance' };
const HEUR = { en: 'Heuristic, never proven optimal', fr: 'Heuristique, jamais prouvée optimale' };
const PENALTY = {
  en: 'P of the penalty: `auto` = max vᵢ + 1, or a number',
  fr: 'P de la pénalité : `auto` = max vᵢ + 1, ou un nombre',
};
const params = (lang: 'en' | 'fr', rows: string[][]) => table(KEY[lang], rows, [0, 1]);

/** qaoa and qaoa_a10 share their code; only the lead and the extra note differ. */
function qaoaTopic(
  algo: 'qaoa' | 'qaoa_a10',
  en: { title: string; lead: string; note?: string },
  fr: { title: string; lead: string; note?: string },
): Topic {
  const k = (key: string) => `${algo}.qaoa.${key}`;
  return {
    id: `algo-${algo}`,
    category: 'algorithms',
    group: 'docs.group.heuristic',
    algo,
    text: {
      en: {
        title: en.title,
        lead: en.lead,
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.en],
                ['Time', 'O(evaluations · p · N · 2ᴺ)'],
                ['Memory', 'O(N · 2ᴺ)'],
                ['Requires', `N = n + K ≤ \`${k('max_qubits')}\``],
              ),
              ...(en.note ? [p(en.note)] : []),
            ],
          },
          {
            heading: 'QAOA, simulated',
            blocks: [
              formula(
                'Ẽ(z) = (E(z) − Emin) / (Emax − Emin)',
                'start |+⟩ on N qubits, then p layers:',
                '  cost phase e^(−iγ Ẽ), then mixer e^(−iβ X) on every qubit',
                'F(γ, β) = Σ |ψ_z|² · Ẽ(z), minimised on a G × G grid, then refined',
                '`shots` samples; the lowest-energy one is decoded and repaired',
              ),
            ],
          },
          {
            heading: 'Parameters',
            blocks: [
              params('en', [
                [k('layers'), '2', 'QAOA depth p'],
                [k('shots'), '200', 'Samples of the final state'],
                [k('grid'), '12', 'Grid points per angle (G)'],
                [k('refine'), '4', 'Coordinate-search rounds'],
                [k('max_qubits'), '20', 'Largest N = n + K accepted; a larger instance stops the run'],
                [`${algo}.repeats`, '1', REPEATS.en],
              ]),
            ],
          },
        ],
      },
      fr: {
        title: fr.title,
        lead: fr.lead,
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.fr],
                ['Temps', 'O(évaluations · p · N · 2ᴺ)'],
                ['Mémoire', 'O(N · 2ᴺ)'],
                ['Exige', `N = n + K ≤ \`${k('max_qubits')}\``],
              ),
              ...(fr.note ? [p(fr.note)] : []),
            ],
          },
          {
            heading: 'QAOA, simulé',
            blocks: [
              formula(
                'Ẽ(z) = (E(z) − Emin) / (Emax − Emin)',
                'départ |+⟩ sur N qubits, puis p couches :',
                '  phase de coût e^(−iγ Ẽ), puis mélangeur e^(−iβ X) sur chaque qubit',
                'F(γ, β) = Σ |ψ_z|² · Ẽ(z), minimisée sur une grille G × G, puis affinée',
                '`shots` tirages ; celui de plus basse énergie est décodé et réparé',
              ),
            ],
          },
          {
            heading: 'Paramètres',
            blocks: [
              params('fr', [
                [k('layers'), '2', 'Profondeur p du QAOA'],
                [k('shots'), '200', "Tirages de l'état final"],
                [k('grid'), '12', 'Points de grille par angle (G)'],
                [k('refine'), '4', 'Tours de recherche par coordonnées'],
                [
                  k('max_qubits'),
                  '20',
                  'Plus grand N = n + K accepté ; une instance plus grande arrête le run',
                ],
                [`${algo}.repeats`, '1', REPEATS.fr],
              ]),
            ],
          },
        ],
      },
    },
  };
}

export const ALGORITHM_TOPICS: Topic[] = [
  {
    id: 'algo-gap',
    category: 'algorithms',
    group: 'docs.group.shared',
    text: {
      en: {
        title: 'Gap to the optimum',
        lead: 'How far a packing is from the best possible value. The optimum V* of each instance comes from [[dp]], the reference.',
        sections: [
          {
            blocks: [
              formula(
                'gap = 100 · (V* − value) / V*      (0 when V* = 0)',
                'optimal: value = V*',
                'feasible: weight ≤ C',
              ),
            ],
          },
          {
            heading: 'Optimal and proven optimal',
            blocks: [
              list(
                '`is_optimal` says whether the value reaches V*; `proven_optimal` says whether the algorithm proved it.',
                '[[dp]] always proves optimality, [[bnb]] when its search ends before the node limit, [[ilp]] when the solver reports an optimal solution. Heuristics and [[fptas]] never prove it, even when they find the optimum.',
                'The value is recomputed from the returned items, never taken from the algorithm.',
              ),
            ],
          },
        ],
      },
      fr: {
        title: "Écart à l'optimum",
        lead: "La distance entre une solution et la meilleure valeur possible. L'optimum V* de chaque instance vient de [[dp]], la référence.",
        sections: [
          {
            blocks: [
              formula(
                'écart = 100 · (V* − valeur) / V*      (0 si V* = 0)',
                'optimale : valeur = V*',
                'réalisable : poids ≤ C',
              ),
            ],
          },
          {
            heading: 'Optimale et prouvée optimale',
            blocks: [
              list(
                "`is_optimal` dit si la valeur atteint V* ; `proven_optimal` dit si l'algorithme l'a prouvé.",
                "[[dp]] prouve toujours l'optimalité, [[bnb]] quand sa recherche finit avant la limite de nœuds, [[ilp]] quand le solveur annonce une solution optimale. Les heuristiques et [[fptas]] ne la prouvent jamais, même quand elles trouvent l'optimum.",
                "La valeur est recalculée à partir des objets rendus, jamais reprise de l'algorithme.",
              ),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-timing',
    category: 'algorithms',
    group: 'docs.group.shared',
    text: {
      en: {
        title: 'Timing and repeats',
        lead: 'Each algorithm runs `repeats` timed times on every instance. Every run returns the same packing, so repeats only steady the time measurement.',
        sections: [
          {
            heading: 'Default repeats',
            blocks: [
              table(
                ['Algorithm', 'repeats'],
                [
                  ['[[greedy]]', '20'],
                  ['[[dp]], [[fptas]]', '5'],
                  ['[[ilp]]', '3'],
                  ['[[bnb]], [[sa]], [[ga]], [[ising]], [[qubo_octave]], [[qubo_matlab]], [[qubo_a10]]', '1'],
                ],
                [1],
              ),
              p('A run request may set `repeats` up to 5 for each algorithm.'),
            ],
          },
        ],
      },
      fr: {
        title: 'Mesure du temps et répétitions',
        lead: "Chaque algorithme s'exécute `repeats` fois, chronométré, sur chaque instance. Chaque exécution rend la même solution : les répétitions ne servent qu'à stabiliser la mesure du temps.",
        sections: [
          {
            heading: 'Répétitions par défaut',
            blocks: [
              table(
                ['Algorithme', 'repeats'],
                [
                  ['[[greedy]]', '20'],
                  ['[[dp]], [[fptas]]', '5'],
                  ['[[ilp]]', '3'],
                  ['[[bnb]], [[sa]], [[ga]], [[ising]], [[qubo_octave]], [[qubo_matlab]], [[qubo_a10]]', '1'],
                ],
                [1],
              ),
              p("Une demande de run peut fixer `repeats` jusqu'à 5 pour chaque algorithme."),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-random',
    category: 'algorithms',
    group: 'docs.group.shared',
    text: {
      en: {
        title: 'Random numbers and seeds',
        lead: 'Instances and randomised algorithms use one portable generator, so MATLAB and Python draw the same numbers.',
        sections: [
          {
            blocks: [
              list(
                'A master seed starts the instance generator; its state runs through all instances, in order.',
                'Each randomised algorithm ([[sa]], [[ga]], [[ising]], [[qubo_octave]], [[qubo_matlab]], [[qubo_a10]]) seeds its own stream on instance k with `seed + 1000 · k`.',
                'The same seed and settings give the same instances and the same packings in both environments.',
              ),
            ],
          },
        ],
      },
      fr: {
        title: 'Nombres aléatoires et graines',
        lead: 'Les instances et les algorithmes aléatoires utilisent un seul générateur portable : MATLAB et Python tirent les mêmes nombres.',
        sections: [
          {
            blocks: [
              list(
                "Une graine maîtresse lance le générateur d'instances ; son état traverse toutes les instances, dans l'ordre.",
                'Chaque algorithme aléatoire ([[sa]], [[ga]], [[ising]], [[qubo_octave]], [[qubo_matlab]], [[qubo_a10]]) initialise son propre flux sur l’instance k avec `seed + 1000 · k`.',
                'La même graine et les mêmes réglages donnent les mêmes instances et les mêmes solutions dans les deux environnements.',
              ),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-dp',
    category: 'algorithms',
    group: 'docs.group.exact',
    algo: 'dp',
    text: {
      en: {
        title: 'Dynamic programming',
        lead: 'The exact reference: its optimum V* is the yardstick for every gap and ratio.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Exact, always proven optimal'],
                ['Time', 'O(n · C)'],
                ['Memory', 'O(n · C) bits'],
                ['Requires', 'Integer weights and capacity'],
              ),
            ],
          },
          {
            heading: 'Formulas',
            blocks: [
              formula(
                'm(0, j) = 0',
                'm(i, j) = m(i−1, j)                        if wᵢ > j',
                'm(i, j) = max(m(i−1, j), m(i−1, j−wᵢ) + vᵢ)  otherwise',
                'V* = m(n, C)',
                'operations = n · (C + 1) table cells',
              ),
              p(
                'The backtrack starts at j = C and takes item i when m(i, j) ≠ m(i−1, j). When several packings are optimal, it leaves out the highest-indexed items first.',
              ),
            ],
          },
          { heading: 'Parameters', blocks: [params('en', [['dp.repeats', '5', REPEATS.en]])] },
        ],
      },
      fr: {
        title: 'Programmation dynamique',
        lead: "La référence exacte : son optimum V* sert d'étalon à chaque écart et à chaque rapport.",
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Exact, toujours prouvé optimal'],
                ['Temps', 'O(n · C)'],
                ['Mémoire', 'O(n · C) bits'],
                ['Exige', 'Poids et capacité entiers'],
              ),
            ],
          },
          {
            heading: 'Formules',
            blocks: [
              formula(
                'm(0, j) = 0',
                'm(i, j) = m(i−1, j)                        si wᵢ > j',
                'm(i, j) = max(m(i−1, j), m(i−1, j−wᵢ) + vᵢ)  sinon',
                'V* = m(n, C)',
                'opérations = n · (C + 1) cases du tableau',
              ),
              p(
                "Le retour arrière part de j = C et prend l'objet i quand m(i, j) ≠ m(i−1, j). Quand plusieurs solutions sont optimales, il écarte d'abord les objets de plus grand indice.",
              ),
            ],
          },
          { heading: 'Paramètres', blocks: [params('fr', [['dp.repeats', '5', REPEATS.fr]])] },
        ],
      },
    },
  },
  {
    id: 'algo-bnb',
    category: 'algorithms',
    group: 'docs.group.exact',
    algo: 'bnb',
    text: {
      en: {
        title: 'Branch and bound',
        lead: 'A depth-first search over take and skip decisions, pruned with the linear-relaxation bound. Exact, unless the node limit stops it.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Exact, proven unless the node limit is reached'],
                ['Time', 'O(2ⁿ) nodes in the worst case'],
                ['Memory', 'O(n)'],
              ),
            ],
          },
          {
            heading: 'Formulas',
            blocks: [
              formula(
                'items sorted by vᵢ / wᵢ, ties in index order',
                'first best value: the greedy packing',
                'ub = V + (values of items k … j−1) + vⱼ · (r − their weight) / wⱼ',
                'prune the node when ⌊ub + 10⁻⁹⌋ ≤ best',
              ),
              p(
                'At a node, V is the value taken so far, r the capacity left and j the first item that no longer fits in r (the critical item).',
              ),
            ],
          },
          {
            heading: 'Parameters',
            blocks: [
              params('en', [
                [
                  'bnb.max_nodes',
                  '5000000',
                  'Node limit; past it the search stops and the result is not proven optimal',
                ],
                ['bnb.repeats', '1', REPEATS.en],
              ]),
            ],
          },
        ],
      },
      fr: {
        title: 'Séparation et évaluation',
        lead: 'Une recherche en profondeur sur les décisions prendre ou laisser, élaguée par la borne de la relaxation linéaire. Exacte, sauf si la limite de nœuds l’arrête.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Exact, prouvé sauf si la limite de nœuds est atteinte'],
                ['Temps', 'O(2ⁿ) nœuds au pire'],
                ['Mémoire', 'O(n)'],
              ),
            ],
          },
          {
            heading: 'Formules',
            blocks: [
              formula(
                "objets triés par vᵢ / wᵢ, égalités dans l'ordre des indices",
                'première meilleure valeur : la solution gloutonne',
                'ub = V + (valeurs des objets k … j−1) + vⱼ · (r − leur poids) / wⱼ',
                'nœud élagué si ⌊ub + 10⁻⁹⌋ ≤ meilleure',
              ),
              p(
                "À un nœud, V est la valeur déjà prise, r la capacité restante et j le premier objet qui n'entre plus dans r (l'objet critique).",
              ),
            ],
          },
          {
            heading: 'Paramètres',
            blocks: [
              params('fr', [
                [
                  'bnb.max_nodes',
                  '5000000',
                  "Limite de nœuds ; au-delà, la recherche s'arrête et le résultat n'est pas prouvé optimal",
                ],
                ['bnb.repeats', '1', REPEATS.fr],
              ]),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-ilp',
    category: 'algorithms',
    group: 'docs.group.exact',
    algo: 'ilp',
    text: {
      en: {
        title: 'Integer linear program',
        lead: 'A generic mixed-integer solver (HiGHS in Python, intlinprog in MATLAB, GLPK in Octave) that must prove optimality with a relative gap of 0.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Exact, as reported by the solver'],
                ['Method', 'LP-based branch and bound with cuts and heuristics'],
              ),
            ],
          },
          {
            heading: 'Model',
            blocks: [
              formula(
                'max  Σ vᵢ xᵢ',
                's.t. Σ wᵢ xᵢ ≤ C,   xᵢ ∈ {0, 1}',
                'item i is taken when round(xᵢ) = 1',
              ),
              list(
                'A solve that reaches the time limit returns its best packing, not proven optimal. GLPK in Octave then returns none, so the packing is empty.',
                'When several packings are optimal, solvers may return different items with the same value.',
                'A side constraint (a second resource, two items that exclude each other) costs one more row here, where [[dp]] and [[bnb]] would need rewriting.',
              ),
            ],
          },
          {
            heading: 'Parameters',
            blocks: [
              params('en', [
                ['ilp.time_limit_s', '60', 'Seconds one solve may take (0 < t ≤ 300)'],
                ['ilp.repeats', '3', REPEATS.en],
              ]),
            ],
          },
        ],
      },
      fr: {
        title: 'Programme linéaire en nombres entiers',
        lead: 'Un solveur générique en nombres entiers (HiGHS en Python, intlinprog en MATLAB, GLPK en Octave) qui doit prouver l’optimalité avec un écart relatif de 0.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Exact, selon le solveur'],
                ['Méthode', 'Séparation et évaluation sur relaxation linéaire, avec coupes et heuristiques'],
              ),
            ],
          },
          {
            heading: 'Modèle',
            blocks: [
              formula(
                'max  Σ vᵢ xᵢ',
                's.c. Σ wᵢ xᵢ ≤ C,   xᵢ ∈ {0, 1}',
                "l'objet i est pris quand round(xᵢ) = 1",
              ),
              list(
                "Une résolution qui atteint la limite de temps rend sa meilleure solution, non prouvée optimale. GLPK sous Octave n'en rend alors aucune : la solution est vide.",
                'Quand plusieurs solutions sont optimales, les solveurs peuvent rendre des objets différents pour la même valeur.',
                "Une contrainte de plus (une deuxième ressource, deux objets qui s'excluent) coûte ici une ligne, là où [[dp]] et [[bnb]] seraient à réécrire.",
              ),
            ],
          },
          {
            heading: 'Paramètres',
            blocks: [
              params('fr', [
                ['ilp.time_limit_s', '60', "Secondes qu'une résolution peut prendre (0 < t ≤ 300)"],
                ['ilp.repeats', '3', REPEATS.fr],
              ]),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-fptas',
    category: 'algorithms',
    group: 'docs.group.approx',
    algo: 'fptas',
    text: {
      en: {
        title: 'Profit-scaling FPTAS',
        lead: 'An approximation scheme: its value is at least (1 − ε) · V*, in a time polynomial in n and 1/ε.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Approximation, never proven optimal'],
                ['Time', 'O(n² / ε)'],
                ['Memory', 'O(n² / ε)'],
              ),
            ],
          },
          {
            heading: 'Formulas',
            blocks: [
              formula(
                'F = items with wᵢ ≤ C,   n′ = |F|,   vmax = max vᵢ over F',
                'sᵢ = ⌊vᵢ · n′ / (ε · vmax)⌋',
                'minw(p) = least weight with scaled value exactly p',
                'answer: the largest p with minw(p) ≤ C',
                'value ≥ V* − ε · vmax ≥ (1 − ε) · V*',
              ),
            ],
          },
          {
            heading: 'Parameters',
            blocks: [
              params('en', [
                ['fptas.epsilon', '0.1', 'Accuracy: value ≥ (1 − ε) · V*'],
                ['fptas.repeats', '5', REPEATS.en],
              ]),
            ],
          },
        ],
      },
      fr: {
        title: 'FPTAS par mise à l’échelle des valeurs',
        lead: "Un schéma d'approximation : sa valeur vaut au moins (1 − ε) · V*, en un temps polynomial en n et 1/ε.",
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Approximation, jamais prouvée optimale'],
                ['Temps', 'O(n² / ε)'],
                ['Mémoire', 'O(n² / ε)'],
              ),
            ],
          },
          {
            heading: 'Formules',
            blocks: [
              formula(
                'F = objets avec wᵢ ≤ C,   n′ = |F|,   vmax = max vᵢ sur F',
                'sᵢ = ⌊vᵢ · n′ / (ε · vmax)⌋',
                'minw(p) = plus petit poids de valeur réduite exactement p',
                'réponse : le plus grand p avec minw(p) ≤ C',
                'valeur ≥ V* − ε · vmax ≥ (1 − ε) · V*',
              ),
            ],
          },
          {
            heading: 'Paramètres',
            blocks: [
              params('fr', [
                ['fptas.epsilon', '0.1', 'Précision : valeur ≥ (1 − ε) · V*'],
                ['fptas.repeats', '5', REPEATS.fr],
              ]),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-greedy',
    category: 'algorithms',
    group: 'docs.group.heuristic',
    algo: 'greedy',
    text: {
      en: {
        title: 'Ratio greedy',
        lead: 'Takes items by best value per weight, then compares the result with the best single item: always at least half the optimum.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Heuristic, value ≥ V* / 2'],
                ['Time', 'O(n log n)'],
                ['Memory', 'O(n)'],
                ['Requires', 'Positive weights'],
              ),
            ],
          },
          {
            heading: 'Method',
            blocks: [
              steps(
                'Sort the items by decreasing vᵢ / wᵢ; ties keep the index order.',
                'Take every item that still fits, skip the others and go on. This packing is G.',
                'Find s, the most valuable item that fits alone.',
                'Return s alone if vₛ > V(G), otherwise G.',
              ),
              formula('max(V(G), vₛ) ≥ V* / 2'),
            ],
          },
          { heading: 'Parameters', blocks: [params('en', [['greedy.repeats', '20', REPEATS.en]])] },
        ],
      },
      fr: {
        title: 'Glouton par ratio',
        lead: 'Prend les objets par meilleure valeur au poids, puis compare le résultat au meilleur objet seul : toujours au moins la moitié de l’optimum.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', 'Heuristique, valeur ≥ V* / 2'],
                ['Temps', 'O(n log n)'],
                ['Mémoire', 'O(n)'],
                ['Exige', 'Poids positifs'],
              ),
            ],
          },
          {
            heading: 'Méthode',
            blocks: [
              steps(
                "Trier les objets par vᵢ / wᵢ décroissant ; les égalités gardent l'ordre des indices.",
                'Prendre chaque objet qui entre encore, sauter les autres et continuer. Cette solution est G.',
                "Trouver s, l'objet le plus précieux qui entre seul.",
                'Rendre s seul si vₛ > V(G), sinon G.',
              ),
              formula('max(V(G), vₛ) ≥ V* / 2'),
            ],
          },
          { heading: 'Paramètres', blocks: [params('fr', [['greedy.repeats', '20', REPEATS.fr]])] },
        ],
      },
    },
  },
  {
    id: 'algo-sa',
    category: 'algorithms',
    group: 'docs.group.heuristic',
    algo: 'sa',
    text: {
      en: {
        title: 'Simulated annealing',
        lead: 'Flips one item at a time and sometimes accepts a worse packing, less and less often as the temperature falls.',
        sections: [
          { blocks: [facts(['Type', HEUR.en], ['Time', 'O(restarts · steps)'], ['Memory', 'O(n)'])] },
          {
            heading: 'Formulas',
            blocks: [
              formula(
                'E(x) = −V(x) + P · max(0, W(x) − C)²',
                'accept a flip if ΔE ≤ 0, else with probability exp(−ΔE / T)',
                'T₀ = t0_factor · max v,   T₁ = t_end_factor · max v',
                'T ← α · T after each proposal,   α = (T₁ / T₀)^(1 / (steps − 1))',
                'steps = steps_factor · n per restart',
              ),
              p('The result is the best feasible packing visited, so no repair is needed.'),
            ],
          },
          {
            heading: 'Parameters',
            blocks: [
              params('en', [
                ['sa.penalty', 'auto', PENALTY.en],
                ['sa.restarts', '10', 'Independent annealing runs'],
                ['sa.steps_factor', '500', 'Proposals per restart = factor · n'],
                ['sa.t0_factor', '1.0', 'Start temperature = factor · max v'],
                ['sa.t_end_factor', '0.01', 'End temperature = factor · max v'],
                ['sa.repeats', '1', REPEATS.en],
              ]),
            ],
          },
        ],
      },
      fr: {
        title: 'Recuit simulé',
        lead: 'Change un objet à la fois et accepte parfois une solution moins bonne, de moins en moins souvent à mesure que la température baisse.',
        sections: [
          { blocks: [facts(['Type', HEUR.fr], ['Temps', 'O(redémarrages · pas)'], ['Mémoire', 'O(n)'])] },
          {
            heading: 'Formules',
            blocks: [
              formula(
                'E(x) = −V(x) + P · max(0, W(x) − C)²',
                'changement accepté si ΔE ≤ 0, sinon avec la probabilité exp(−ΔE / T)',
                'T₀ = t0_factor · max v,   T₁ = t_end_factor · max v',
                'T ← α · T après chaque proposition,   α = (T₁ / T₀)^(1 / (pas − 1))',
                'pas = steps_factor · n par redémarrage',
              ),
              p(
                "Le résultat est la meilleure solution réalisable visitée : aucune réparation n'est nécessaire.",
              ),
            ],
          },
          {
            heading: 'Paramètres',
            blocks: [
              params('fr', [
                ['sa.penalty', 'auto', PENALTY.fr],
                ['sa.restarts', '10', 'Recuits indépendants'],
                ['sa.steps_factor', '500', 'Propositions par redémarrage = facteur · n'],
                ['sa.t0_factor', '1.0', 'Température de départ = facteur · max v'],
                ['sa.t_end_factor', '0.01', 'Température finale = facteur · max v'],
                ['sa.repeats', '1', REPEATS.fr],
              ]),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-ga',
    category: 'algorithms',
    group: 'docs.group.heuristic',
    algo: 'ga',
    text: {
      en: {
        title: 'Genetic algorithm with greedy repair',
        lead: 'Evolves a population of packings. Every child is repaired until it fits, so every packing is feasible, but none is proven optimal.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.en],
                ['Time', 'O(generations · pop_size · n)'],
                ['Memory', 'O(pop_size · n)'],
                ['Requires', 'Positive weights'],
              ),
            ],
          },
          {
            heading: 'Formulas',
            blocks: [
              formula(
                'chromosome  x ∈ {0, 1}ⁿ',
                'fitness     V(x) = Σ vᵢ xᵢ   (every x is repaired, so W(x) ≤ C)',
                'start       xᵢ = [uᵢ < 0.5], pop_size times, then repaired',
                'mutation    P(flip bit i) = mutation_factor / n',
                'operations  pop_size + generations · (pop_size − 1) fitness evaluations',
              ),
              p(
                'Repair: with the items in decreasing vᵢ / wᵢ, drop the taken item with the lowest ratio while W(x) > C, then add every item that still fits, best ratio first.',
              ),
            ],
          },
          {
            heading: 'Each generation',
            blocks: [
              steps(
                'Keep the best individual as the elite.',
                'Pick two parents, each the fittest of `tournament` individuals drawn at random.',
                'With probability `crossover_rate`, take each bit from either parent; otherwise copy parent 1.',
                'Mutate, then repair, until the population has `pop_size` individuals.',
              ),
            ],
          },
          {
            heading: 'Parameters',
            blocks: [
              params('en', [
                ['ga.pop_size', '30', 'Individuals per generation (one elite kept)'],
                ['ga.generations', '50', 'Generations after the random start'],
                ['ga.tournament', '2', 'Individuals drawn per parent selection'],
                ['ga.crossover_rate', '0.9', 'Probability of uniform crossover'],
                ['ga.mutation_factor', '1.0', 'Flip probability per bit = factor / n'],
                ['ga.repeats', '1', REPEATS.en],
              ]),
            ],
          },
        ],
      },
      fr: {
        title: 'Algorithme génétique avec réparation gloutonne',
        lead: "Fait évoluer une population de solutions. Chaque enfant est réparé jusqu'à ce qu'il entre : toutes les solutions sont réalisables, aucune n'est prouvée optimale.",
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.fr],
                ['Temps', 'O(générations · pop_size · n)'],
                ['Mémoire', 'O(pop_size · n)'],
                ['Exige', 'Poids positifs'],
              ),
            ],
          },
          {
            heading: 'Formules',
            blocks: [
              formula(
                'chromosome  x ∈ {0, 1}ⁿ',
                'aptitude    V(x) = Σ vᵢ xᵢ   (chaque x est réparé : W(x) ≤ C)',
                'départ      xᵢ = [uᵢ < 0.5], pop_size fois, puis réparé',
                'mutation    P(inverser le bit i) = mutation_factor / n',
                'opérations  pop_size + générations · (pop_size − 1) évaluations',
              ),
              p(
                "Réparation : les objets triés par vᵢ / wᵢ décroissant, retirer l'objet pris de plus petit ratio tant que W(x) > C, puis ajouter chaque objet qui entre encore, meilleur ratio d'abord.",
              ),
            ],
          },
          {
            heading: 'À chaque génération',
            blocks: [
              steps(
                'Garder le meilleur individu comme élite.',
                'Choisir deux parents, chacun le plus apte de `tournament` individus tirés au hasard.',
                'Avec la probabilité `crossover_rate`, prendre chaque bit de l’un ou l’autre parent ; sinon copier le parent 1.',
                "Muter, puis réparer, jusqu'à ce que la population compte `pop_size` individus.",
              ),
            ],
          },
          {
            heading: 'Paramètres',
            blocks: [
              params('fr', [
                ['ga.pop_size', '30', 'Individus par génération (une élite gardée)'],
                ['ga.generations', '50', 'Générations après le départ aléatoire'],
                ['ga.tournament', '2', 'Individus tirés par sélection de parent'],
                ['ga.crossover_rate', '0.9', 'Probabilité du croisement uniforme'],
                ['ga.mutation_factor', '1.0', "Probabilité d'inverser un bit = facteur / n"],
                ['ga.repeats', '1', REPEATS.fr],
              ]),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-ising',
    category: 'algorithms',
    group: 'docs.group.heuristic',
    algo: 'ising',
    text: {
      en: {
        title: 'Ising model and annealing',
        lead: 'The QUBO of [[qubo_octave]] written in spins σ = ±1 and solved by single-spin-flip annealing, as an Ising machine would.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.en],
                ['Variables', 'N = n + K spins (n items, K slack bits)'],
                ['Memory', 'O(N²)'],
              ),
            ],
          },
          {
            heading: 'Formulas',
            blocks: [
              formula(
                'zᵢ = (1 + σᵢ) / 2,   σᵢ ∈ {−1, +1}',
                'H(σ) = ½ σᵀJσ + hᵀσ + E₀',
                'J = ½ Q,   h = ½ Q·1 + ½ c',
                'ΔHⱼ = −2 σⱼ gⱼ,   g = h + Jσ',
              ),
              p(
                'H equals the QUBO energy for every σ, so its minimum is still the knapsack optimum when P > max v. Unlike [[sa]], the slack bits are ordinary spins: the entry shows what the formulation costs. The packing is decoded, then repaired if it is too heavy.',
              ),
            ],
          },
          {
            heading: 'Parameters',
            blocks: [
              params('en', [
                ['ising.penalty', 'auto', PENALTY.en],
                ['ising.restarts', '5', 'Independent annealing runs'],
                ['ising.steps_factor', '2000', 'Proposals per restart = factor · N'],
                ['ising.t0_factor', '100', 'Start temperature = factor · P · max w'],
                ['ising.t_end_factor', '1', 'End temperature = factor · P · max w'],
                ['ising.repeats', '1', REPEATS.en],
              ]),
            ],
          },
        ],
      },
      fr: {
        title: "Modèle d'Ising et recuit",
        lead: 'Le QUBO de [[qubo_octave]] écrit en spins σ = ±1 et résolu par recuit spin par spin, comme le ferait une machine d’Ising.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.fr],
                ['Variables', "N = n + K spins (n objets, K bits d'écart)"],
                ['Mémoire', 'O(N²)'],
              ),
            ],
          },
          {
            heading: 'Formules',
            blocks: [
              formula(
                'zᵢ = (1 + σᵢ) / 2,   σᵢ ∈ {−1, +1}',
                'H(σ) = ½ σᵀJσ + hᵀσ + E₀',
                'J = ½ Q,   h = ½ Q·1 + ½ c',
                'ΔHⱼ = −2 σⱼ gⱼ,   g = h + Jσ',
              ),
              p(
                "H vaut l'énergie du QUBO pour tout σ : son minimum reste l'optimum du sac quand P > max v. Contrairement à [[sa]], les bits d'écart sont des spins ordinaires : cette entrée montre ce que coûte la formulation. La solution est décodée, puis réparée si elle est trop lourde.",
              ),
            ],
          },
          {
            heading: 'Paramètres',
            blocks: [
              params('fr', [
                ['ising.penalty', 'auto', PENALTY.fr],
                ['ising.restarts', '5', 'Recuits indépendants'],
                ['ising.steps_factor', '2000', 'Propositions par redémarrage = facteur · N'],
                ['ising.t0_factor', '100', 'Température de départ = facteur · P · max w'],
                ['ising.t_end_factor', '1', 'Température finale = facteur · P · max w'],
                ['ising.repeats', '1', REPEATS.fr],
              ]),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-qubo_octave',
    category: 'algorithms',
    group: 'docs.group.heuristic',
    algo: 'qubo_octave',
    text: {
      en: {
        title: 'QUBO Octave with tabu search',
        lead: 'Writes the capacity limit as a penalty with slack bits, then minimises it with a multi-start tabu search. Runs in GNU Octave and Python.',
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.en],
                ['Variables', 'n + K bits (n items, K slack bits)'],
                ['Requires', 'Integer capacity'],
              ),
            ],
          },
          {
            heading: 'Formulas',
            blocks: [
              formula(
                'f(x, s) = −Σ vᵢ xᵢ + P · (Σ wᵢ xᵢ + s − C)²',
                'K = max(1, ⌈log₂(C + 1)⌉) slack bits',
                'slack-optimal: E(x) = −V(x) + P · max(0, W(x) − C)²',
                'tabu tenure T = tenure_min + round(N / 10)',
              ),
              p(
                'In slack-optimal mode the slack always takes its best value, so only item bits are flipped. All-bits mode flips any of the n + K bits and gets stuck in deep local minima more often. The decoded packing is repaired if it is too heavy.',
              ),
            ],
          },
          {
            heading: 'Parameters',
            blocks: [
              params('en', [
                ['qubo_octave.penalty', 'auto', PENALTY.en],
                [
                  'qubo_octave.tabu.mode',
                  'slack-optimal',
                  '`slack-optimal` (item bits) or `all-bits` (any of the n + K bits)',
                ],
                ['qubo_octave.tabu.restarts', '20', 'Independent random starts'],
                ['qubo_octave.tabu.max_iter_factor', '100', 'Iterations per restart = factor · N'],
                [
                  'qubo_octave.tabu.stall_factor',
                  '20',
                  'A restart ends after factor · N iterations without improving',
                ],
                ['qubo_octave.tabu.tenure_min', '10', 'Base of the tabu tenure T'],
                ['qubo_octave.repeats', '1', REPEATS.en],
              ]),
              p('N is the number of searched bits: n in slack-optimal mode, n + K in all-bits mode.'),
            ],
          },
        ],
      },
      fr: {
        title: 'QUBO Octave avec recherche tabou',
        lead: "Écrit la limite de capacité comme une pénalité avec des bits d'écart, puis la minimise par une recherche tabou à départs multiples. Tourne sous GNU Octave et Python.",
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.fr],
                ['Variables', "n + K bits (n objets, K bits d'écart)"],
                ['Exige', 'Capacité entière'],
              ),
            ],
          },
          {
            heading: 'Formules',
            blocks: [
              formula(
                'f(x, s) = −Σ vᵢ xᵢ + P · (Σ wᵢ xᵢ + s − C)²',
                "K = max(1, ⌈log₂(C + 1)⌉) bits d'écart",
                'slack-optimal : E(x) = −V(x) + P · max(0, W(x) − C)²',
                'durée tabou T = tenure_min + round(N / 10)',
              ),
              p(
                "En mode slack-optimal, l'écart prend toujours sa meilleure valeur : seuls les bits des objets changent. Le mode all-bits change n'importe lequel des n + K bits et reste plus souvent bloqué dans des minima locaux profonds. La solution décodée est réparée si elle est trop lourde.",
              ),
            ],
          },
          {
            heading: 'Paramètres',
            blocks: [
              params('fr', [
                ['qubo_octave.penalty', 'auto', PENALTY.fr],
                [
                  'qubo_octave.tabu.mode',
                  'slack-optimal',
                  "`slack-optimal` (bits des objets) ou `all-bits` (n'importe lequel des n + K bits)",
                ],
                ['qubo_octave.tabu.restarts', '20', 'Départs aléatoires indépendants'],
                ['qubo_octave.tabu.max_iter_factor', '100', 'Itérations par départ = facteur · N'],
                [
                  'qubo_octave.tabu.stall_factor',
                  '20',
                  'Un départ finit après facteur · N itérations sans progrès',
                ],
                ['qubo_octave.tabu.tenure_min', '10', 'Base de la durée tabou T'],
                ['qubo_octave.repeats', '1', REPEATS.fr],
              ]),
              p('N est le nombre de bits explorés : n en mode slack-optimal, n + K en mode all-bits.'),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-qubo_matlab',
    category: 'algorithms',
    group: 'docs.group.heuristic',
    algo: 'qubo_matlab',
    text: {
      en: {
        title: 'QUBO MATLAB with tabu search',
        lead: 'The method of [[qubo_octave]] with its defaults fixed: penalty max vᵢ + 1 and the slack-optimal search only. It returns the same packing on every instance.',
        sections: [
          {
            blocks: [
              p(
                "Its MATLAB code also carries, switched off, the solvers of MATLAB's Quantum Computing support package. Formulas and settings: [QUBO Octave with tabu search](#algo-qubo_octave).",
              ),
              params('en', [
                [
                  'qubo_matlab.tabu.*',
                  'as QUBO Octave',
                  'Same keys and defaults as `qubo_octave.tabu.*`, without `mode`',
                ],
                ['qubo_matlab.repeats', '1', REPEATS.en],
              ]),
            ],
          },
        ],
      },
      fr: {
        title: 'QUBO MATLAB avec recherche tabou',
        lead: 'La méthode de [[qubo_octave]] avec ses défauts fixés : pénalité max vᵢ + 1 et la seule recherche slack-optimal. Elle rend la même solution sur chaque instance.',
        sections: [
          {
            blocks: [
              p(
                'Son code MATLAB contient aussi, désactivés, les solveurs du support package Quantum Computing de MATLAB. Formules et réglages : [QUBO Octave avec recherche tabou](#algo-qubo_octave).',
              ),
              params('fr', [
                [
                  'qubo_matlab.tabu.*',
                  'comme QUBO Octave',
                  'Mêmes clés et défauts que `qubo_octave.tabu.*`, sans `mode`',
                ],
                ['qubo_matlab.repeats', '1', REPEATS.fr],
              ]),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'algo-qubo_a10',
    category: 'algorithms',
    group: 'docs.group.heuristic',
    algo: 'qubo_a10',
    text: {
      en: {
        title: 'QUBO A10: QUBO with QAOA and greedy modules',
        lead: "Meant for quantum-computing experiments. Its active path is [[qubo_matlab]]'s tabu search; a simulated QAOA and a greedy solver sit next to it, switched off in the code.",
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.en],
                ['QAOA time', 'O(evaluations · p · N · 2ᴺ)'],
                ['QAOA memory', 'O(N · 2ᴺ)'],
                ['QAOA requires', 'N = n + K ≤ `qubo_a10.qaoa.max_qubits`'],
              ),
            ],
          },
          {
            heading: 'QAOA, simulated',
            blocks: [
              formula(
                'Ẽ(z) = (E(z) − Emin) / (Emax − Emin)',
                'start |+⟩ on N qubits, then p layers:',
                '  cost phase e^(−iγ Ẽ), then mixer e^(−iβ X) on every qubit',
                'F(γ, β) = Σ |ψ_z|² · Ẽ(z), minimised on a G × G grid, then refined',
                '`shots` samples; the lowest-energy one is decoded and repaired',
              ),
            ],
          },
          {
            heading: 'Parameters',
            blocks: [
              params('en', [
                [
                  'qubo_a10.tabu.*',
                  'as QUBO Octave, without `mode`',
                  'The active tabu path (penalty max vᵢ + 1, slack-optimal)',
                ],
                ['qubo_a10.qaoa.layers', '2', 'QAOA depth p'],
                ['qubo_a10.qaoa.shots', '200', 'Samples of the final state'],
                ['qubo_a10.qaoa.grid', '12', 'Grid points per angle (G)'],
                ['qubo_a10.qaoa.refine', '4', 'Coordinate-search rounds'],
                ['qubo_a10.qaoa.max_qubits', '20', 'Largest N = n + K accepted'],
                ['qubo_a10.repeats', '1', REPEATS.en],
              ]),
            ],
          },
        ],
      },
      fr: {
        title: 'QUBO A10 : QUBO avec modules QAOA et glouton',
        lead: "Prévu pour les expériences d'informatique quantique. Son chemin actif est la recherche tabou de [[qubo_matlab]] ; un QAOA simulé et un solveur glouton sont à côté, désactivés dans le code.",
        sections: [
          {
            blocks: [
              facts(
                ['Type', HEUR.fr],
                ['Temps QAOA', 'O(évaluations · p · N · 2ᴺ)'],
                ['Mémoire QAOA', 'O(N · 2ᴺ)'],
                ['QAOA exige', 'N = n + K ≤ `qubo_a10.qaoa.max_qubits`'],
              ),
            ],
          },
          {
            heading: 'QAOA, simulé',
            blocks: [
              formula(
                'Ẽ(z) = (E(z) − Emin) / (Emax − Emin)',
                'départ |+⟩ sur N qubits, puis p couches :',
                '  phase de coût e^(−iγ Ẽ), puis mélangeur e^(−iβ X) sur chaque qubit',
                'F(γ, β) = Σ |ψ_z|² · Ẽ(z), minimisée sur une grille G × G, puis affinée',
                '`shots` tirages ; celui de plus basse énergie est décodé et réparé',
              ),
            ],
          },
          {
            heading: 'Paramètres',
            blocks: [
              params('fr', [
                [
                  'qubo_a10.tabu.*',
                  'comme QUBO Octave, sans `mode`',
                  'Le chemin tabou actif (pénalité max vᵢ + 1, slack-optimal)',
                ],
                ['qubo_a10.qaoa.layers', '2', 'Profondeur p du QAOA'],
                ['qubo_a10.qaoa.shots', '200', "Tirages de l'état final"],
                ['qubo_a10.qaoa.grid', '12', 'Points de grille par angle (G)'],
                ['qubo_a10.qaoa.refine', '4', 'Tours de recherche par coordonnées'],
                ['qubo_a10.qaoa.max_qubits', '20', 'Plus grand N = n + K accepté'],
                ['qubo_a10.repeats', '1', REPEATS.fr],
              ]),
            ],
          },
        ],
      },
    },
  },
  qaoaTopic(
    'qaoa',
    {
      title: 'QAOA: QUBO solved by a simulated QAOA',
      lead: 'Meant for quantum-computing experiments: the knapsack as a QUBO (the model of [[qubo_octave]]), solved by a QAOA simulated on a state vector. Not offered on the Run page: an instance above `max_qubits` stops the whole run.',
      note: 'A commented block in the code calls the MATLAB Quantum Computing package instead: `knapsack2qubo`, then `solve` with `qaoa`.',
    },
    {
      title: 'QAOA : QUBO résolu par un QAOA simulé',
      lead: "Prévu pour les expériences d'informatique quantique : le sac à dos en QUBO (le modèle de [[qubo_octave]]), résolu par un QAOA simulé sur un vecteur d'état. Pas proposé sur la page Run : une instance au-delà de `max_qubits` arrête tout le run.",
      note: 'Un bloc commenté du code appelle à la place le package MATLAB Quantum Computing : `knapsack2qubo`, puis `solve` avec `qaoa`.',
    },
  ),
  qaoaTopic(
    'qaoa_a10',
    {
      title: 'QAOA A10: QAOA with its own QUBO module',
      lead: 'Same code as [[qaoa]]; its QUBO comes from its own module `knapsack2qubo_a10` (the model of [[qubo_matlab]]), which carries a greedy call switched off in the code. Not offered on the Run page.',
    },
    {
      title: 'QAOA A10 : QAOA avec son propre module QUBO',
      lead: 'Même code que [[qaoa]] ; son QUBO vient de son propre module `knapsack2qubo_a10` (le modèle de [[qubo_matlab]]), qui porte un appel glouton désactivé dans le code. Pas proposé sur la page Run.',
    },
  ),
];
