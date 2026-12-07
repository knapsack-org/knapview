import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { User } from 'oidc-client-ts';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountRules, AlgorithmCatalog, MeResponse } from '@/api/types';
import { AuthContext, type AuthValue } from '@/auth/AuthProvider';
import { LanguageProvider } from '@/i18n/useT';
import { clearRunDraft, runDraft, saveRunDraft } from '@/state/run-draft';
import { RunsProvider } from '@/state/RunsProvider';
import {
  accountComputers,
  countChoices,
  DEFAULT_SETTINGS,
  effectiveCount,
  parseSettings,
  runPlan,
  type SimulationSettings,
} from '@/state/simulation-settings';
import { accountCatalog, algorithmDefaults, initialForm, W80Form } from '@/views/RunView';
import { configToSave, SimulationSettings as SettingsTab } from '@/views/SimulationSettings';

const catalog = JSON.parse(
  readFileSync(fileURLToPath(new URL('../fixtures/catalog-server.json', import.meta.url)), 'utf8'),
) as AlgorithmCatalog;

const PRO: AccountRules = {
  weeklyCredits: 500,
  maxInstances: 50,
  maxItems: 100,
  maxCoefficient: 1000,
  blockedAlgorithms: ['ising', 'qubo_a10'],
  environments: ['matlab', 'python'],
  computers: ['c7g.xlarge-spot'],
};
const PREMIUM: AccountRules = {
  ...PRO,
  weeklyCredits: 2000,
  maxInstances: 100,
  maxItems: 200,
  blockedAlgorithms: [],
  computers: ['c7g.xlarge-spot', 'c7g.xlarge-on-demand', 'c7g.2xlarge-spot', 'c7g.4xlarge-spot'],
};
const me = (type: MeResponse['type'], rules: AccountRules | null): MeResponse => ({
  type,
  rules,
  credits: null,
});

const auth = (userId: string | null, account: MeResponse | null | undefined): AuthValue => ({
  enabled: true,
  ready: true,
  user: userId ? ({ profile: { sub: userId }, expired: false } as unknown as User) : null,
  token: () => (userId ? 't' : null),
  signIn: () => undefined,
  passwordSignIn: null,
  signOut: () => undefined,
  account,
  reloadAccount: () => undefined,
});

const render = (view: ReactNode, value: AuthValue) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <LanguageProvider initial="en">
        <AuthContext.Provider value={value}>
          <RunsProvider initial={[]}>{view}</RunsProvider>
        </AuthContext.Provider>
      </LanguageProvider>
    </MemoryRouter>,
  );

/** A browser storage for the tests (they run in Node). */
let store: Map<string, string>;
beforeEach(() => {
  store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  clearRunDraft();
});
const save = (userId: string, settings: Partial<SimulationSettings>) =>
  store.set(`kbv.simulation.${userId}`, JSON.stringify({ ...DEFAULT_SETTINGS, ...settings }));

describe('reading saved settings never fails', () => {
  it('gives the defaults for nothing, damaged text and other JSON', () => {
    for (const raw of [null, '', '{', 'null', '[]', '3', '"x"', '{}'])
      expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps each part that can be read and replaces the others', () => {
    expect(
      parseSettings(
        JSON.stringify({
          count: 250,
          environments: ['python', 'julia'],
          computers: { python: 'c7g.4xlarge-spot', matlab: 3, julia: 'x' },
          off: ['sa', 4, null],
          config: { ga: { repeats: 2, x: 'text', y: null, z: true }, sa: 'nope' },
        }),
      ),
    ).toEqual({
      count: 100,
      environments: ['python'],
      computers: { python: 'c7g.4xlarge-spot' },
      off: ['sa'],
      config: { ga: { repeats: 2, z: true }, sa: {} },
    });
    const whole: SimulationSettings = {
      count: 50,
      environments: ['matlab'],
      computers: { matlab: 'c7g.2xlarge-spot' },
      off: ['qubo_a10'],
      config: { sa: { repeats: 3 } },
    };
    expect(parseSettings(JSON.stringify(whole))).toEqual(whole);
  });
});

describe('number of simulations', () => {
  it('offers what the account and the use case allow', () => {
    expect(countChoices(1000, null)).toEqual([10, 50, 100]);
    expect(countChoices(100, null)).toEqual([10, 50, 100]);
    expect(countChoices(50, null)).toEqual([10, 50]);
    expect(countChoices(0, null)).toEqual([]);
    expect(countChoices(100, 'cargo_loading')).toEqual([10, 50, 100]); // 10 to 100 (S3)
    expect(countChoices(50, 'cargo_loading')).toEqual([10, 50]);
    expect(countChoices(100, 'cutting_stock')).toEqual([50, 100]); // 20 to 100
  });

  it('takes the saved number, else the largest allowed below it, else the smallest allowed', () => {
    expect(effectiveCount(50, 100, null)).toBe(50);
    expect(effectiveCount(100, 50, null)).toBe(50);
    expect(effectiveCount(100, 10, null)).toBe(10);
    expect(effectiveCount(100, 100, 'cargo_loading')).toBe(100);
    expect(effectiveCount(10, 100, 'cutting_stock')).toBe(50);
    expect(effectiveCount(100, 5, null)).toBeNull();
    expect(effectiveCount(100, 10, 'cutting_stock')).toBeNull();
  });
});

describe('what the settings make of a run', () => {
  const saved: SimulationSettings = {
    ...DEFAULT_SETTINGS,
    count: 100,
    environments: ['matlab'],
    computers: { matlab: 'c7g.4xlarge-spot', python: 'gone' },
  };

  it('premium: everything that was chosen', () => {
    expect(runPlan(saved, ['matlab', 'python'], PREMIUM, null)).toEqual({
      count: 100,
      environments: ['matlab'],
      computers: { matlab: 'c7g.4xlarge-spot' },
    });
  });

  it('downgraded to pro: the allowed values are used, and the saved ones do not change', () => {
    const before = structuredClone(saved);
    expect(runPlan(saved, ['matlab', 'python'], PRO, null)).toEqual({
      count: 50,
      environments: ['matlab'],
      computers: { matlab: 'c7g.xlarge-spot' },
    });
    expect(saved).toEqual(before);
    expect(accountComputers(PRO).map((c) => c.id)).toEqual(['c7g.xlarge-spot']);
    expect(accountComputers(PREMIUM)).toHaveLength(4);
  });

  it('no saved environment on offer: all of those on offer; an unknown computer: the default one', () => {
    const plan = runPlan(saved, ['python'], PREMIUM, null);
    expect(plan.environments).toEqual(['python']);
    expect(plan.computers).toEqual({ python: 'c7g.xlarge-spot' });
    expect(runPlan(DEFAULT_SETTINGS, ['matlab', 'python'], PRO, null).environments).toEqual([
      'matlab',
      'python',
    ]);
    expect(runPlan(saved, [], PRO, null).environments).toEqual([]);
  });

  it('without account rules, only the server limit applies', () => {
    expect(runPlan(saved, ['matlab'], null, null).count).toBe(100);
  });
});

describe('default algorithms', () => {
  it('a new algorithm starts selected; the reference cannot be off; unknown ids change nothing', () => {
    const { algorithms } = algorithmDefaults(catalog, { ...DEFAULT_SETTINGS, off: ['dp', 'sa', 'removed'] });
    expect(algorithms).toContain('dp');
    expect(algorithms).not.toContain('sa');
    expect(algorithms).toHaveLength(initialForm(catalog).algorithms.length - 1);
  });

  it('uses saved values that are valid and of the right type; the others fall back to the catalog', () => {
    const defaults = algorithmDefaults(catalog, DEFAULT_SETTINGS).config;
    const at = (repeats: number | boolean) =>
      algorithmDefaults(catalog, { ...DEFAULT_SETTINGS, config: { ilp: { repeats } } }).config.ilp.repeats;
    expect(at(4)).toBe('4');
    for (const bad of [6, 0, 1.5, true]) expect(at(bad)).toBe(defaults.ilp.repeats);
  });

  it('saves only what differs, keeps the last valid value of a field with an error, and what is not in this catalog', () => {
    const pro = accountCatalog(catalog, PRO);
    const typed = algorithmDefaults(pro, DEFAULT_SETTINGS).config;
    const saved = { ilp: { repeats: 4 }, ising: { repeats: 2 } };
    const set = (repeats: string) => configToSave(saved, pro, { ...typed, ilp: { ...typed.ilp, repeats } });

    expect(set('5')).toEqual({ config: { ilp: { repeats: 5 }, ising: { repeats: 2 } }, errors: [] });
    expect(set(String(typed.ilp.repeats)).config).toEqual({ ising: { repeats: 2 } }); // back to the default
    const bad = set('9');
    expect(bad.errors.map((e) => e.path)).toEqual(['algorithm_config.ilp.repeats']);
    expect(bad.config).toEqual(saved);
    expect(saved).toEqual({ ilp: { repeats: 4 }, ising: { repeats: 2 } });
  });
});

describe('run page', () => {
  const form = (userId: string, account: MeResponse) =>
    render(
      <W80Form
        catalog={accountCatalog(catalog, account.rules)}
        account={account}
        onSubmit={() => undefined}
        busy={false}
        submitError={null}
      />,
      auth(userId, account),
    );
  const planOf = (html: string) =>
    /<section aria-label="Run settings"[\s\S]*?<\/section>/.exec(html)![0].replace(/<[^>]+>/g, ' ');

  it('shows the saved choices read only, with the way to Settings, for each user apart', () => {
    save('alice', { count: 50, environments: ['python'] });
    const alice = form('alice', me('premium', PREMIUM));
    expect(planOf(alice)).toMatch(/Number of simulations\s+50\s+Environments\s+Python\s+Change in Settings/);
    expect(alice).toContain('href="/settings?tab=simulation"');
    expect(alice).not.toMatch(/aria-label="(count|MATLAB|Python)"/); // no field for them
    expect(planOf(form('bob', me('premium', PREMIUM)))).toMatch(
      /simulations\s+100\s+Environments\s+MATLAB, Python/,
    );
  });

  it('says why the number differs: the account, or the use case', () => {
    save('alice', { count: 100 });
    expect(planOf(form('alice', me('pro', PRO)))).toContain(
      '50 simulations: your account allows up to 50 (your setting: 100).',
    );
    saveRunDraft('alice', { ...initialForm(catalog), useCase: 'cargo_loading' });
    expect(planOf(form('alice', me('premium', PREMIUM)))).not.toContain('your setting'); // cargo allows 100
    save('alice', { count: 10 });
    saveRunDraft('alice', { ...initialForm(catalog), useCase: 'cutting_stock' });
    expect(planOf(form('alice', me('premium', PREMIUM)))).toContain(
      '50 simulations: Cutting stock allows 20 to 100 (your setting: 10).',
    );
  });

  it('says so when no number fits', () => {
    expect(planOf(form('alice', me('pro', { ...PRO, maxInstances: 5 })))).toContain(
      'No number of simulations fits both your account and this use case.',
    );
  });

  it('starts with the algorithms of Settings; those changed for one run stay, and can go back', () => {
    save('alice', { off: ['sa'] });
    const picked = (html: string, label: string) =>
      new RegExp(`aria-label="${label}"[^>]*checked=""`).test(html);
    const fresh = form('alice', me('premium', PREMIUM));
    expect(picked(fresh, 'Simulated Annealing')).toBe(false);
    expect(fresh).not.toContain('Use my defaults');

    // A draft that follows Settings takes their new choice, a changed one does not.
    const draft = initialForm(catalog); // every algorithm
    saveRunDraft('alice', draft);
    expect(picked(form('alice', me('premium', PREMIUM)), 'Simulated Annealing')).toBe(false);
    saveRunDraft('alice', { ...draft, ownAlgorithms: true });
    const own = form('alice', me('premium', PREMIUM));
    expect(picked(own, 'Simulated Annealing')).toBe(true);
    expect(own).toContain('Use my defaults');
  });

  it('gives a draft back to its user only, within the limits of the account, and not after a sign-out', () => {
    const draft = initialForm(catalog);
    draft.instances = { ...draft.instances, max_items: '180' };
    saveRunDraft('alice', draft);
    expect(runDraft('bob')).toBeNull();
    expect(runDraft(null)).toBeNull();
    expect(form('alice', me('premium', PREMIUM))).toMatch(/aria-label="max_items"[^>]*value="180"/);
    expect(form('alice', me('pro', PRO))).toMatch(/aria-label="max_items"[^>]*value="100"/);
    expect(form('bob', me('premium', PREMIUM))).toMatch(/aria-label="max_items"[^>]*value="48"/);
    clearRunDraft();
    expect(runDraft('alice')).toBeNull();
  });

  it('works when the browser refuses its storage', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
    });
    expect(planOf(form('alice', me('pro', PRO)))).toMatch(/simulations\s+50/);
  });
});

describe('Settings › Simulation', () => {
  const counts = (html: string) =>
    [...html.matchAll(/<input type="radio"[^>]*>/g)].map((m) => ({
      off: m[0].includes('disabled=""'),
      on: m[0].includes('checked=""'),
      value: /value="(\d+)"/.exec(m[0])![1],
    }));

  it.each([
    ['a guest', auth(null, null), 'Sign in with a Pro account or higher', true],
    ['a viewer', auth('v', me('viewer', null)), 'Your account cannot run simulations', false],
  ] as const)('%s: every choice is off, with the reason, and Python only', (_who, value, text, signIn) => {
    const html = render(<SettingsTab />, value);
    expect(html).toContain(text);
    expect(html.includes('href="/#sign-in"')).toBe(signIn);
    expect(counts(html)).toHaveLength(3);
    expect(counts(html).every((c) => c.off && !c.on)).toBe(true);
    expect(html).toContain('>Python</p>');
    expect(html).not.toContain('MATLAB');
  });

  it('a skeleton while the account or the catalog loads; a notice without the server', () => {
    for (const account of [undefined, me('pro', PRO)]) {
      const html = render(<SettingsTab />, auth('alice', account));
      expect(html).toMatch(/aria-busy="true"[^>]*><span role="status"[^>]*>Loading…</);
      expect(html).not.toContain('type="radio"');
    }
    expect(render(<SettingsTab />, { ...auth(null, null), enabled: false })).toContain('not connected to');
  });
});
