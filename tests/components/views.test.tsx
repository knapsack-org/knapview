import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { LoadedRun } from '@/data/load';
import type { Locale } from '@/domain/format';
import { LanguageProvider } from '@/i18n/useT';
import { RunsProvider, showOnly } from '@/state/RunsProvider';
import { AlgorithmView } from '@/views/AlgorithmView';
import { AlgorithmsView, W20SummaryTable } from '@/views/AlgorithmsView';
import { ActiveView } from '@/views/BenchmarkView';
import { CompareView } from '@/views/CompareView';
import { CorrelationView, filterInstances, InstancesView, type InstanceFilter } from '@/views/InstancesView';
import { InstanceView } from '@/views/InstanceView';
import { SelectView } from '@/views/SimulationView';
import { QuboView } from '@/views/QuboView';
import { SettingsView, settingsTab, tabForKey } from '@/views/SettingsView';
import { DocsView } from '@/views/DocsView';
import { WIDGET_DOCS } from '@/docs/widgets';
import { ALGORITHM_TOPICS } from '@/docs/text/topics-algorithms';
import { SIMULATION_TOPICS } from '@/docs/text/topics-simulation';
import { ACCOUNT_TOPICS } from '@/docs/text/topics-account';
import type { TopicText } from '@/docs/topics';
import { en } from '@/i18n/en';
import { PALETTES, PALETTE_BOOT_SCRIPT } from '@/state/palette-boot';
import { ChipText, PageSkeleton } from '@/components/bits';
import { DataTable, pageNumbers } from '@/components/DataTable';
import { Shell } from '@/components/Shell';
import { AlgorithmsConfig, EnvironmentsConfig, algoItemsOfRun, envInfoOfRun } from '@/components/config';
import { loadFixture } from '../helpers';

// The views only need links and the current query string from the router.
const query = vi.hoisted(() => ({ current: '', hash: '' }));
vi.mock('react-router', () => ({
  Link: (props: { to: string; className?: string; children?: ReactNode }) =>
    createElement('a', { href: props.to, className: props.className }, props.children),
  useLocation: () => ({ pathname: '/simulation/active', hash: query.hash }),
  useNavigate: () => () => undefined,
  useSearchParams: () => [new URLSearchParams(query.current)],
}));

const TOPICS = [...ALGORITHM_TOPICS, ...SIMULATION_TOPICS, ...ACCOUNT_TOPICS];
const matlab = loadFixture('matlab');
const python = loadFixture('python');

function render(view: ReactNode, runs: LoadedRun[], locale: Locale = 'en', search = '', hash = ''): string {
  query.current = search;
  query.hash = hash;
  return renderToStaticMarkup(
    <LanguageProvider initial={locale}>
      <RunsProvider initial={runs}>{view}</RunsProvider>
    </LanguageProvider>,
  );
}

const widgetIds = (html: string): string[] =>
  [...new Set(html.match(/id="(W-\d\d)-title"/g)?.map((m) => m.slice(4, 8)) ?? [])].sort();
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `W-${from + i}`);

describe('pages show their widgets for the active run (FR-05)', () => {
  it('Active: W-14 (W-22 is hidden); Select: W-15 (W-10 only signed in)', () => {
    expect(widgetIds(render(<ActiveView />, [python]))).toEqual(['W-14']);
    expect(widgetIds(render(<SelectView />, [python]))).toEqual(['W-15']);
  });

  it('Algorithms: W-30 first, the optimal count as a bar with its figures, no Method column', () => {
    const html = render(<AlgorithmsView />, [python]);
    const w30 = html.slice(html.indexOf('id="W-30-title"'), html.indexOf('id="W-31-title"'));
    expect(w30).toContain('44 / 100'); // QUBO optimal count
    expect(w30).toMatch(/style="width:44%;background:/); // its bar
    expect(w30).not.toContain('>Method');
    expect(w30).not.toContain('summary figures differ'); // the reference run is consistent
  });

  it('W-30 keeps its Algorithm column in view: every row has a colour of its own for the sticky cell', () => {
    const html = render(<W20SummaryTable run={python.run} full={python.run} />, [python]);
    const rows = python.run.algorithms.length;
    expect(html.match(/<td class="[^"]*\bbg-inherit sticky -left-px\b/g)).toHaveLength(rows);
    expect(html.match(/<tr class="bg-card odd:bg-background hover:bg-accent"/g)).toHaveLength(rows);
    expect(html.match(/<th scope="col" class="[^"]*\bbg-muted z-20 sticky -left-px\b/g)).toHaveLength(1);
  });

  it('W-30 warns when the summary differs from the instances, also for an algorithm hidden in W-14', () => {
    const { run } = python;
    const wrong = {
      ...run,
      summary: {
        ...run.summary,
        algorithms: { ...run.summary.algorithms, sa: { ...run.summary.algorithms.sa!, num_optimal: 99 } },
      },
    };
    const shown = showOnly(wrong, new Set(['sa']));
    expect(shown.algorithms).not.toContain('sa');
    const html = render(<W20SummaryTable run={shown} full={wrong} />, [python]);
    expect(html).toContain('1 summary figures differ');
    expect(html).toContain('sa.num_optimal: 99 ≠');
  });

  it('Algorithms: no selection checkboxes (they are in W-14)', () => {
    const html = render(<AlgorithmsView />, [python]);
    expect(html).not.toContain('type="checkbox"');
  });

  it('pages start with their first widget: no intro or hint above it', () => {
    const html = render(<AlgorithmsView />, [python]);
    expect(html).not.toContain('How do the algorithms compare on quality and on time?');
    expect(html).not.toContain('algorithms shown.'); // nothing hidden: no selection note
  });

  it('Algorithms: W-30 to W-40 (W-20 and W-41 are retired)', () => {
    expect(widgetIds(render(<AlgorithmsView />, [python])).sort()).toEqual(range(30, 40));
  });

  it('Algorithm detail: W-50 to W-55, for the algorithm named in the query string', () => {
    const html = render(<AlgorithmView />, [python], 'en', 'id=bnb');
    expect(widgetIds(html)).toEqual(range(50, 55));
    expect(html).toContain('Branch and Bound');
    expect(html).toContain('Exact depth-first search over take/skip decisions'); // the run's description
    expect(html).toContain('The node limit was never reached');
  });

  it('Algorithm detail: W-50 leads with the optimal count, the type as a badge', () => {
    const html = render(<AlgorithmView />, [python], 'en', 'id=qubo_octave');
    expect(html).toContain('Optimal solutions found');
    expect(html).toContain('/ 100 instances');
    expect(html).toContain('>Heuristic</span>');
    expect(html).toContain('max 4.80');
    expect(html).toMatch(/id="W-50-title"[\s\S]*?<select/); // the algorithm selector sits in W-50
  });

  it('Algorithm detail: an exact method states that every gap is zero', () => {
    expect(render(<AlgorithmView />, [python], 'en', 'id=dp')).toContain('100 % optimal');
  });

  it('Algorithm detail: an unknown id falls back to the first algorithm with a warning', () => {
    expect(render(<AlgorithmView />, [python], 'en', 'id=nope')).toContain('is not in this run');
  });

  it('Instances: W-62 to W-64; Correlation: W-60, W-61', () => {
    expect(widgetIds(render(<InstancesView />, [python])).sort()).toEqual(range(62, 64));
    expect(widgetIds(render(<CorrelationView />, [python]))).toEqual(['W-60', 'W-61']);
  });

  it('Instance detail: W-70 to W-76, for the instance named in the query string', () => {
    const html = render(<InstanceView />, [python], 'en', 'id=96');
    expect(widgetIds(html)).toEqual(range(70, 76));
    expect(html).toContain('Instance 96');
    expect(html).toContain('of 2,609 total weight');
    expect(html).toMatch(
      /<nav aria-label="Other instances"[^>]*>.*?<select[\s\S]*?<a href="\/instances\/details\?id=95"/,
    ); // selector, previous / next beside the facts
  });

  it('Compare Algorithms: W-80 to W-89', () => {
    const html = render(<QuboView />, [python]);
    expect(widgetIds(html)).toEqual(range(80, 89));
    expect(html).toContain('Same gap on all 100 instances');
  });

  it('Compare: W-90 to W-95 when both runs are loaded (FR-06)', () => {
    const html = render(<CompareView />, [matlab, python]);
    expect(widgetIds(html)).toEqual(range(90, 95));
    expect(html).toContain('Differences (30)');
    expect(html).toContain('Both runs find the same value');
  });

  it('Active: W-14 in the W-11 layout, instances read only, one environment, one checkbox per algorithm', () => {
    const html = render(<ActiveView />, [matlab]);
    const w14 = html.slice(html.indexOf('id="W-14-title"'));
    for (const text of ['Instances', 'Environments', 'Algorithms', '10 to 48']) expect(w14).toContain(text);
    const radios = w14.match(/<input type="radio"[^>]*>/g) ?? [];
    expect(radios).toHaveLength(1); // only the loaded environment (MATLAB), chosen; Python has no column
    expect(radios[0]).toContain('checked=""');
    expect(w14).not.toContain('data-env="python"');
    expect(w14).toMatch(/<h3 class="sr-only">Environments<\/h3>/); // the table's first cell names it on screen
    const boxes = w14.match(/<input type="checkbox"[^>]*>/g) ?? [];
    expect(boxes).toHaveLength(matlab.run.algorithms.length);
    expect(boxes.filter((b) => b.includes('disabled=""'))).toHaveLength(1); // dp
    expect(w14).not.toContain('>Edit<'); // settings are read only here
    expect(render(<ActiveView />, [])).toContain('No simulation yet.');
  });
});

describe('empty states and active run (FR-04)', () => {
  it('analysis pages ask for a run when none is loaded', () => {
    for (const view of [
      <CorrelationView key="c" />,
      <AlgorithmsView key="a" />,
      <InstancesView key="i" />,
      <QuboView key="q" />,
    ]) {
      expect(render(view, [])).toContain('No run is loaded');
    }
  });

  it('Compare needs both runs', () => {
    expect(render(<CompareView />, [python])).toContain('needs both a MATLAB run and a Python run');
  });

  it('pages follow the active run (the first one given)', () => {
    const chosen = (html: string) =>
      html.match(/<input type="radio"[^>]*aria-label="(\w+)"[^>]*checked=""/)?.[1];
    expect(chosen(render(<ActiveView />, [matlab, python]))).toBe('MATLAB');
    expect(chosen(render(<ActiveView />, [python, matlab]))).toBe('Python');
  });
});

describe('language (FR-07)', () => {
  it('renders the pages in French', () => {
    const html = render(<AlgorithmsView />, [python], 'fr');
    expect(html).toContain('Synthèse par algorithme');
    expect(render(<InstancesView />, [python], 'fr')).toContain('title="Fortement corrélées"'); // family chip tooltip
    expect(html).not.toContain('Summary per algorithm');
  });
});

describe('instance filters (W-62)', () => {
  const { run } = python;
  const all: InstanceFilter = { family: 'all', nMin: 0, nMax: 1000, outcome: 'all', search: '' };

  it('filters by family, size, outcome and id', () => {
    expect(filterInstances(run, all)).toHaveLength(100);
    expect(filterInstances(run, { ...all, family: 'uncorrelated' })).toHaveLength(34);
    expect(filterInstances(run, { ...all, outcome: 'nonOptimal' })).toHaveLength(98);
    expect(filterInstances(run, { ...all, outcome: 'allOptimal' })).toHaveLength(2);
    expect(filterInstances(run, { ...all, search: '96' }).map((i) => i.id)).toEqual([96]);
    expect(filterInstances(run, { ...all, nMin: 48 }).every((i) => i.n >= 48)).toBe(true);
  });

  it('leaves one facet out so its choices can show their counts', () => {
    const f: InstanceFilter = {
      ...all,
      family: 'strongly_correlated',
      nMin: 30,
      nMax: 48,
      outcome: 'nonOptimal',
    };
    expect(filterInstances(run, f)).toHaveLength(16);
    const byFamily = filterInstances(run, f, 'family');
    expect(
      ['uncorrelated', 'weakly_correlated', 'strongly_correlated'].map(
        (fam) => byFamily.filter((i) => i.family === fam).length,
      ),
    ).toEqual([17, 16, 16]);
    expect(filterInstances(run, f, 'outcome')).toHaveLength(16); // every large SC instance has a non-optimal result
  });

  it('W-62 shows counts per choice, the size histogram and no active filter at first', () => {
    const html = render(<InstancesView />, [python]);
    expect(html).toMatch(/aria-pressed="true"[^>]*>.*?>All<.*?>100</);
    expect(html).toContain('No filter');
    expect(html).toContain('100 of 100 instances shown');
    expect(html).toMatch(/<svg role="img" aria-label="Instances per size band, 10 to 48 items/);
  });
});

describe('shell and settings', () => {
  it('names the current page in the top bar and lists Settings in the menu', () => {
    const html = render(<Shell>content</Shell>, [python]); // usePathname is mocked to '/simulation/active'
    expect(html).toMatch(/<h1[^>]*>Active simulation<\/h1>/);
    expect(html).toContain('href="/settings"');
    expect(html).not.toContain('aria-label="Active run"'); // the run is chosen in W-14 only
  });

  it('Settings: five tabs, the one in the address selected and shown; an unknown one opens General', () => {
    const html = render(<SettingsView />, [], 'en', 'tab=appearance');
    expect(html.match(/role="tab"/g)).toHaveLength(5);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html).toMatch(
      /id="settings-tab-appearance"[^>]*aria-selected="true" aria-controls="settings-panel" tabindex="0"/,
    );
    expect(html).toMatch(/id="settings-panel" role="tabpanel" aria-labelledby="settings-tab-appearance"/);
    expect(html).not.toContain('name="language"');
    for (const v of [null, '', 'nope']) expect(settingsTab(v)).toBe('general');
    expect(render(<SettingsView />, [], 'en', 'tab=nope')).toContain('name="language"');
  });

  it('Settings: Upgrade and About say they are empty, Simulation that it needs the server, in both languages', () => {
    for (const [tab, en, fr] of [
      ['simulation', 'not connected to', 'pas connecté'],
      ['upgrade', 'Nothing to upgrade yet', 'Aucune mise à niveau'],
      ['about', 'Nothing to read yet', 'Rien à lire'],
    ]) {
      expect(render(<SettingsView />, [], 'en', `tab=${tab}`)).toContain(en);
      expect(render(<SettingsView />, [], 'fr', `tab=${tab}`)).toContain(fr);
    }
  });

  it('Settings: the arrow keys wrap around, Home and End go to the ends, other keys do nothing', () => {
    expect(tabForKey('general', 'ArrowRight')).toBe('appearance');
    expect(tabForKey('about', 'ArrowRight')).toBe('general');
    expect(tabForKey('general', 'ArrowLeft')).toBe('about');
    expect(tabForKey('upgrade', 'Home')).toBe('general');
    expect(tabForKey('upgrade', 'End')).toBe('about');
    for (const key of ['Tab', 'Enter', 'ArrowDown', 'toString']) expect(tabForKey('general', key)).toBeNull();
  });

  it('offers both languages, the current one checked', () => {
    const html = render(<SettingsView />, [], 'fr');
    expect(html).toContain('English');
    expect(html).toMatch(/checked="" value="fr"/);
    expect(html).toContain('Langue');
  });
});

describe('themes', () => {
  it('offers the 20 palettes in a dropdown, the default one selected while prerendering', () => {
    const html = render(<SettingsView />, [], 'en', 'tab=appearance');
    expect(html.match(/<option /g)).toHaveLength(20);
    expect(html).toMatch(/<option value="zinc-minimal" selected="">Zinc Minimal<\/option>/);
    expect(html).toContain('>Espresso Gold</option>');
    expect(html).toContain('data-palette="zinc-minimal"'); // swatches of the chosen palette
  });

  it('every palette has light and dark colours in globals.css', () => {
    const css = readFileSync(fileURLToPath(new URL('../../src/globals.css', import.meta.url)), 'utf8');
    for (const p of PALETTES) {
      expect(css).toContain(`[data-palette='${p}'] {`);
      expect(css).toContain(`[data-palette='${p}'] .dark {`);
    }
  });

  it('boot script applies a saved palette and ignores unknown values', () => {
    const run = (saved: string | null) => {
      const html = { dataset: {} as Record<string, string> };
      new Function('localStorage', 'document', PALETTE_BOOT_SCRIPT)(
        { getItem: () => saved },
        { documentElement: html },
      );
      return html.dataset.palette;
    };
    expect(run('ocean-blue')).toBe('ocean-blue');
    expect(run('evil" onload="x')).toBeUndefined();
    expect(run(null)).toBeUndefined();
  });
});

describe('algorithm chips', () => {
  it('shows algorithms as chips with short names in tiles, charts and tables', () => {
    const html = render(<AlgorithmsView />, [python]) + render(<InstancesView />, [python]);
    expect(html).toMatch(
      /<span data-chip="" title="Branch and Bound \(Dantzig Bound, Depth-First\)"[^>]*>BnB<\/span>/,
    ); // W-30 chip, full name on hover
    expect(html).toContain('>QUBO MATLAB</text>'); // chart chip
    expect(html).toContain('<title>QUBO MATLAB + Tabu Search (slack-optimal)</title>'); // chart chip hover text
    expect(html).toContain('<title>Strongly correlated</title>'); // family chip in a chart
    expect(html).not.toMatch(/>bnb</); // the raw id is never shown as text
  });

  it('puts chips inside sentences, lists included', () => {
    const html = render(<ChipText template="Only in A: {a}." algos={{ a: ['dp', 'ilp'] }} />, [python]);
    expect(html).toMatch(/Only in A: <span[^>]*>DP<\/span> <span[^>]*>ILP<\/span>\./);
  });
});

describe('widget documentation', () => {
  const docLinks = (html: string) => [...html.matchAll(/href="\/docs#(W-\d\d)"/g)].map((m) => m[1]);

  it('every widget links to its entry from its info button', () => {
    expect(docLinks(render(<ActiveView />, [python]))).toEqual(['W-14']);
    expect(docLinks(render(<AlgorithmsView />, [python])).sort()).toEqual(range(30, 40));
    expect(docLinks(render(<SelectView />, [matlab]))).toEqual(['W-15']);
  });

  it('every widget id on a page has an entry whose title key exists', () => {
    const ids = WIDGET_DOCS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of WIDGET_DOCS) expect(en).toHaveProperty([d.title]);
    for (const [view, search] of [
      [<ActiveView key="b" />, ''],
      [<AlgorithmView key="a" />, 'id=qubo_octave'],
      [<InstanceView key="i" />, 'id=96'],
      [<QuboView key="q" />, ''],
    ] as const)
      for (const id of widgetIds(render(view, [python], 'en', search))) expect(ids).toContain(id);
  });

  it('no entry or text names a hidden or retired widget', () => {
    for (const id of ['W-20', 'W-22', 'W-41']) {
      expect(WIDGET_DOCS.map((d) => d.id)).not.toContain(id);
      for (const locale of ['en', 'fr'] as const)
        for (const hash of ['', '#widgets'])
          expect(render(<DocsView />, [], locale, '', hash)).not.toContain(id);
      expect(JSON.stringify(en)).not.toContain(id);
    }
  });

  it('every entry is written, in both languages', () => {
    for (const d of WIDGET_DOCS) {
      if (!d.text) throw new Error(`${d.id} has no text in src/docs/text/`);
      for (const text of Object.values(d.text)) {
        expect(text.goal.length).toBeGreaterThan(0);
        expect(text.parameters.length).toBeGreaterThan(0);
        expect(text.representation.length).toBeGreaterThan(0);
      }
      expect(d.text.en.parameters.length).toBe(d.text.fr.parameters.length);
    }
    for (const tp of TOPICS) {
      const shape = (x: TopicText) =>
        x.sections.map((s) =>
          s.blocks.map((b) => (b.kind === 'table' ? `table${b.rows.length}x${b.head.length}` : b.kind)),
        );
      expect(shape(tp.text.fr), tp.id).toEqual(shape(tp.text.en));
    }
  });
});

describe('documentation page (concept C)', () => {
  const docs = (hash = '', locale: Locale = 'en') => render(<DocsView />, [], locale, '', hash);
  const title = (html: string) =>
    html.match(/<h2 id="doc-title"[^>]*>(.*?)<\/h2>/)?.[1].replace(/<[^>]+>/g, '');

  it('opens on the overview, which links to the four categories', () => {
    const html = docs();
    expect(title(html)).toBe('Overview');
    for (const c of ['widgets', 'algorithms', 'simulation', 'account'])
      expect(html).toContain(`href="/docs#${c}"`);
    expect(html).toContain('href="/docs#algo-gap"');
    expect(title(docs('#nothing-here'))).toBe('Overview');
  });

  it('shows one entry, named by the fragment, with a link back to its widget', () => {
    const html = docs('#W-32');
    expect(title(html)).toBe('Ranking by median time');
    expect(html).toContain('href="/algorithms#W-32-title"');
    for (const label of ['Main goal', 'Chart parameters', 'Why this representation'])
      expect(html.split(label).length - 1).toBe(1);
    expect(html).toContain('href="/docs#W-33"'); // next entry
    expect(docs('#W-32', 'fr')).toContain('Pourquoi cette représentation');
  });

  it('a category fragment opens its first entry; algorithm entries carry their chip', () => {
    expect(title(docs('#algorithms'))).toBe(title(docs('#algo-gap')));
    const html = docs('#algo-ga');
    expect(title(html)).toMatch(/GA/);
    expect(html).toContain('font-mono'); // formulas and parameter keys
  });

  it('the account table compares Pro, Premium and Administrator', () => {
    const html = docs('#account-types');
    for (const name of ['Pro', 'Premium', 'Administrator', '500', '2,000', 'Unlimited'])
      expect(html).toContain(name);
    expect(html).not.toContain('Your type'); // no account loaded
  });

  it('every link between entries points to an entry that exists', () => {
    const ids = new Set([...WIDGET_DOCS.map((d) => d.id), ...TOPICS.map((t) => t.id)]);
    for (const [, id] of JSON.stringify(TOPICS).matchAll(/\]\(#([\w-]+)\)/g)) expect(ids).toContain(id);
  });
});

describe('widget card', () => {
  it('header: title and id on the left, info button and one actions button on the right', () => {
    const html = render(<AlgorithmsView />, [python]);
    expect(html).toMatch(
      /<h2 id="W-32-title"[^>]*><span[^>]*>Ranking by median time<\/span><span[^>]*>W-32<\/span><\/h2>/,
    );
    expect(html).toContain('href="/docs#W-32"'); // info button (the Link mock drops aria-label)
    expect(html).toContain('aria-label="Actions for W-32" title="Actions for W-32" aria-expanded="false"');
    expect(html).not.toContain('>SVG<'); // exports live in the closed menu
    expect(html).toContain('class="widget-body');
  });

  it('a widget with nothing to export or toggle has no actions button', () => {
    expect(render(<ActiveView />, [python])).not.toContain('Actions for W-14');
  });

  it('clickable chart marks are flagged for the hover cue', () => {
    expect(render(<InstancesView />, [python])).toContain('data-clickable'); // W-64 heatmap columns open the instance
  });
});

describe('tables and loading', () => {
  it('page numbers: all up to 7, else the ends and those around the current page', () => {
    expect(pageNumbers(1, 0)).toEqual([0]);
    expect(pageNumbers(7, 3)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(pageNumbers(40, 0)).toEqual([0, 1, null, 39]);
    expect(pageNumbers(40, 20)).toEqual([0, null, 19, 20, 21, null, 39]);
    expect(pageNumbers(40, 39)).toEqual([0, null, 38, 39]);
  });

  it('W-63 shows 25 instances per page; its algorithm headers are chips that still say Gap', () => {
    const html = render(<InstancesView />, [python]);
    const w63 = html.slice(html.indexOf('id="W-63-title"'));
    expect(w63).toContain('Showing 1 to 25 of 100');
    expect(w63.match(/href="\/instances\/details\?id=/g)).toHaveLength(25);
    expect(w63).toMatch(/<span class="sr-only">Gap <\/span><span data-chip=""/);
  });

  it('only a table that asks for it gets the sticky column and the larger cells', () => {
    const html = render(
      <DataTable
        columns={[{ key: 'id', header: 'Id', value: (r: { id: string }) => r.id }]}
        rows={[{ id: 'a' }]}
        rowKey={(r) => r.id}
        sortLabel="Sort by"
        empty=""
      />,
      [],
    );
    expect(html).not.toMatch(/-left-px|bg-card|px-2\.5/);
    expect(html).toContain('px-2 py-1');
  });

  it('a loading page says so once, and its blocks stay out of the way', () => {
    const html = render(<PageSkeleton />, []);
    expect(html).toContain('aria-busy="true"');
    expect(html.match(/role="status"[^>]*>Loading…</g)).toHaveLength(1);
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(2);
    expect(html).not.toMatch(/(?<!motion-safe:)animate-pulse/);
  });
});

describe('family chips', () => {
  it('shows instance families as UC / WC / SC chips with the full name as tooltip', () => {
    const html = render(<InstancesView />, [python]);
    expect(html).toMatch(/<span data-chip="" title="Strongly correlated"[^>]*>SC<\/span>/);
    expect(render(<CorrelationView />, [python])).toContain('>WC</text>'); // W-60 axis chip
  });
});

describe('showOnly keeps the algorithms selected in W-14', () => {
  const run = python.run;
  it('drops the hidden algorithms and keeps the order', () => {
    const last = run.algorithms[run.algorithms.length - 1];
    expect(showOnly(run, new Set([last])).algorithms).toEqual(run.algorithms.slice(0, -1));
    expect(showOnly(run, new Set()).algorithms).toBe(run.algorithms);
  });
  it('never drops the reference algorithm', () => {
    const shown = showOnly(run, new Set(run.algorithms));
    expect(shown.algorithms).toEqual([run.reference_algorithm]);
  });
});

describe('configuration components (W-14, W-95)', () => {
  const between = (html: string, from: string, to: string) =>
    html.slice(html.indexOf(from), html.indexOf(to));

  it('W-14 and Compare Environments follow the active dataset: a slot from another server run is left out', () => {
    const fromRun = (r: LoadedRun, runId: string): LoadedRun => ({
      ...r,
      run: { ...r.run, server: { run_id: runId } as LoadedRun['run']['server'] },
    });
    const pythonOnly = fromRun(python, 'run-python-only'); // first: the active slot
    const older = fromRun(matlab, 'run-older');
    const w14 = render(<ActiveView />, [pythonOnly, older]);
    expect(w14).toContain('data-env="python"');
    expect(w14).not.toContain('data-env="matlab"');
    expect(render(<CompareView />, [pythonOnly, older])).toContain('not the same dataset');
    expect(render(<Shell>x</Shell>, [pythonOnly, older])).not.toContain('href="/compare/environments"');
    // One server run in both environments, or two CLI files: both columns, and the page is offered.
    const both = [fromRun(python, 'run-both'), fromRun(matlab, 'run-both')];
    expect(render(<ActiveView />, both).match(/data-env="/g)).toHaveLength(2);
    expect(render(<Shell>x</Shell>, both)).toContain('href="/compare/environments"');
    expect(render(<Shell>x</Shell>, [matlab, python])).toContain('href="/compare/environments"');
  });

  it('W-14: the instance settings in words, read only, without the seed or a legend', () => {
    const w21 = between(render(<ActiveView />, [python]), 'id="W-14-title"', '>Environments</h3>');
    for (const text of [
      'Instances',
      '10 to 48 items per instance',
      'values and weights capped at 100',
      'The capacity ratio (0.5)',
    ])
      expect(w21).toContain(text);
    expect(w21).not.toContain('<input');
    for (const text of ['Seed', 'Use case range', 'This run']) expect(w21).not.toContain(text);
  });

  it('W-14: a row per algorithm, collapsed by default (chip and name); expanded shows the settings as run, nested ones dotted', () => {
    const html = render(<ActiveView />, [matlab]);
    const algos = html.slice(html.indexOf('>Algorithms</h3>'));
    expect(algos).toMatch(/aria-expanded="false" title="Show details"/); // the Algorithm cell is the switch
    expect(algos.match(/data-algo="/g)).toHaveLength(matlab.run.algorithms.length);
    expect(algos).toContain('Dynamic Programming 0-1');
    expect(algos).not.toContain('>max_nodes<');
    const adv = render(
      <AlgorithmsConfig mode="read_only" items={algoItemsOfRun(matlab.run)} defaultView="advanced" />,
      [matlab],
    );
    expect(adv).toMatch(/aria-expanded="true" title="Hide details"/);
    expect(adv.match(/data-algo="/g)).toHaveLength(matlab.run.algorithms.length);
    expect(adv).toContain('>tabu.mode<');
    expect(adv).toContain('>max_nodes<');
    expect(adv).not.toContain('type="checkbox"');
  });

  it('W-95: a column per environment (logo and name); Advanced adds the version, libraries, creation date and attributes', () => {
    const html = render(<CompareView />, [matlab, python]);
    const w95 = html.slice(html.indexOf('id="W-95-title"'));
    expect(w95).toContain('aria-label="GNU Octave logo"');
    expect(w95).toContain('aria-label="Python logo"');
    expect(w95).toMatch(/aria-expanded="false" title="Show details"/); // the Environment cell is the switch
    expect(w95).not.toContain('numpy'); // Minimal: logo and name only
    expect(w95).not.toContain('26 Nov 2026');
    const adv = render(
      <EnvironmentsConfig
        mode="read_only"
        envs={[envInfoOfRun('matlab', matlab.run), envInfoOfRun('python', python.run)]}
        defaultView="advanced"
      />,
      [matlab, python],
    );
    expect(adv).toMatch(/<li[^>]*><span[^>]*>numpy<\/span>2\.5\.4<\/li>/);
    expect(adv).toContain('26 Nov 2026');
    expect(adv).toContain('ILP solver');
    expect(adv).toContain('knapsack-benchmark-python');
    // Each environment is named once: the interpreter row repeats a name only where it differs.
    expect(adv).toContain('>GNU Octave 11.3.0<');
    expect(adv).toContain('>3.14.5<');
    expect(adv).not.toContain('>Python 3.14.5<');
    expect(adv.match(/<th scope="col"/g)).toHaveLength(3); // label column + one per environment
    expect(adv).toMatch(/aria-expanded="true" title="Hide details"/);
    expect(adv).not.toContain('<select');
    const pick = render(
      <EnvironmentsConfig
        mode="select"
        envs={[envInfoOfRun('matlab', matlab.run), envInfoOfRun('python', python.run)]}
        defaultView="advanced"
        selected={['python']}
        onToggle={() => {}}
        computers={{
          options: [
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ],
          value: { python: 'b' },
          onChange: () => {},
        }}
      />,
      [matlab, python],
    );
    // The Computer row becomes one list per environment, in place of the run file's text.
    expect(pick.match(/<select aria-label="Computer for (MATLAB|Python)"/g)).toHaveLength(2);
    expect(pick).toMatch(/<option value="b" selected="">B<\/option>/);
    expect(pick).not.toContain('Windows-11-10.0.26300-SP0');
  });
});
