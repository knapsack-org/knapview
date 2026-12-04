import { formula, list, p, type Topic } from '../topics';

// Sources: ADR 0028 (account types, credits), 0033 (limits, computers); the values come from ACCOUNT_RULES.
export const ACCOUNT_TOPICS: Topic[] = [
  {
    id: 'account-types',
    category: 'account',
    group: 'docs.group.accountTypes',
    text: {
      en: {
        title: 'Compare account types',
        lead: 'Your account type sets how large a run can be, what it can use and how many credits you get each week. A run that asks for more than your type allows is refused, never cut down.',
        sections: [
          { heading: 'Limits per run', blocks: [{ kind: 'accountTable' }] },
          {
            blocks: [
              p(
                'Every type can also open, download and delete its own runs and upload run files. A use case’s item range applies to every type, even above the item cap.',
              ),
            ],
          },
        ],
      },
      fr: {
        title: 'Comparer les types de compte',
        lead: "Votre type de compte fixe la taille d'un run, ce qu'il peut utiliser et le nombre de crédits que vous recevez chaque semaine. Un run qui demande plus que votre type ne permet est refusé, jamais réduit.",
        sections: [
          { heading: 'Limites par run', blocks: [{ kind: 'accountTable' }] },
          {
            blocks: [
              p(
                "Chaque type peut aussi ouvrir, télécharger et supprimer ses propres runs, et importer des fichiers de run. La plage d'objets d'un cas d'usage vaut pour tous les types, même au-delà du plafond d'objets.",
              ),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'account-credits',
    category: 'account',
    group: 'docs.group.credits',
    text: {
      en: {
        title: 'Credits',
        lead: 'A run costs one credit per simulation and per environment. Pro and Premium accounts get credits every week; administrators have no limit.',
        sections: [
          {
            blocks: [
              formula('credits = simulations × environments'),
              list(
                '100 simulations on MATLAB and Python cost 200 credits.',
                'Credits are charged when the run is created. A run that costs more than you have left is refused.',
                'They are renewed every Monday at 00:00 UTC. Unused credits do not carry over.',
                'A failed run gives its credits back. A cancelled run keeps them charged.',
                'Settings shows how many credits you have left this week.',
              ),
            ],
          },
        ],
      },
      fr: {
        title: 'Crédits',
        lead: 'Un run coûte un crédit par simulation et par environnement. Les comptes Pro et Premium reçoivent des crédits chaque semaine ; les administrateurs n’ont pas de limite.',
        sections: [
          {
            blocks: [
              formula('crédits = simulations × environnements'),
              list(
                '100 simulations sur MATLAB et Python coûtent 200 crédits.',
                "Les crédits sont prélevés à la création du run. Un run qui coûte plus qu'il ne vous en reste est refusé.",
                'Ils sont renouvelés chaque lundi à 00:00 UTC. Les crédits non utilisés ne sont pas reportés.',
                'Un run en échec rend ses crédits. Un run annulé les garde prélevés.',
                'Les Paramètres indiquent combien de crédits il vous reste cette semaine.',
              ),
            ],
          },
        ],
      },
    },
  },
  {
    id: 'account-none',
    category: 'account',
    group: 'docs.group.accountTypes',
    text: {
      en: {
        title: 'Guests and accounts without a type',
        lead: 'You can look around without an account type, but not run simulations.',
        sections: [
          {
            blocks: [
              list(
                'Guests browse the showcase runs, read only, without signing in.',
                'A signed-in account without a type (a viewer) sees the showcase runs and its own runs, but cannot run simulations or upload run files.',
              ),
            ],
          },
        ],
      },
      fr: {
        title: 'Invités et comptes sans type',
        lead: 'Vous pouvez tout parcourir sans type de compte, mais pas lancer de simulations.',
        sections: [
          {
            blocks: [
              list(
                'Les invités parcourent les runs de démonstration, en lecture seule, sans se connecter.',
                'Un compte connecté sans type (un lecteur) voit les runs de démonstration et ses propres runs, mais ne peut ni lancer de simulations ni importer de fichiers de run.',
              ),
            ],
          },
        ],
      },
    },
  },
];
