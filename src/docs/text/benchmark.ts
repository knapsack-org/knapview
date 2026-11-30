import type { DocTexts } from '../widgets';

export const BENCHMARK: DocTexts = {
  'W-22': {
    en: {
      goal: 'Which instance sizes does the run cover? The histogram shows how the number of items n is spread over the instances, so every other result can be read knowing the sizes behind it. The generator grows n linearly from `min_items` to `max_items`, so the expected profile is flat.',
      parameters: [
        { name: 'Chart type', value: 'Histogram (vertical bars), one bar per size interval.' },
        { name: 'Input', value: '`n` of every instance in `instances[]`.' },
        {
          name: 'Bins',
          value:
            'About 10 equal-width intervals with round bounds chosen by D3 (`bin().thresholds(10)`). For sizes 10 to 48: 8 bins of width 5 (10–15, 15–20, …, 45–50). A bin includes its lower bound and excludes its upper bound.',
        },
        { name: 'x axis', value: 'Items (n), linear.' },
        { name: 'y axis', value: 'Number of instances, linear from 0, integer ticks.' },
        { name: 'Marks', value: 'Empty bins are not drawn. Tooltip: interval and count.' },
        { name: 'Colour', value: 'A single colour: there is no category to encode.' },
        {
          name: 'Data and exports',
          value:
            'Actions menu → Data table: instance id and n. Export: CSV, Excel, LaTeX table, SVG, PNG, LaTeX chart (pgfplots).',
        },
      ],
      representation: [
        'One numeric variable over many observations (100 instances) is a histogram: it shows the shape of the distribution (flat, skewed, gaps) at a glance. One bar per instance would be 100 thin bars; a box plot would hide the flat shape.',
        'Linear axes: n spans a narrow range and counts start at zero, so bar heights compare directly.',
        'Reading: with the default parameters every bin holds 12 or 13 instances (10 in the last, which is cut at 48), which confirms the linear growth of n. A missing bar would show sizes the run does not cover.',
        'The split by family is in W-60 and the weight/capacity check in W-61, both on the Instances, Correlation page, so this chart stays one-dimensional.',
      ],
    },
    fr: {
      goal: 'Quelles tailles d’instance le run couvre-t-il ? L’histogramme montre la répartition du nombre d’objets n sur les instances, pour lire tous les autres résultats en connaissant les tailles qui les sous-tendent. Le générateur fait croître n linéairement de `min_items` à `max_items` : le profil attendu est plat.',
      parameters: [
        {
          name: 'Type de graphique',
          value: 'Histogramme (barres verticales), une barre par intervalle de taille.',
        },
        { name: 'Entrée', value: '`n` de chaque instance de `instances[]`.' },
        {
          name: 'Classes',
          value:
            'Environ 10 intervalles de même largeur, aux bornes rondes choisies par D3 (`bin().thresholds(10)`). Pour des tailles de 10 à 48 : 8 classes de largeur 5 (10–15, 15–20, …, 45–50). Une classe inclut sa borne basse et exclut sa borne haute.',
        },
        { name: 'Axe x', value: 'Objets (n), linéaire.' },
        { name: 'Axe y', value: 'Nombre d’instances, linéaire depuis 0, graduations entières.' },
        {
          name: 'Marques',
          value: 'Les classes vides ne sont pas dessinées. Infobulle : intervalle et effectif.',
        },
        { name: 'Couleur', value: 'Une seule couleur : il n’y a pas de catégorie à coder.' },
        {
          name: 'Données et exports',
          value:
            'Menu d’actions → Tableau des données : identifiant et n de chaque instance. Export : CSV, Excel, tableau LaTeX, SVG, PNG, graphique LaTeX (pgfplots).',
        },
      ],
      representation: [
        'Une variable numérique sur de nombreuses observations (100 instances) : un histogramme. Il montre d’un coup d’œil la forme de la distribution (plate, asymétrique, trous). Une barre par instance ferait 100 barres fines ; une boîte à moustaches cacherait la forme plate.',
        'Axes linéaires : n varie sur une plage étroite et les effectifs partent de zéro, donc les hauteurs se comparent directement.',
        'Lecture : avec les paramètres par défaut, chaque classe contient 12 ou 13 instances (10 dans la dernière, coupée à 48), ce qui confirme la croissance linéaire de n. Une barre manquante signalerait des tailles non couvertes.',
        'La répartition par famille est dans W-60 et le contrôle poids/capacité dans W-61, sur la page Instances, Corrélation : ce graphique reste à une dimension.',
      ],
    },
  },
};
