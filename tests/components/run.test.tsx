import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { User } from 'oidc-client-ts';
import { createElement, type ComponentProps, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client';
import {
  ENVIRONMENTS,
  PROBLEM_TYPES,
  RUN_STATUSES,
  USE_CASE_IDS,
  USE_CASES,
  runUseCase,
  type AlgorithmCatalog,
  type PublicRun,
  type RunStatus,
  type MeResponse,
} from '@/api/types';
import { AuthContext, AuthProvider, type AuthValue } from '@/auth/AuthProvider';
import type { LoadedRun } from '@/data/load';
import { DataTable } from '@/components/DataTable';
import { capacityRange, InstanceConfig, InstanceSummary } from '@/components/config';
import { Shell } from '@/components/Shell';
import { dashboardHome, navBlock, NEEDS_DATASET } from '@/lib/access';
import { LanguageProvider } from '@/i18n/useT';
import { datasetOf, RunsProvider, slotAfterOpen } from '@/state/RunsProvider';
import { DEFAULT_SETTINGS, runPlan, type RunPlan } from '@/state/simulation-settings';
import {
  accountBounds,
  accountCatalog,
  applyUseCase,
  setInstance,
  buildRequest,
  formLocked,
  hasInstanceError,
  initialForm,
  isRunInProgress,
  type RunForm,
  W80Form,
  W81Progress,
  W82Result,
} from '@/views/RunView';
import { loadFixture } from '../helpers';
import { ActiveView } from '@/views/BenchmarkView';
import { SourceBadge, UseCaseBadge } from '@/components/RunBadges';
import { pageOf } from '@/components/DataTable';
import type { RunListEntry } from '@/api/types';
import {
  activeRunId,
  completedRuns,
  createdParts,
  CreateView,
  filterRuns,
  NO_FILTER,
  progressShare,
  RunsTable,
  SelectView,
} from '@/views/SimulationView';

vi.mock('react-router', () => ({
  Link: (props: { to: string; className?: string; children?: ReactNode }) =>
    createElement('a', { href: props.to, className: props.className }, props.children),
  useLocation: () => ({ pathname: '/simulation/run' }),
  useNavigate: () => () => undefined,
  useSearchParams: () => [new URLSearchParams('')],
}));

const readCatalog = (name: string) =>
  JSON.parse(
    readFileSync(fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url)), 'utf8'),
  ) as AlgorithmCatalog;
/** Hand-written: every validation rule. */
const catalog = readCatalog('catalog.json');
/** knapsack-server lane/b `test/fixtures/catalog/catalog.{matlab,python}.json`: the real `GET /algorithms` shape (C1, D9). */
const serverCatalog = readCatalog('catalog-server.json');

/** The request of a form, with the plan of the default settings unless one is given (ADR 0034). */
const build = (
  form: RunForm,
  cat: AlgorithmCatalog,
  bounds?: Parameters<typeof buildRequest>[3],
  plan: RunPlan = runPlan(
    DEFAULT_SETTINGS,
    ENVIRONMENTS.filter((env) => cat[env]),
    null,
    form.useCase,
  ),
) => buildRequest(form, cat, plan, bounds);

/** `GET /me` of a pro account (ADR 0028, 0033). */
const PRO: MeResponse = {
  type: 'pro',
  rules: {
    weeklyCredits: 500,
    maxInstances: 50,
    maxItems: 100,
    maxCoefficient: 1000,
    blockedAlgorithms: ['ising', 'qubo_a10'],
    environments: ['matlab', 'python'],
    computers: ['c7g.xlarge-spot'],
  },
  credits: { weekly: 500, used: 50, remaining: 450, resetsAt: '2026-11-30T00:00:00.000Z' },
};

const signedIn: AuthValue = {
  enabled: true,
  ready: true,
  user: { profile: { sub: 'local-user' }, expired: false, access_token: 't' } as unknown as User,
  token: () => 't',
  signIn: () => undefined,
  passwordSignIn: null,
  signOut: () => undefined,
  account: null,
  reloadAccount: () => undefined,
};

function render(view: ReactNode, auth?: AuthValue): string {
  const inner = (
    <LanguageProvider initial="en">
      <RunsProvider initial={[]}>{view}</RunsProvider>
    </LanguageProvider>
  );
  return renderToStaticMarkup(
    auth ? <AuthContext.Provider value={auth}>{inner}</AuthContext.Provider> : inner,
  );
}

afterEach(() => vi.unstubAllEnvs());

describe('menu access (backlog T3)', () => {
  const entry = (html: string, label: string) =>
    html.match(
      new RegExp(`<(?:a|span role="link")[^>]*>(?:(?!</a>).)*?<span class="">${label}</span>`, 's'),
    )?.[0] ?? '';

  it('a guest: Create is off with its reason, and the title leads to Select', () => {
    const html = render(<Shell>x</Shell>, { ...signedIn, user: null, token: () => null });
    expect(html).not.toContain('href="/simulation/run"');
    expect(html).toMatch(
      /role="link" aria-disabled="true"[^>]*aria-describedby="nav-why-create" tabindex="0"/,
    );
    expect(html).toMatch(/id="nav-why-create"[^>]*>Sign in with a Pro account or higher</);
    expect(html).toMatch(/<a [^>]*href="\/simulation\/select"[^>]*>Knapview<\/a>/);
  });

  it('a viewer: Create needs an account; a Pro account, or one the server could not tell, has it', () => {
    const viewer = { ...signedIn, account: { type: 'viewer' as const, rules: null, credits: null } };
    expect(render(<Shell>x</Shell>, viewer)).toMatch(
      /id="nav-why-create"[^>]*>Needs a Pro account or higher</,
    );
    for (const account of [PRO, null, undefined]) {
      const html = render(<Shell>x</Shell>, { ...signedIn, account });
      expect(html).toContain('href="/simulation/run"');
      expect(html).not.toContain('nav-why-create');
      expect(html).toMatch(/<a [^>]*href="\/simulation\/active"[^>]*>Knapview<\/a>/);
    }
  });

  it('no dataset: the analysis pages are off, Compare Environments included, with one reason for all', () => {
    const html = render(<Shell>x</Shell>, signedIn);
    expect(html.match(/id="nav-why-dataset"/g)).toHaveLength(1);
    expect(html.match(/aria-describedby="nav-why-dataset"/g)).toHaveLength(7);
    for (const href of NEEDS_DATASET) expect(html).not.toContain(`href="${href}"`);
    expect(entry(html, 'Environments')).toContain('aria-disabled="true"');
  });

  it('blocks nothing that is not known yet', () => {
    const none = { ready: true, active: null };
    const loading = { enabled: true, ready: false, user: null, account: undefined };
    expect(navBlock('/simulation/run', loading, none)).toBeNull();
    expect(dashboardHome(loading)).toBe('/simulation/active');
    expect(navBlock('/algorithms', loading, { ready: false, active: null })).toBeNull();
    expect(navBlock('/algorithms', loading, none)).toBe('dataset');
    expect(navBlock('/algorithms', loading, { ready: true, active: {} })).toBeNull();
    // Without the server there are no accounts: Create is hidden, not blocked.
    expect(navBlock('/simulation/run', { ...loading, enabled: false, ready: true }, none)).toBeNull();
    for (const open of ['/simulation/select', '/simulation/active', '/settings', '/docs'])
      expect(navBlock(open, { ...loading, ready: true }, none)).toBeNull();
  });
});

describe('server UI hidden without VITE_API_BASE (plan P9)', () => {
  it('no sign-in button, no Server runs', () => {
    vi.stubEnv('VITE_API_BASE', '');
    const shell = render(
      <AuthProvider>
        <Shell>x</Shell>
      </AuthProvider>,
    );
    expect(shell).not.toContain('Sign in');
    expect(
      render(
        <AuthProvider>
          <SelectView />
        </AuthProvider>,
      ),
    ).not.toContain('id="W-10-title"');
  });

  it('with an API base: signed out, a guest sees the dashboard and a Sign in entry; signed in, the account type', () => {
    vi.stubEnv('VITE_API_BASE', 'http://localhost:8095/api/v1');
    const guest = render(
      <AuthProvider>
        <Shell>dashboard</Shell>
      </AuthProvider>,
    );
    expect(guest).toContain('dashboard');
    expect(guest).toContain('Guest');
    expect(guest).toContain('href="/#sign-in"');
    expect(guest).toContain('href="/simulation/run"'); // the stored session is not read yet: nothing is locked
    const pro = render(<Shell>dashboard</Shell>, { ...signedIn, account: PRO });
    expect(pro).toContain('href="/simulation/run"');
    expect(pro).toContain('Pro');
    expect(pro).not.toContain('href="/#sign-in"');
  });

  it('signed in: Server runs (W-10) on Select, the run form (W-11) on Create; signed out: neither', () => {
    expect(render(<Shell>x</Shell>, signedIn)).toMatch(/<button[^>]*>.*Sign out<\/span><\/button>/s); // menu entry
    expect(render(<SelectView />, signedIn)).toContain('id="W-10-title"');
    expect(render(<ActiveView />, signedIn)).not.toContain('id="W-10-title"');
    // ADR 0028: a guest gets W-10 (showcase runs, upload locked) and a locked Create page with Sign in.
    const guestSelect = render(<SelectView />, { ...signedIn, user: null, token: () => null });
    expect(guestSelect).toContain('id="W-10-title"');
    expect(guestSelect).toContain('visiting as a guest');
    expect(guestSelect).toMatch(
      /aria-label="Load run files from this computer"[^>]*aria-describedby="w10-upload-blocked"[^>]*disabled=""/,
    );
    expect(guestSelect).toMatch(/id="w10-upload-blocked"[^>]*>Sign in to upload run files</); // said, not only a tooltip
    // Until the list is here: a skeleton, neither a count nor an "empty" message.
    expect(guestSelect).toMatch(/aria-busy="true"[^>]*><span role="status"[^>]*>Loading…</);
    expect(guestSelect).not.toMatch(/Completed runs|No run yet|Reload runs/);
    expect(render(<CreateView />, signedIn)).toMatch(/id="W-11-title"[\s\S]*role="status"[^>]*>Loading…</);
    const guestCreate = render(<CreateView />, { ...signedIn, user: null });
    expect(guestCreate).not.toContain('id="W-11-title"');
    expect(guestCreate).toContain('needs a pro, premium or administrator account');
    expect(guestCreate).toContain('href="/#sign-in"');
    // A viewer (no account type): no run form, upload locked.
    const viewer = { ...signedIn, account: { type: 'viewer' as const, rules: null, credits: null } };
    expect(render(<CreateView />, viewer)).toContain('cannot run simulations');
    expect(render(<SelectView />, viewer)).toContain(
      'title="Your account cannot upload run files" disabled=""',
    );
  });

  it('a pro account: sliders capped, blocked algorithms left out, the credit line, Run off beyond the credits', () => {
    const narrowed = accountCatalog(serverCatalog, PRO.rules);
    expect(Object.keys(narrowed)).toEqual(['matlab', 'python']);
    expect(Object.keys(accountCatalog(serverCatalog, { ...PRO.rules!, environments: ['python'] }))).toEqual([
      'python',
    ]);
    expect(narrowed.python!.algorithms.map((a) => a.id)).not.toContain('ising');
    const bounds = accountBounds(PRO.rules);
    expect([bounds.max_items.max, bounds.max_coefficient.max]).toEqual([100, 1000]);
    const tooMany = {
      ...initialForm(narrowed),
      instances: { ...initialForm(narrowed).instances, max_items: '101' },
    };
    expect(build(tooMany, narrowed, bounds).errors.map((e) => e.path)).toEqual(['instances.max_items']);

    const html = render(
      <W80Form catalog={narrowed} onSubmit={() => undefined} busy={false} submitError={null} account={PRO} />,
    );
    expect(html).toContain('Not available to your Pro account: ising, qubo_a10.');
    // The default 100 comes down to the pro maximum: 50 simulations × 2 environments = 100 credits.
    expect(html).toContain('This run costs 100 credits · 450 of 500 left this week');
    expect(html).not.toMatch(/<button type="submit"[^>]*disabled=""/);
    const broke = { ...PRO, credits: { ...PRO.credits!, used: 480, remaining: 20 } };
    const off = render(
      <W80Form
        catalog={narrowed}
        onSubmit={() => undefined}
        busy={false}
        submitError={null}
        account={broke}
      />,
    );
    expect(off).toMatch(/<button type="submit"[^>]*disabled=""/);
    // The start button is an icon: named, and described by the credit line, which says why it is off.
    expect(off).toMatch(
      /<button type="submit"[^>]*aria-label="Start the run"[^>]*aria-describedby="w11-credits"/,
    );
    expect(off).toMatch(/id="w11-credits"[^>]*>Not enough credits\. /);
    expect(html).not.toContain('Not enough credits');
    const sending = render(
      <W80Form catalog={narrowed} onSubmit={() => undefined} busy submitError={null} account={PRO} />,
    );
    expect(sending).toMatch(/<button type="submit"[^>]*aria-busy="true"[^>]*disabled=""/);
    const admin = render(
      <W80Form
        catalog={serverCatalog}
        onSubmit={() => undefined}
        busy={false}
        submitError={null}
        account={{
          type: 'administrator',
          rules: {
            ...PRO.rules!,
            weeklyCredits: null,
            maxInstances: 100,
            maxItems: 200,
            blockedAlgorithms: [],
          },
          credits: null,
        }}
      />,
    );
    expect(admin).toContain('Unlimited credits');
    expect(admin).not.toContain('Not available to your');
  });

  it('the Dataset group lists Create, Select and Active; Create only where runs can be started', () => {
    const menu = render(<Shell>x</Shell>, signedIn);
    const nav = menu.indexOf('aria-label="Pages"'); // the logo also links to the active dataset
    const at = (href: string) => menu.indexOf(`href="${href}"`, nav);
    expect(at('/simulation/run')).toBeGreaterThan(-1);
    expect(at('/simulation/run')).toBeLessThan(at('/simulation/select'));
    expect(at('/simulation/select')).toBeLessThan(at('/simulation/active'));
    // No dataset: the analysis entries follow, off, after their reason.
    expect(at('/simulation/active')).toBeLessThan(menu.indexOf('id="nav-why-dataset"'));
    expect(at('/algorithms')).toBe(-1);
    vi.stubEnv('VITE_API_BASE', '');
    const local = render(
      <AuthProvider>
        <Shell>x</Shell>
      </AuthProvider>,
    );
    expect(local).not.toContain('href="/simulation/run"');
    expect(local).toContain('href="/simulation/select"');
  });
});

describe('W-11 with the server catalog', () => {
  it('builds a valid default request; nested and text settings keep their defaults', () => {
    const { request, errors } = build(initialForm(serverCatalog), serverCatalog);
    expect(errors).toEqual([]);
    expect(request?.algorithms?.[0]).toBe('dp');
    expect(request?.algorithm_config).toEqual({});
    expect(initialForm(serverCatalog).config.qubo).toEqual({ repeats: '1' }); // penalty "auto" and tabu.* not editable
    expect(initialForm(serverCatalog).config.greedy.repeats).toBe('20'); // a default above maxRepeats stays valid
  });

  it('sends only the non-default computers of the chosen environments (ADR 0029)', () => {
    const form = initialForm(serverCatalog);
    const computers = (chosen: RunPlan['computers']) =>
      build(form, serverCatalog, undefined, { count: 10, environments: ['python'], computers: chosen })
        .request;
    expect(build(form, serverCatalog).request).not.toHaveProperty('computers');
    const chosen = computers({ matlab: 'c7g.4xlarge-spot', python: 'c7g.xlarge-on-demand' });
    expect(chosen?.computers).toEqual({ python: 'c7g.xlarge-on-demand' });
    expect(chosen).toMatchObject({ environments: ['python'], instances: { count: 10 } });
    expect(computers({ python: 'c7g.xlarge-spot' })).not.toHaveProperty('computers'); // the default is never sent
  });

  it('applies an exclusive minimum and an inclusive maximum separately (ilp.time_limit_s: 0 < t <= 300)', () => {
    const cat = structuredClone(serverCatalog);
    for (const env of ['matlab', 'python'] as const) {
      cat[env]!.algorithm_schemas.ilp.config.properties!.time_limit_s = {
        type: 'number',
        exclusiveMinimum: 0,
        maximum: 300,
      };
      cat[env]!.algorithms.find((a) => a.id === 'ilp')!.config.time_limit_s = 10;
    }
    const form = initialForm(cat);
    form.config.ilp = { ...form.config.ilp, time_limit_s: '300' };
    expect(build(form, cat).request?.algorithm_config).toEqual({ ilp: { time_limit_s: 300 } });
    for (const bad of ['0', '301']) {
      form.config.ilp = { ...form.config.ilp, time_limit_s: bad };
      expect(build(form, cat).errors).toEqual([
        { path: 'algorithm_config.ilp.time_limit_s', key: 'w11.err.gtLe', params: { min: 0, max: 300 } },
      ]);
    }
  });

  it('sends the correlation block and checks it (ADR 0023)', () => {
    const form = initialForm(serverCatalog);
    expect(build(form, serverCatalog).request?.instances?.correlation).toEqual({
      families: ['uncorrelated', 'weakly_correlated', 'strongly_correlated'],
      weak_noise_ratio: 0.1,
      strong_offset_ratio: 0.1,
    });
    form.correlation = {
      families: ['strongly_correlated', 'uncorrelated'],
      weak_noise_ratio: '0',
      strong_offset_ratio: '0.25',
    };
    expect(build(form, serverCatalog).request?.instances?.correlation).toEqual({
      families: ['uncorrelated', 'strongly_correlated'], // the generator's order
      strong_offset_ratio: 0.25,
    });
    form.correlation = { families: [], weak_noise_ratio: '1.5', strong_offset_ratio: '0.1' };
    expect(build(form, serverCatalog).errors).toEqual([
      { path: 'instances.correlation.families', key: 'w11.err.families' },
    ]);
    // A ratio is checked and sent only while its family is on (ADR 0041).
    form.correlation.families = ['weakly_correlated'];
    expect(build(form, serverCatalog).errors).toEqual([
      { path: 'instances.correlation.weak_noise_ratio', key: 'w11.err.range', params: { min: 0, max: 1 } },
    ]);
    form.correlation.families = ['strongly_correlated'];
    expect(build(form, serverCatalog).errors).toEqual([]);
    expect(build(form, serverCatalog).request?.instances?.correlation).toEqual({
      families: ['strongly_correlated'],
      weak_noise_ratio: undefined,
      strong_offset_ratio: 0.1,
    });
  });

  it('applies the repeats bound of the schema', () => {
    const form = initialForm(serverCatalog);
    form.config.ilp = { repeats: '6' };
    expect(build(form, serverCatalog).errors).toEqual([
      { path: 'algorithm_config.ilp.repeats', key: 'w11.err.range', params: { min: 1, max: 5 } },
    ]);
  });
});

describe('W-11 one run at a time', () => {
  const run = (status: RunStatus) => ({ status }) as PublicRun;
  const base = { busy: false, runId: null, run: null, runError: null, checked: true };

  it('locks while submitting, until the active-run check answers, and while the watched run has not ended', () => {
    expect(formLocked(base)).toBe(false);
    expect(formLocked({ ...base, busy: true })).toBe(true);
    expect(formLocked({ ...base, checked: false })).toBe(true);
    expect(formLocked({ ...base, runId: 'r', run: null })).toBe(true); // first GET pending
    expect(formLocked({ ...base, runId: 'r', run: null, runError: 'Not found' })).toBe(false);
    for (const s of RUN_STATUSES)
      expect(formLocked({ ...base, runId: 'r', run: run(s) })).toBe(
        !['succeeded', 'failed', 'cancelled'].includes(s),
      );
  });

  it('tells the run-in-progress 409 from other errors', () => {
    const problem = (type: string) => ({ type, title: 'Conflict', status: 409 });
    expect(isRunInProgress(new ApiError(409, problem(PROBLEM_TYPES.runInProgress)))).toBe(true);
    expect(isRunInProgress(new ApiError(409, problem(PROBLEM_TYPES.queueFull)))).toBe(false);
    expect(isRunInProgress(new Error('x'))).toBe(false);
  });

  it('disable-edit: one disabled fieldset around every control, values kept, and a notice', () => {
    const form = (locked: boolean) =>
      render(
        <W80Form
          catalog={catalog}
          onSubmit={() => undefined}
          busy={false}
          submitError={null}
          locked={locked}
        />,
      );
    const locked = form(true);
    expect(locked).toContain('A run is in progress: the form unlocks when it ends.');
    expect(locked).toMatch(/<fieldset disabled="" class="min-w-0 space-y-8">.*<button type="submit"/s);
    expect(locked).toMatch(/Number of simulations <strong[^>]*>100</); // the run settings stay visible
    const open = form(false);
    expect(open).not.toContain('<fieldset disabled');
    expect(open).not.toContain('A run is in progress');
  });
});

describe('W-11 run form', () => {
  it('lists the union of the catalog algorithms, reference first and locked, with their settings', () => {
    const html = render(
      <W80Form catalog={catalog} onSubmit={() => undefined} busy={false} submitError={null} />,
    );
    const labels = [...html.matchAll(/<input type="checkbox"[^>]*aria-label="([^"]+)"/g)].map((m) => m[1]);
    expect(labels).toEqual(['Dynamic Programming 0-1', 'Branch and Bound', 'QUBO with Simulated Annealing']);
    expect(html).toMatch(
      /<input type="checkbox"[^>]*disabled=""[^>]*aria-label="Dynamic Programming 0-1" checked=""/,
    );
    expect(html).toMatch(/aria-expanded="false" title="Show details"/); // chips and checkboxes, no settings yet
    expect(html).not.toContain('>schedule<'); // nested groups keep their defaults
  });

  it('shows the families: three checked, the two ratios under them (ADR 0023, 0041)', () => {
    const html = render(
      <W80Form catalog={catalog} onSubmit={() => undefined} busy={false} submitError={null} />,
    );
    const families = html.slice(html.indexOf('title="correlation.families"'), html.indexOf('</details>'));
    expect(
      [...families.matchAll(/<input type="checkbox"[^>]*>/g)].filter((m) => m[0].includes('checked')),
    ).toHaveLength(3);
    for (const text of [
      'None<span class="sr-only">, Uncorrelated<',
      'Weak<span class="sr-only">, Weakly correlated<',
      'Strong<span class="sr-only">, Strongly correlated<',
      '>Weak noise<',
      '>Strong offset<',
      'rotated in this order',
    ])
      expect(families).toContain(text);
    expect(families.match(/inputMode="decimal"/gi)).toHaveLength(2); // both ratios can be typed
    expect(families).not.toContain('type="range"'); // minimal display: no slider (backlog T8)
  });

  it('capped instance settings are sliders within their bounds, beside a field for an exact value', () => {
    const html = render(
      <W80Form catalog={catalog} onSubmit={() => undefined} busy={false} submitError={null} />,
    );
    expect(html).not.toContain('aria-label="count"'); // in Settings (ADR 0034)
    expect(html).toMatch(/aria-label="max_coefficient"[^>]*min="1" max="1000"/);
    expect(html).toMatch(/aria-label="capacity_ratio"[^>]*min="0.01" max="0.99"/); // exclusive 0 and 1
    const at = (text: string) => {
      const i = html.indexOf(text);
      expect(i, text).toBeGreaterThan(-1);
      return i;
    };
    // Instances, then algorithms, then what Settings decided.
    expect(at('aria-label="capacity_ratio"')).toBeLessThan(at('Dynamic Programming 0-1'));
    expect(at('Dynamic Programming 0-1')).toBeLessThan(at('aria-label="Run settings"'));
  });

  it('min_items and max_items share one slider with two handles; min must stay below max', () => {
    const html = render(
      <W80Form catalog={catalog} onSubmit={() => undefined} busy={false} submitError={null} />,
    );
    expect(html.match(/type="range" aria-label="(min|max)_items"/g)).toHaveLength(2);
    expect(html).toMatch(/aria-label="min_items"[^>]*min="1" max="200" step="1" value="10"/);
    expect(html).toMatch(/aria-label="max_items"[^>]*min="1" max="200" step="1" value="48"/);
    expect(html).toContain('<svg'); // the play icon of the submit button
    const form = initialForm(catalog);
    form.instances = { ...form.instances, min_items: '48', max_items: '48' };
    expect(build(form, catalog).errors).toEqual([{ path: 'instances.min_items', key: 'w11.err.minMax' }]);
  });

  it('defaults give a valid request; unchanged settings are not sent', () => {
    const { request, errors } = build(initialForm(catalog), catalog);
    expect(errors).toEqual([]);
    expect(request).toEqual({
      environments: ['matlab', 'python'],
      instances: {
        count: 100,
        min_items: 10,
        max_items: 48,
        max_coefficient: 100,
        capacity_ratio: 0.5,
        correlation: {
          families: ['uncorrelated', 'weakly_correlated', 'strongly_correlated'],
          weak_noise_ratio: 0.1,
          strong_offset_ratio: 0.1,
        },
      },
      algorithms: ['dp', 'bnb', 'qubo'],
      algorithm_config: {},
    });
  });

  it('sends edited settings, typed from the schema', () => {
    const form = initialForm(catalog);
    form.config.qubo = { ...form.config.qubo, repeats: '3', penalty_scale: '2.5', greedy_repair: false };
    form.algorithms = ['qubo'];
    const { request } = build(form, catalog);
    expect(request?.algorithms).toEqual(['dp', 'qubo']);
    expect(request?.algorithm_config).toEqual({
      qubo: { repeats: 3, penalty_scale: 2.5, greedy_repair: false },
    });
  });

  it('reports every invalid field with its rule', () => {
    const form = initialForm(catalog);
    form.instances = { ...form.instances, min_items: '50', capacity_ratio: '1' };
    form.config.qubo = { ...form.config.qubo, repeats: '6', steps_factor: '0', penalty_scale: '0' };
    const none: RunPlan = { count: null, environments: [], computers: {} };
    const { request, errors } = build(form, catalog, undefined, none);
    expect(request).toBeNull();
    expect(Object.fromEntries(errors.map((e) => [e.path, e.key]))).toEqual({
      environments: 'w11.err.environments',
      'instances.count': 'w11.err.noCount',
      'instances.min_items': 'w11.err.minMax',
      'instances.capacity_ratio': 'w11.err.between',
      'algorithm_config.qubo.repeats': 'w11.err.range',
      'algorithm_config.qubo.steps_factor': 'w11.err.range',
      'algorithm_config.qubo.penalty_scale': 'w11.err.gt', // exclusiveMinimum 0, no maximum
    });
  });

  it('algorithms open in the Minimal view; environments are only named; the button comes last', () => {
    const html = render(
      <W80Form catalog={serverCatalog} onSubmit={() => undefined} busy={false} submitError={null} />,
    );
    expect(html).not.toContain('aria-label="GNU Octave logo"'); // the table is in Settings (ADR 0034)
    expect(html).toContain('>MATLAB, Python</strong>');
    expect(html.match(/aria-expanded="false" title="Show details"/g)).toHaveLength(1);
    expect(html).toMatch(/(\d+) of \1 selected/); // every catalog algorithm is chosen at first
    expect(html).not.toContain('>seed<');
    // The instances summary sits right above the button; the old one-line summary is gone (ADR 0026).
    expect(html.indexOf('aria-label="Instances summary"')).toBeGreaterThan(
      html.indexOf('Dynamic Programming'),
    );
    expect(html.indexOf('aria-label="Instances summary"')).toBeLessThan(html.indexOf('Start the run'));
    expect(html).not.toContain('algorithms on MATLAB');
  });

  it('needs one algorithm besides the reference', () => {
    const form = initialForm(catalog);
    form.algorithms = [];
    expect(build(form, catalog).errors).toEqual([{ path: 'algorithms', key: 'w11.err.algorithms' }]);
  });
});

describe('W-10 history (ADR 0027)', () => {
  const entry = (runId: string, patch: Partial<RunListEntry> = {}): RunListEntry => ({
    runId,
    createdAt: '2026-11-26T09:12:00.000Z',
    status: 'succeeded',
    environments: ['matlab', 'python'],
    instanceCount: 20,
    algorithms: [],
    phasesSeconds: {},
    ...patch,
  });
  const A = entry('01KB9M4T2CQ8D5ZK1RHV7NXE3B', { useCase: 'cargo_loading' });
  const B = entry('01KB8R1V6NB3W9QX4JT2MKD7FA', {
    source: 'upload',
    fileName: 'run.json',
    createdAt: '2026-11-20T10:00:00.000Z',
  });
  const RUNNING = entry('01KBA3ZQ7HX4M2NPR8T6VW0YC5', { status: 'running', useCase: 'cutting_stock' });
  const FAILED = entry('01KB2H6K1SN9V4BQ7XM3RZT8EC', { status: 'failed' });

  it('keeps succeeded runs and the run in progress; failed and cancelled ones leave', () => {
    expect(completedRuns([A, B, RUNNING, FAILED], RUNNING.runId)).toEqual([A, B, RUNNING]);
    expect(completedRuns([A, RUNNING], null)).toEqual([A]); // a running row that is not the caller's current run
    expect(RUN_STATUSES).toContain('cancelled');
  });

  it('filters by id (any case, any part), created day, source and use case', () => {
    const all = [A, B];
    expect(filterRuns(all, NO_FILTER)).toEqual(all);
    expect(filterRuns(all, { ...NO_FILTER, id: '9m4t' })).toEqual([A]);
    expect(filterRuns(all, { ...NO_FILTER, from: '2026-11-21' })).toEqual([A]);
    expect(filterRuns(all, { ...NO_FILTER, to: '2026-11-20' })).toEqual([B]);
    expect(filterRuns(all, { ...NO_FILTER, source: 'upload' })).toEqual([B]);
    expect(filterRuns(all, { ...NO_FILTER, source: 'simulation' })).toEqual([A]); // no source = a simulation
    expect(filterRuns(all, { ...NO_FILTER, useCase: 'cargo_loading' })).toEqual([A]);
    expect(filterRuns(all, { ...NO_FILTER, useCase: 'none' })).toEqual([B]);
  });

  it('pages rows and clamps a page past the end', () => {
    const rows = Array.from({ length: 23 }, (_, i) => i);
    expect(pageOf(rows, 0, 10)).toEqual({ rows: rows.slice(0, 10), page: 0, count: 3 });
    expect(pageOf(rows, 9, 10)).toEqual({ rows: [20, 21, 22], page: 2, count: 3 });
    expect(pageOf([], 0, 10)).toEqual({ rows: [], page: 0, count: 1 });
  });

  it('measures progress over every environment of the run', () => {
    const run = {
      request: { environments: ['matlab', 'python'], instances: { count: 10 } },
      envs: {
        matlab: { instancesDone: 2, instancesTotal: 10 },
        python: { instancesDone: 8, instancesTotal: 10 },
      },
    } as unknown as PublicRun;
    expect(progressShare(run)).toBe(0.5);
    expect(progressShare({ ...run, envs: {} })).toBe(0);
  });

  it('writes Created as a short day over the time', () => {
    const now = new Date(2026, 10, 27, 16, 0).getTime();
    const words = { today: 'Today', yesterday: 'Yesterday' };
    expect(createdParts(new Date(2026, 10, 27, 9, 12).toISOString(), now, 'en-GB', words)).toEqual({
      day: 'Today',
      time: '09:12',
    });
    expect(createdParts(new Date(2026, 10, 26, 18, 30).toISOString(), now, 'en-GB', words).day).toBe(
      'Yesterday',
    );
    expect(createdParts(new Date(2026, 10, 20, 8, 0).toISOString(), now, 'en-GB', words).day).toBe('20 Nov');
    expect(createdParts(new Date(2025, 0, 3, 8, 0).toISOString(), now, 'en-GB', words).day).toBe(
      '3 Jan 2025',
    );
  });

  it('renders the table: id first, progress on the running row, active row tinted, select only on other rows', () => {
    const html = render(
      <RunsTable
        rows={[RUNNING, A, B]}
        none={false}
        activeId={A.runId}
        inProgress={RUNNING.runId}
        progress={0.62}
        busy={false}
        onSelect={() => undefined}
        onDetails={() => undefined}
        onDownload={() => undefined}
        onDelete={() => undefined}
        now={Date.parse('2026-11-27T16:00:00.000Z')}
      />,
    );
    expect(html.indexOf('>Run<')).toBeLessThan(html.indexOf('>Use case<'));
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="62"');
    expect(html).toContain('class="w10-progress" style="width:62%"');
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="true" class="bg-highlight\/12 font-semibold group"/);
    expect(html).toContain('Active run');
    // B can be selected (button + pointer row); A is active; the running row cannot be selected.
    expect(html.match(/aria-label="Select as active run"/g)).toHaveLength(1); // icon button, the label is its name
    expect(html.match(/cursor-pointer/g)).toHaveLength(1);
    expect(html.match(/aria-haspopup="menu"/g)).toHaveLength(3);
    expect(html).toContain('aria-label="Actions for run HV7NXE3B"'); // the random end of the id
    expect(html).toContain('Showing 1 to 3 of 3');
    expect(html).toContain('Cargo-ship loading');
  });

  it('says why the list is empty: no run yet, or no match', () => {
    const table = (none: boolean) =>
      render(
        <RunsTable
          rows={[]}
          none={none}
          inProgress={null}
          progress={null}
          busy={false}
          onSelect={() => undefined}
          onDetails={() => undefined}
          onDownload={() => undefined}
          onDelete={() => undefined}
        />,
      );
    expect(table(true)).toContain('No run yet');
    expect(table(false)).toContain('No run matches these filters.');
  });

  it('shows the use case with its icon, or None', () => {
    expect(render(<UseCaseBadge id="cutting_stock" />)).toContain('Cutting stock');
    expect(render(<UseCaseBadge id={undefined} />)).toContain('None');
  });

  it('highlights the run open as the active dataset, and only that one', () => {
    const rows = [{ id: 'a' }, { id: 'b' }];
    const html = renderToStaticMarkup(
      <DataTable
        columns={[{ key: 'id', header: 'Id', value: (r) => r.id }]}
        rows={rows}
        rowKey={(r) => r.id}
        sortLabel="Sort by"
        empty="None"
        current={(r) => r.id === 'b'}
      />,
    );
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toMatch(/<tr aria-current="true" class="bg-accent font-semibold"><td[^>]*>b</);
  });
});

describe('W-10 run files from this computer (ADR 0022)', () => {
  it('signed in: the load button sits in W-10 and W-15 is gone; without the server, W-15 stays', () => {
    const select = render(<SelectView />, signedIn);
    expect(select).toContain('aria-label="Load run files from this computer"');
    expect(select).toMatch(/type="file" accept=".json,application\/json" multiple=""/);
    expect(select).not.toContain('id="W-15-title"');
    expect(render(<SelectView />)).toContain('id="W-15-title"'); // no AuthProvider: server features off
    expect(render(<SelectView />, { ...signedIn, user: null })).not.toContain('id="W-15-title"'); // sign-in gate
  });

  it('Source tells a simulation from an uploaded file (with its name) and a showcase run', () => {
    const cell = (entry: { source?: 'simulation' | 'upload' | 'showcase'; fileName?: string }) =>
      render(<SourceBadge entry={entry} />);
    expect(cell({})).toContain('Simulation');
    expect(cell({ source: 'simulation' })).toContain('Simulation');
    const upload = cell({ source: 'upload', fileName: 'run-18-11-26-19-32.json' });
    expect(upload).toContain('Uploaded');
    expect(upload).toContain('title="run-18-11-26-19-32.json"');
    expect(cell({ source: 'showcase' })).toContain('Showcase');
  });

  it('marks the row of the active dataset: opened file name first, then the server block of the file', () => {
    const id = '01KAA0000000000000000000ZZ';
    const loaded = (fileName: string, runId?: string) =>
      ({
        slot: 'python',
        fileName,
        run: { server: runId ? { run_id: runId } : undefined },
      }) as unknown as LoadedRun;
    expect(activeRunId(loaded(`run-${id}-python.json`, 'OTHER'))).toBe(id); // an upload that came from a server run
    expect(activeRunId(loaded('local.json', id))).toBe(id);
    expect(activeRunId(loaded('local.json'))).toBeUndefined();
    expect(activeRunId(null)).toBeUndefined();
  });
});

describe('Open as active dataset (W-10, W-13)', () => {
  it('makes the opened run active: keeps the environment when the run has it, else takes one of the run slots', () => {
    expect(slotAfterOpen('matlab', ['python'])).toBe('python'); // a Python-only run while MATLAB was active
    expect(slotAfterOpen('matlab', ['matlab', 'python'])).toBe('matlab');
    expect(slotAfterOpen(null, ['python'])).toBe('python');
    expect(slotAfterOpen('python', [])).toBeNull();
  });

  it('an uploaded run opened from W-10 is its own dataset, apart from a CLI file in the other slot', () => {
    const id = '01KAA0000000000000000000ZZ';
    const upload = { slot: 'python', fileName: `run-${id}-python.json`, run: {} } as unknown as LoadedRun;
    const cli = { slot: 'matlab', fileName: 'run-18-11-26-19-30.json', run: {} } as unknown as LoadedRun;
    expect(datasetOf(upload)).toBe(id);
    expect(datasetOf(cli)).toBeNull();
  });
});

describe('W-12 progress', () => {
  const run = (status: RunStatus): PublicRun => ({
    runId: '01JD0000000000000000000000',
    version: 7,
    status,
    request: {
      environments: ['matlab', 'python'],
      seed: 2026,
      instances: { count: 12, min_items: 10, max_items: 48, max_coefficient: 100, capacity_ratio: 0.5 },
      algorithms: ['dp', 'qubo'],
      algorithm_config: {},
    },
    createdAt: '2026-11-20T10:00:00.000Z',
    phases: {
      queued: { start: '2026-11-20T10:00:00.000Z', end: '2026-11-20T10:00:01.000Z' },
      instances: { start: '2026-11-20T10:00:01.000Z', end: '2026-11-20T10:00:03.000Z' },
      execution: {
        start: '2026-11-20T10:00:03.000Z',
        end: status === 'running' ? null : '2026-11-20T10:01:03.000Z',
      },
    },
    envs: {
      python: {
        state: 'running',
        vm: { instanceId: 'i-1', type: 'c7g.xlarge', market: 'spot' },
        processes: 4,
        instancesDone: 6,
        instancesTotal: 12,
        currentAlgorithm: 'qubo',
        startedAt: null,
        etaSeconds: 30,
      },
    },
    ...(status === 'failed' ? { error: { code: 'Spot.Interrupted', message: 'capacity lost' } } : {}),
  });
  const show = (status: RunStatus) =>
    render(<W81Progress run={run(status)} onCancel={() => undefined} cancelling={false} />);

  it.each(RUN_STATUSES)('renders status %s', (status) => {
    const html = show(status);
    expect(html).toContain(`data-status="${status}"`);
    expect(html.includes('Cancel the run')).toBe(!['succeeded', 'failed', 'cancelled'].includes(status));
  });

  it('shows phases, counters, current algorithm chip, ETA and machine per environment', () => {
    const html = show('running');
    expect(html).toContain('data-phase-state="active"'); // execution
    expect(html.match(/data-phase-state="done"/g)).toHaveLength(2);
    expect(html.match(/data-phase-state="pending"/g)).toHaveLength(2);
    expect(html).toContain('6 / 12');
    expect(html).toContain('0 / 12'); // matlab: no progress yet, total from the request
    expect(html).toMatch(/<span data-chip=""[^>]*>QUBO Octave<\/span>/); // former id qubo shows its new name
    expect(html).toContain('30 s');
    expect(html).toContain('c7g.xlarge · spot');
    expect(html).toContain('Waiting'); // matlab has no progress yet
  });

  it('a cancelled run shows its status for environments that never reported an end', () => {
    const html = show('cancelled');
    expect(html).not.toContain('>Running<');
    expect(html.match(/>Cancelled</g)?.length).toBeGreaterThanOrEqual(3); // run notice + both env cards
  });

  it('shows a cancel error on the card', () => {
    const html = render(
      <W81Progress
        run={run('running')}
        onCancel={() => undefined}
        cancelling={false}
        cancelError="conflict"
      />,
    );
    expect(html).toContain('conflict');
  });

  it('W-13 Make active, then Active (disabled) while the run is the active dataset', () => {
    const done = { ...run('succeeded'), outputs: { files: { python: 'python.json.gz' } } } as PublicRun;
    const result = (fileName: string) =>
      renderToStaticMarkup(
        <LanguageProvider initial="en">
          <RunsProvider initial={[{ ...loadFixture('python'), fileName }]}>
            <W82Result run={done} />
          </RunsProvider>
        </LanguageProvider>,
      );
    const other = result('run-python.json');
    expect(other).toMatch(/<button type="button" class="[^"]*">Make active<\/button>/);
    expect(other).not.toContain('Open in Knapview');
    const active = result(`run-${done.runId}-python.json`);
    expect(active).toMatch(/<button type="button" class="[^"]*" disabled="">Active<\/button>/);
  });

  it('shows the error of a failed run and no ETA once finished', () => {
    const html = show('failed');
    expect(html).toContain('capacity lost (Spot.Interrupted)');
    expect(html).not.toContain('30 s');
  });
});

describe('W-11 use case (ADR 0026)', () => {
  const custom = initialForm(catalog);

  it('starts on Custom and sends no use case', () => {
    expect(custom.useCase).toBeNull();
    expect(build(custom, catalog).request).not.toHaveProperty('use_case');
  });

  it.each(USE_CASE_IDS)('%s: picking it fills in its preset, a valid request that names it', (id) => {
    const form = applyUseCase(custom, id);
    const { request, errors } = build(form, catalog);
    expect(errors).toEqual([]);
    expect(request?.use_case).toBe(id);
    // The number of simulations is the saved 100 (both use cases allow it), not the preset's.
    // Only the ratio of its own family is sent.
    const { correlation, ...preset } = USE_CASES[id].preset;
    expect(request?.instances).toEqual({
      ...preset,
      count: 100,
      correlation: {
        families: correlation.families,
        ...(id === 'cutting_stock' ? { strong_offset_ratio: correlation.strong_offset_ratio } : {}),
      },
    });
  });

  it('each use case keeps its own typed values; only the current ones are sent (ADR 0040)', () => {
    const typed = setInstance(custom, 'max_coefficient', '77');
    const cargo = setInstance(applyUseCase(typed, 'cargo_loading'), 'min_items', '90');
    expect(cargo.instances.max_coefficient).toBe('59');
    const back = applyUseCase(cargo, null);
    expect(back.useCase).toBeNull();
    expect([back.instances, back.correlation]).toEqual([typed.instances, typed.correlation]);
    const { request } = build(back, catalog);
    expect(request).toEqual(build(typed, catalog).request);
    expect(request).not.toHaveProperty('kept');
    expect(applyUseCase(back, 'cargo_loading').instances.min_items).toBe('90');
    // Picking the current one changes no value.
    expect(applyUseCase(typed, null).instances).toEqual(typed.instances);
  });

  it('only an error inside the settings panel opens it', () => {
    const error = (path: string) => hasInstanceError([{ path, key: 'w11.err.number' }]);
    expect(error('instances.max_items')).toBe(true);
    expect(error('instances.correlation.weak_noise_ratio')).toBe(true);
    expect(error('instances.count')).toBe(false); // in Settings (ADR 0034)
    expect(error('algorithm_config.qubo.repeats')).toBe(false);
  });

  it('cargo loading: a ship of 50 containers sent as capacity_items, 80 to 100 items of 3 t on average (ADR 0035)', () => {
    const form = applyUseCase(custom, 'cargo_loading');
    expect([form.instances.min_items, form.instances.max_items, form.instances.max_coefficient]).toEqual([
      '80',
      '100',
      '59',
    ]);
    const { request, errors } = build(form, catalog);
    expect(errors).toEqual([]);
    expect(request?.instances).toMatchObject({
      min_items: 80,
      max_items: 100,
      max_coefficient: 59,
      capacity_items: 50,
    });
    expect(request?.instances).not.toHaveProperty('capacity_ratio');
    // Every algorithm the form selected: cargo has no algorithm list any more.
    expect(USE_CASES.cargo_loading.algorithms).toBeUndefined();
    expect(request!.algorithms).toEqual(build(custom, catalog).request!.algorithms);
    // A pro account (100 items) runs the whole cargo range.
    const pro = accountBounds(PRO.rules);
    expect(build(form, catalog, pro).errors).toEqual([]);
    expect(build(setInstance(form, 'max_items', '101'), catalog, pro).errors).toEqual([
      { path: 'instances.max_items', key: 'w11.err.range', params: { min: 80, max: 100 } },
    ]);
  });

  it('checks the use case rules at their field, after the run limits', () => {
    const form = applyUseCase(custom, 'cargo_loading');
    form.instances = { ...form.instances, max_coefficient: '305', min_items: '79' };
    const plan: RunPlan = { count: 101, environments: ['python'], computers: {} };
    expect(build(form, catalog, undefined, plan).errors).toEqual([
      { path: 'instances.count', key: 'w11.err.range', params: { min: 10, max: 100 } },
      { path: 'instances.min_items', key: 'w11.err.range', params: { min: 80, max: 100 } },
      { path: 'instances.max_coefficient', key: 'w11.err.fixed', params: { value: 59 } },
    ]);
  });

  it('capacity: ratio × items × mean weight, for the fewest and the most items; none while a value is half-typed', () => {
    const v = { count: 20, min_items: 40, max_items: 200, max_coefficient: 500, capacity_ratio: 0.5 };
    expect(capacityRange(v)).toEqual({ lo: 0.5 * 40 * 250.5, hi: 0.5 * 200 * 250.5 });
    expect(capacityRange({ ...v, capacity_ratio: '' })).toBeNull();
    // A ship in items: that many average items, whatever the item count (ADR 0032).
    expect(capacityRange({ ...v, capacity_ratio: undefined, capacity_items: 2000 })).toEqual({
      lo: 2000 * 250.5,
      hi: 2000 * 250.5,
    });
  });

  const panel = (form: RunForm, props: Partial<ComponentProps<typeof InstanceConfig>> = {}) =>
    render(
      <InstanceConfig
        values={form.instances}
        correlation={form.correlation}
        useCase={form.useCase}
        onUseCase={() => undefined}
        onChange={() => undefined}
        onCorrelation={() => undefined}
        open
        onOpen={() => undefined}
        {...props}
      />,
    );

  it('closed, the panel keeps the five values in view', () => {
    const html = panel(custom, { open: false });
    expect(html).toContain('<details>');
    const facts = [...html.matchAll(/<dt[^>]*>(.*?)<\/dt><dd[^>]*>(.*?)<\/dd>/g)].map((m) => [
      m[1],
      m[2].replace(/<[^>]+>/g, ' ').trim(),
    ]);
    expect(facts.slice(0, 4)).toEqual([
      ['Items', '10 to 48'],
      ['Max coefficient', '100'],
      ['Capacity ratio', '0.5'],
      ['Capacity', '≈ 253 to 1,212'],
    ]);
    expect(facts[4][0]).toBe('Families');
    const cargo = panel(applyUseCase(custom, 'cargo_loading'), { open: false });
    for (const text of ['>Containers<', '>80 to 100<', '>50 containers<', '>≈ 150 t<'])
      expect(cargo).toContain(text);
    expect(panel(custom)).toContain('<details open="">');
    expect(panel(custom)).not.toContain('<dl');
  });

  it('a family that is off keeps its ratio in place, disabled, with its value and no error (ADR 0041)', () => {
    const one = {
      ...custom,
      correlation: { families: ['strongly_correlated'], weak_noise_ratio: 'x', strong_offset_ratio: '0.3' },
    };
    const errors = { weak_noise_ratio: 'Enter a number.', strong_offset_ratio: 'Between 0 and 1.' };
    const input = (html: string, key: string) =>
      new RegExp(`<input [^>]*title="correlation\\.${key}[^>]*>`).exec(html)![0];
    const html = panel(one, { errors });
    expect(input(html, 'weak_noise_ratio')).toMatch(/disabled="".*value="x"/);
    expect(html).not.toContain('Enter a number.');
    expect(input(html, 'strong_offset_ratio')).toMatch(/aria-invalid="true".*value="0.3"/);
    expect(input(html, 'strong_offset_ratio')).not.toContain('disabled=""');
    expect(html).toMatch(/role="status"[^>]*>Strong offset · Between 0 and 1\.</);
    // No family at all: said at once, before any ratio.
    const none = panel({ ...one, correlation: { ...one.correlation, families: [] } }, { errors });
    expect(none).toMatch(/role="status"[^>]*>Choose at least one family\.</);
  });

  it('edit: fixed values are text with a lock, bounded ones keep their slider and describe the range', () => {
    const form = applyUseCase(custom, 'cargo_loading');
    const html = panel(form);
    // Radio buttons: Cargo-ship loading (checked) and Custom; cutting stock is hidden for now.
    expect(html.match(/<input type="radio"/g)).toHaveLength(2);
    expect(html).toMatch(
      /<input type="radio" class="sr-only" name="[^"]+" checked=""\/>.*?Cargo-ship loading/,
    );
    expect(html).not.toContain('Cutting stock');
    // Its family is on, the two others off; all three are locked and say why.
    const why = /<span id="([^"]+-message)" role="status"[^>]*>.*?fixed by the use case<\/span>/.exec(
      html,
    )![1];
    expect(html.split(`aria-describedby="${why}"`)).toHaveLength(4);
    expect(html).not.toContain('Number of simulations'); // in Settings
    expect(html).toContain('Items per simulation');
    // The ship in place of the capacity ratio: 50 containers, 50 × 30 × 100 kg.
    expect(html).toContain('Ship capacity');
    expect(html).toContain('50 containers');
    expect(html).toMatch(/Capacity<strong[^>]*>≈ 150 t</);
    expect(html).toMatch(/role="status"/);
    expect(html).not.toMatch(/aria-label="max_coefficient"/); // fixed: no slider
    expect(html).not.toMatch(/aria-label="capacity_ratio"/);
    expect(html).not.toMatch(/aria-label="capacity_items"/);
    // A use-case range is the slider's own min and max, not a band on the run limits; the field describes it.
    expect(html).toMatch(/aria-describedby="([^"]+-range)".*<span id="\1" class="sr-only">80 to 100</s);
    expect(html).toMatch(/aria-label="min_items"[^>]*min="80" max="100"/);
    // A lock on the max coefficient, the ship capacity and the families.
    expect(html.match(/fixed by the use case/g)).toHaveLength(3);
    // 3 disabled checkboxes, only None checked; its family uses no ratio.
    const boxes = [...html.matchAll(/<input type="checkbox"[^>]*>/g)].map((m) => m[0]);
    expect(boxes).toHaveLength(3);
    expect(boxes.every((b) => b.includes('disabled=""'))).toBe(true);
    expect(boxes.filter((b) => b.includes('checked=""'))).toHaveLength(1);
    expect(html.match(/<input [^>]*title="correlation\.[^>]*disabled=""/g)).toHaveLength(2);
    expect(html).toContain('data-use-case="cargo_loading"');
  });

  it('summary: the use case of a server run, Custom for a file without one', () => {
    const run = loadFixture('python').run;
    expect(runUseCase(run)).toBeNull();
    const props = {
      values: run.instance_config,
      correlation: run.instance_config.correlation!,
      algorithms: ['dp', 'greedy'],
      environments: [{ env: 'python' as const, machine: 'c7g.xlarge' }, { env: 'matlab' as const }],
    };
    const plain = render(<InstanceSummary useCase={runUseCase(run)} {...props} />);
    expect(plain).toContain('>Custom<');
    expect(plain).not.toContain('fixed by the use case');
    expect(plain).toContain('The binary knapsack problem');
    expect(plain).toContain('Runs use Python (c7g.xlarge) and MATLAB.');
    expect(plain).not.toMatch(/\{\w+\}/); // every placeholder is filled
    const served = { ...run, server: { request: { use_case: 'cutting_stock' } } } as unknown as typeof run;
    expect(runUseCase(served)).toBe('cutting_stock');
    expect(runUseCase({ server: { request: { use_case: 'portfolio' } } })).toBeNull(); // a removed placeholder id reads as Custom
    const html = render(<InstanceSummary useCase="cutting_stock" {...props} />);
    expect(html).toContain('>Cutting stock<');
    expect(html.match(/fixed by the use case/g)).toHaveLength(1); // the families
    const cargo = render(
      <InstanceSummary
        {...props}
        useCase="cargo_loading"
        values={{ ...props.values, count: 20, min_items: 80, max_items: 100, max_coefficient: 59 }}
      />,
    );
    expect(cargo).toContain('weight of 50 average containers');
    expect(cargo).toContain('The dataset has 20 instances:');
    expect(cargo).toContain('80 to 100');
    expect(cargo).toContain('between 0.1 and 5.9 t');
    expect(cargo).not.toMatch(/\{\w+\}|\*\*/);
  });
});
