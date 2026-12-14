import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, makeApi, type Api } from '@/api/client';
import { fetchRunFiles } from '@/api/results';
import {
  DEFAULT_CORRELATION,
  DEFAULT_INSTANCE_CONFIG,
  ENVIRONMENTS,
  FAMILIES,
  LIMITS,
  PHASES,
  PROBLEM_TYPES,
  USE_CASES,
  isTerminalStatus,
  type AlgorithmCatalog,
  type AlgorithmEntry,
  COMPUTERS,
  DEFAULT_COMPUTER,
  type Environment,
  type Family,
  type JsonSchema,
  type AccountRules,
  type MeResponse,
  runCost,
  type PublicRun,
  type RequestInstances,
  type RunRequestInput,
  type RunStatus,
  type UseCaseId,
  type UseCaseRuleKey,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { AlgoChip, Bar, Loading, Notice, Skeleton } from '@/components/bits';
import {
  AlgorithmsConfig,
  CORRELATION_RATIO,
  ENV_LABEL,
  INSTANCE_BOUNDS,
  InstanceConfig,
  InstanceSummary,
  isFixed,
  ruleOf,
  SettingRow,
  SettingToggle,
  withUseCaseItems,
  type Bounds,
} from '@/components/config';
import { Icon } from '@/components/Icon';
import { WidgetCard } from '@/components/WidgetCard';
import { download } from '@/export/csv';
import type { Key } from '@/i18n/en';
import { useT, type Translate } from '@/i18n/useT';
import { Link, ROUTES, useNavigate, useQueryParam } from '@/lib/nav';
import { runDraft, saveRunDraft } from '@/state/run-draft';
import { datasetOf, slotAfterOpen, useRuns } from '@/state/RunsProvider';
import {
  accountMaxCount,
  DEFAULT_SETTINGS,
  effectiveCount,
  runPlan,
  useSimulationSettings,
  type AlgorithmValues,
  type RunPlan,
  type SimulationSettings,
} from '@/state/simulation-settings';

export { ENV_LABEL };
export type { Bounds };

const button =
  'inline-flex h-9 items-center rounded-md border border-border bg-background px-3.5 text-sm font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60';
/**
 * Start the run: round, on the bottom border of the summary. Opaque in every state, so the border never shows through;
 * the button and its icon fill on hover and on keyboard focus.
 */
const startButton =
  'absolute bottom-0 left-1/2 inline-flex size-12 -translate-x-1/2 items-center justify-center rounded-full border border-foreground bg-card text-foreground shadow-sm enabled:hover:bg-primary enabled:hover:text-primary-foreground enabled:hover:[&_path]:fill-current enabled:focus-visible:bg-primary enabled:focus-visible:text-primary-foreground enabled:focus-visible:[&_path]:fill-current disabled:cursor-not-allowed disabled:border-input disabled:text-muted-foreground';
const primary =
  'inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60';
/** The API client of the signed-in user. */
export function useApi(): Api {
  const { token } = useAuth();
  return useMemo(() => makeApi(token), [token]);
}

/** Message of a failed API call: the problem detail when the server sent one. */
export const apiMessage = (e: unknown): string =>
  e instanceof ApiError ? e.message : e instanceof Error ? e.message : String(e);

// ---------------------------------------------------------------------------------------------------------------
// W-11 — run form

/** The instance settings of the form; the number of simulations comes from Settings (ADR 0034). */
const INSTANCE_FIELDS = [
  'min_items',
  'max_items',
  'max_coefficient',
  'capacity_ratio',
] as const satisfies readonly (keyof RequestInstances)[];
type InstanceField = (typeof INSTANCE_FIELDS)[number];

/** Selected algorithms, and every editable setting as typed (numbers as text). */
export interface AlgorithmChoice {
  algorithms: string[];
  config: Record<string, Record<string, string | boolean>>;
}

export interface RunForm extends AlgorithmChoice {
  /** ADR 0026: null = Custom (no use case, nothing sent). */
  useCase: UseCaseId | null;
  instances: Record<InstanceField, string>;
  /** `instances.correlation`, ratios as typed. */
  correlation: { families: string[]; weak_noise_ratio: string; strong_offset_ratio: string };
  /** The algorithms were changed for this run; until then they follow Settings. */
  ownAlgorithms: boolean;
  /** The values typed for the other use cases, given back on return; never sent. */
  kept?: Partial<Record<UseCaseId | 'custom', Pick<RunForm, 'instances' | 'correlation'>>>;
}

export interface FormError {
  /** `instances.min_items`, `algorithm_config.qubo.repeats`, … */
  path: string;
  key: Key;
  params?: Record<string, string | number>;
}

/** Every algorithm of the catalog once (first environment wins), reference first, then by id. */
export function catalogAlgorithms(catalog: AlgorithmCatalog): AlgorithmEntry[] {
  const byId = new Map<string, AlgorithmEntry>();
  for (const env of ENVIRONMENTS)
    for (const a of catalog[env]?.algorithms ?? []) if (!byId.has(a.id)) byId.set(a.id, a);
  return [...byId.values()].sort(
    (a, b) => Number(b.reference) - Number(a.reference) || a.id.localeCompare(b.id),
  );
}

const configSchema = (catalog: AlgorithmCatalog, id: string): JsonSchema | undefined =>
  ENVIRONMENTS.map((env) => catalog[env]?.algorithm_schemas[id]?.config).find(Boolean);

/** The editable settings of an algorithm: its top-level numbers and booleans (nested groups keep their defaults). */
export const editableConfig = (entry: AlgorithmEntry): [string, number | boolean][] =>
  Object.entries(entry.config).filter(
    (e): e is [string, number | boolean] => typeof e[1] === 'number' || typeof e[1] === 'boolean',
  );

const asTyped = (value: number | boolean): string | boolean =>
  typeof value === 'boolean' ? value : String(value);

/** The algorithms a new run starts with: the user's choices in Settings where the catalog still allows them. */
export function algorithmDefaults(catalog: AlgorithmCatalog, settings: SimulationSettings): AlgorithmChoice {
  const algos = catalogAlgorithms(catalog);
  const saved = (a: AlgorithmEntry, k: string, def: number | boolean) => {
    const v = settings.config[a.id]?.[k];
    if (v === undefined || typeof v !== typeof def) return def;
    if (typeof v === 'boolean' || typeof def === 'boolean') return v;
    const bounds = settingBounds(k, def, configSchema(catalog, a.id)?.properties?.[k] ?? {});
    return readNumber(String(v), '', [], bounds) ?? def;
  };
  return {
    algorithms: algos.filter((a) => a.reference || !settings.off.includes(a.id)).map((a) => a.id),
    config: Object.fromEntries(
      algos.map((a) => [
        a.id,
        Object.fromEntries(editableConfig(a).map(([k, def]) => [k, asTyped(saved(a, k, def))])),
      ]),
    ),
  };
}

export function initialForm(
  catalog: AlgorithmCatalog,
  settings: SimulationSettings = DEFAULT_SETTINGS,
): RunForm {
  return {
    useCase: null,
    instances: Object.fromEntries(
      INSTANCE_FIELDS.map((k) => [k, String(DEFAULT_INSTANCE_CONFIG[k])]),
    ) as RunForm['instances'],
    correlation: {
      families: [...DEFAULT_CORRELATION.families],
      weak_noise_ratio: String(DEFAULT_CORRELATION.weak_noise_ratio),
      strong_offset_ratio: String(DEFAULT_CORRELATION.strong_offset_ratio),
    },
    ...algorithmDefaults(catalog, settings),
    ownAlgorithms: false,
  };
}

/**
 * Picking a use case fills in its preset (ADR 0026, D4), and the values typed for each one come back on return
 * (ADR 0040). A preset without a capacity ratio (a ship in items) leaves the typed one. The number of simulations is
 * not the form's (ADR 0034).
 */
export function applyUseCase(form: RunForm, id: UseCaseId | null): RunForm {
  const { instances, correlation } = form;
  const kept = { ...form.kept, [form.useCase ?? 'custom']: { instances, correlation } };
  const back = kept[id ?? 'custom'];
  if (back) return { ...form, ...back, kept, useCase: id };
  const p = id ? USE_CASES[id].preset : { ...DEFAULT_INSTANCE_CONFIG, correlation: DEFAULT_CORRELATION };
  return {
    ...form,
    kept,
    useCase: id,
    instances: Object.fromEntries(
      INSTANCE_FIELDS.map((k) => [k, String(p[k] ?? instances[k])]),
    ) as RunForm['instances'],
    correlation: {
      families: [...p.correlation.families],
      weak_noise_ratio: String(p.correlation.weak_noise_ratio),
      strong_offset_ratio: String(p.correlation.strong_offset_ratio),
    },
  };
}

/** An error under a field of the instance settings panel. */
export const hasInstanceError = (errors: FormError[]) =>
  errors.some((e) => e.path.startsWith('instances.') && e.path !== 'instances.count');

/** One typed instance value. */
export const setInstance = (form: RunForm, key: InstanceField, value: string): RunForm => ({
  ...form,
  instances: { ...form.instances, [key]: value },
});

/** The use-case rule a request path follows (the server checks the same, contracts `useCaseIssues`). */
const USE_CASE_PATHS: [string, UseCaseRuleKey][] = [
  ['instances.count', 'count'],
  ['instances.min_items', 'items'],
  ['instances.max_items', 'items'],
  ['instances.max_coefficient', 'max_coefficient'],
  ['instances.capacity_ratio', 'capacity_ratio'],
  ['instances.correlation.weak_noise_ratio', 'weak_noise_ratio'],
  ['instances.correlation.strong_offset_ratio', 'strong_offset_ratio'],
];

/** The message that names the bounds that exist, each as inclusive or exclusive. */
function boundKey({ min, max, exclusiveMin, exclusiveMax }: Bounds): Key {
  if (max === Infinity) return exclusiveMin ? 'w11.err.gt' : 'w11.err.ge';
  if (min === -Infinity) return exclusiveMax ? 'w11.err.lt' : 'w11.err.le';
  if (exclusiveMin && exclusiveMax) return 'w11.err.between';
  return exclusiveMin ? 'w11.err.gtLe' : exclusiveMax ? 'w11.err.geLt' : 'w11.err.range';
}

/** A number typed in a field, checked against its bounds; null = valid input missing. */
function readNumber(text: string, path: string, errors: FormError[], bounds: Bounds): number | null {
  const { min, max, integer, exclusiveMin, exclusiveMax } = bounds;
  const v = text.trim() === '' ? NaN : Number(text);
  if (!Number.isFinite(v) || (integer && !Number.isInteger(v))) {
    errors.push({ path, key: integer ? 'w11.err.integer' : 'w11.err.number' });
    return null;
  }
  if ((exclusiveMin ? v <= min : v < min) || (exclusiveMax ? v >= max : v > max)) {
    errors.push({ path, key: boundKey(bounds), params: { min, max } });
    return null;
  }
  return v;
}

/** Bounds of one algorithm setting: `repeats` by the run limit, the rest by its config schema. */
export function settingBounds(k: string, def: number, p: JsonSchema): Bounds {
  const integer = k === 'repeats' || p.type === 'integer' || (p.type === undefined && Number.isInteger(def));
  return {
    min: k === 'repeats' ? 1 : (p.minimum ?? p.exclusiveMinimum ?? -Infinity),
    max: k === 'repeats' ? LIMITS.maxRepeats : (p.maximum ?? p.exclusiveMaximum ?? Infinity),
    integer,
    exclusiveMin: k !== 'repeats' && p.minimum === undefined && p.exclusiveMinimum !== undefined,
    exclusiveMax: k !== 'repeats' && p.maximum === undefined && p.exclusiveMaximum !== undefined,
  };
}

/** The instance bounds of an account (ADR 0028): its caps inside the server's limits; none = the limits. */
export function accountBounds(
  rules: AccountRules | null | undefined,
): Record<keyof RequestInstances, Bounds> {
  if (!rules) return INSTANCE_BOUNDS;
  const cap = (b: Bounds, max: number): Bounds => ({ ...b, max: Math.min(b.max, max) });
  return {
    ...INSTANCE_BOUNDS,
    count: cap(INSTANCE_BOUNDS.count, rules.maxInstances),
    min_items: cap(INSTANCE_BOUNDS.min_items, rules.maxItems),
    max_items: cap(INSTANCE_BOUNDS.max_items, rules.maxItems),
    max_coefficient: cap(INSTANCE_BOUNDS.max_coefficient, rules.maxCoefficient),
  };
}

/** The algorithms a use case offers (ADR 0032: cargo loading runs only those fast enough at its size); all without a list. */
export function offeredAlgorithms(algos: AlgorithmEntry[], useCase: UseCaseId | null): AlgorithmEntry[] {
  const allowed = useCase ? USE_CASES[useCase].algorithms : undefined;
  return allowed ? algos.filter((a) => allowed.includes(a.id)) : algos;
}

/** The catalog an account may run (ADR 0028): its environments only, without its blocked algorithms. */
export function accountCatalog(
  catalog: AlgorithmCatalog,
  rules: AccountRules | null | undefined,
): AlgorithmCatalog {
  if (!rules) return catalog;
  return Object.fromEntries(
    ENVIRONMENTS.filter((env) => catalog[env] && rules.environments.includes(env)).map((env) => [
      env,
      {
        ...catalog[env]!,
        algorithms: catalog[env]!.algorithms.filter((a) => !rules.blockedAlgorithms.includes(a.id)),
      },
    ]),
  );
}

/** The algorithms the account may not use, said once (ADR 0028); null when there are none. */
export function useBlockedAlgorithms(account: MeResponse | null | undefined): string | null {
  const { t } = useT();
  const ids = account?.rules?.blockedAlgorithms ?? [];
  return account && ids.length > 0
    ? t('w11.account.blocked', {
        type: t(`account.type.${account.type}` as Key),
        blocked: ids.join(', '),
      })
    : null;
}

/** Instance values above the account's caps come down to them (the defaults and some use-case presets are higher). */
function capInstances(form: RunForm, bounds: Record<keyof RequestInstances, Bounds>): RunForm {
  const instances = { ...form.instances };
  for (const k of INSTANCE_FIELDS) {
    const n = Number(instances[k]);
    if (Number.isFinite(n) && n > bounds[k].max && !bounds[k].exclusiveMax)
      instances[k] = String(bounds[k].max);
  }
  return { ...form, instances };
}

/** The valid settings that differ from their defaults; the invalid ones go to `errors`. */
export function changedSettings(
  algos: AlgorithmEntry[],
  config: AlgorithmChoice['config'],
  catalog: AlgorithmCatalog,
  errors: FormError[],
): AlgorithmValues {
  const changed: AlgorithmValues = {};
  for (const a of algos) {
    const props = configSchema(catalog, a.id)?.properties ?? {};
    for (const [k, def] of editableConfig(a)) {
      const typed = config[a.id]?.[k];
      // A default is never sent, so the benchmark's own value stands (greedy repeats 20 > LIMITS.maxRepeats).
      if (typed === undefined || typed === asTyped(def)) continue;
      const path = `algorithm_config.${a.id}.${k}`;
      let v: number | boolean | null;
      if (typeof def === 'boolean') v = typed === true;
      else v = readNumber(String(typed), path, errors, settingBounds(k, def, props[k] ?? {}));
      if (v !== null && v !== def) (changed[a.id] ??= {})[k] = v;
    }
  }
  return changed;
}

/** Validate the form (the API checks again) and build the request; only edited algorithm settings are sent. */
export function buildRequest(
  form: RunForm,
  catalog: AlgorithmCatalog,
  plan: RunPlan,
  bounds: Record<keyof RequestInstances, Bounds> = INSTANCE_BOUNDS,
): { request: RunRequestInput | null; errors: FormError[] } {
  const errors: FormError[] = [];
  if (plan.environments.length === 0) errors.push({ path: 'environments', key: 'w11.err.environments' });
  if (plan.count === null) errors.push({ path: 'instances.count', key: 'w11.err.noCount' });
  bounds = withUseCaseItems(form.useCase, bounds);
  // ADR 0032: a ship fixed in items replaces the capacity ratio, which is then neither checked nor sent.
  const ship = ruleOf(form.useCase, 'capacity_items');
  const fields = isFixed(ship) ? INSTANCE_FIELDS.filter((k) => k !== 'capacity_ratio') : INSTANCE_FIELDS;
  const instances: Partial<RequestInstances> = { count: plan.count ?? undefined };
  for (const k of fields) {
    const v = readNumber(form.instances[k], `instances.${k}`, errors, bounds[k]);
    if (v !== null) instances[k] = v;
  }
  if (
    instances.min_items !== undefined &&
    instances.max_items !== undefined &&
    instances.min_items >= instances.max_items
  )
    errors.push({ path: 'instances.min_items', key: 'w11.err.minMax' });
  const families = FAMILIES.filter((id) => form.correlation.families.includes(id));
  if (families.length === 0) errors.push({ path: 'instances.correlation.families', key: 'w11.err.families' });
  // A ratio counts only while its family is on: off, its field is disabled, and the server fills in the default.
  const ratio = (family: Family, key: 'weak_noise_ratio' | 'strong_offset_ratio') =>
    families.includes(family)
      ? readNumber(form.correlation[key], `instances.correlation.${key}`, errors, CORRELATION_RATIO)
      : null;
  const weak = ratio('weakly_correlated', 'weak_noise_ratio');
  const strong = ratio('strongly_correlated', 'strong_offset_ratio');

  const typed: Record<string, number | null | undefined> = {
    'instances.count': plan.count,
    ...Object.fromEntries(fields.map((k) => [`instances.${k}`, instances[k]])),
    'instances.correlation.weak_noise_ratio': weak,
    'instances.correlation.strong_offset_ratio': strong,
  };
  for (const [path, key] of USE_CASE_PATHS) {
    const rule = ruleOf(form.useCase, key);
    const v = typed[path];
    if (!rule || v === null || v === undefined || errors.some((e) => e.path === path)) continue;
    if ('value' in rule ? v !== rule.value : v < rule.min || v > rule.max)
      errors.push(
        'value' in rule
          ? { path, key: 'w11.err.fixed', params: { value: rule.value } }
          : { path, key: 'w11.err.range', params: { min: rule.min, max: rule.max } },
      );
  }

  const algos = offeredAlgorithms(catalogAlgorithms(catalog), form.useCase);
  const selected = algos.filter((a) => a.reference || form.algorithms.includes(a.id));
  if (!selected.some((a) => !a.reference)) errors.push({ path: 'algorithms', key: 'w11.err.algorithms' });
  const algorithm_config = changedSettings(selected, form.config, catalog, errors);
  if (errors.length > 0) return { request: null, errors };
  // Only a chosen environment's non-default computer is sent.
  const computers = Object.fromEntries(
    plan.environments.flatMap((env) => {
      const id = plan.computers[env];
      return id && id !== DEFAULT_COMPUTER ? [[env, id]] : [];
    }),
  );
  return {
    request: {
      ...(form.useCase ? { use_case: form.useCase } : {}),
      environments: plan.environments,
      ...(Object.keys(computers).length > 0 ? { computers } : {}),
      instances: {
        ...instances,
        ...(isFixed(ship) ? { capacity_items: ship.value } : {}),
        correlation: {
          families,
          weak_noise_ratio: weak ?? undefined,
          strong_offset_ratio: strong ?? undefined,
        },
      },
      algorithms: selected.map((a) => a.id),
      algorithm_config,
    },
    errors,
  };
}

/**
 * The algorithms of a run and their settings (the run page and Settings › Simulation, ADR 0034). `values` are as typed;
 * `errors` come from `changedSettings` or `buildRequest`.
 */
export function AlgorithmsForm({
  catalog,
  algos,
  values,
  onSelected,
  onConfig,
  errors,
  hint,
}: {
  catalog: AlgorithmCatalog;
  /** The algorithms on offer. */
  algos: AlgorithmEntry[];
  values: AlgorithmChoice;
  onSelected: (ids: string[]) => void;
  onConfig: (id: string, key: string, value: string | boolean) => void;
  errors: FormError[];
  hint: string;
}) {
  const { t } = useT();
  const errorAt = (path: string) => {
    const e = errors.find((x) => x.path === path);
    return e ? t(e.key, e.params) : undefined;
  };
  const byId = (id: string) => algos.find((a) => a.id === id)!;
  const valueOf = (a: AlgorithmEntry, k: string, def: number | boolean) =>
    values.config[a.id]?.[k] ?? asTyped(def);
  const editor = (id: string) => {
    const a = byId(id);
    const props = configSchema(catalog, id)?.properties ?? {};
    return (
      <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
        {editableConfig(a).map(([k, def]) =>
          typeof def === 'boolean' ? (
            <SettingToggle
              key={k}
              name={k}
              value={valueOf(a, k, def) === true}
              onChange={(v) => onConfig(id, k, v)}
            />
          ) : (
            <SettingRow
              key={k}
              name={k}
              value={String(valueOf(a, k, def))}
              defaultValue={String(def)}
              bounds={settingBounds(k, def, props[k] ?? {})}
              error={errorAt(`algorithm_config.${id}.${k}`)}
              onChange={(v) => onConfig(id, k, v)}
              onReset={() => onConfig(id, k, String(def))}
            />
          ),
        )}
      </div>
    );
  };
  const others = values.algorithms.filter((id) => !algos.some((a) => a.id === id));
  return (
    <AlgorithmsConfig
      mode="select"
      items={algos.map((a) => ({
        id: a.id,
        label: a.label,
        reference: a.reference,
        settings: editableConfig(a).map(([k, def]) => [k, valueOf(a, k, def)] as [string, unknown]),
      }))}
      selected={values.algorithms}
      onToggle={(id, on) =>
        onSelected(on ? [...values.algorithms, id] : values.algorithms.filter((x) => x !== id))
      }
      // Those not on offer (a use case's list) keep their choice.
      onSelectAll={() => onSelected([...others, ...algos.map((a) => a.id)])}
      onClear={() => onSelected(others)}
      editor={editor}
      changed={(id) =>
        editableConfig(byId(id)).filter(([k, def]) => valueOf(byId(id), k, def) !== asTyped(def)).length
      }
      errors={(id) => errors.filter((e) => e.path.startsWith(`algorithm_config.${id}.`)).length}
      hint={hint}
      error={errorAt('algorithms')}
    />
  );
}

/** Why the run uses another number of simulations than the saved one; null when it uses that one. */
function useCountNote(saved: number, plan: RunPlan, accountMax: number, useCase: UseCaseId | null) {
  const { t, f } = useT();
  if (plan.count === null || plan.count === saved) return null;
  const numbers = { count: f.int(plan.count), saved: f.int(saved) };
  const rule = useCase ? ruleOf(useCase, 'count') : null;
  if (!rule || plan.count === effectiveCount(saved, accountMax, null))
    return t('w11.plan.account', { ...numbers, max: f.int(accountMax) });
  const [min, max] = 'value' in rule ? [rule.value, rule.value] : [rule.min, rule.max];
  return t('w11.plan.useCase', {
    ...numbers,
    name: t(`uc.${useCase!}.label` as Key),
    min: f.int(min),
    max: f.int(max),
  });
}

export function W80Form({
  catalog,
  onSubmit,
  busy,
  submitError,
  locked = false,
  account,
}: {
  /** Already narrowed to what the account may run (`accountCatalog`). */
  catalog: AlgorithmCatalog;
  onSubmit: (r: RunRequestInput) => void;
  busy: boolean;
  submitError: string | null;
  /** disable-edit: the user has a simulation queued or running (one at a time). */
  locked?: boolean;
  /** ADR 0028: caps the sliders and shows the credit line; null/undefined = no account information (no caps here). */
  account?: MeResponse | null;
}) {
  const { t, f, locale } = useT();
  const userId = useAuth().user?.profile.sub ?? null;
  const [settings] = useSimulationSettings();
  const rules = account?.rules;
  const bounds = accountBounds(rules);
  const [form, setForm] = useState(() => {
    // Back from another page: the draft, with the algorithms of Settings unless they were changed for this run.
    const draft = runDraft(userId);
    const start = draft
      ? draft.ownAlgorithms
        ? draft
        : { ...draft, ...algorithmDefaults(catalog, settings) }
      : initialForm(catalog, settings);
    return capInstances(start, withUseCaseItems(start.useCase, bounds));
  });
  useEffect(() => saveRunDraft(userId, form), [userId, form]);
  const [errors, setErrors] = useState<FormError[]>([]);
  const [panelOpen, setPanelOpen] = useState(true);
  const algos = catalogAlgorithms(catalog);
  const offered = offeredAlgorithms(algos, form.useCase);
  const errorAt = (path: string) => {
    const e = errors.find((x) => x.path === path);
    return e ? t(e.key, e.params) : undefined;
  };
  // ADR 0034: the number of simulations, the environments and the computers come from Settings.
  const plan = runPlan(
    settings,
    ENVIRONMENTS.filter((env) => catalog[env]),
    rules,
    form.useCase,
  );
  const countNote = useCountNote(settings.count, plan, accountMaxCount(rules), form.useCase);
  const submit = () => {
    const { request, errors: found } = buildRequest(form, catalog, plan, bounds);
    setErrors(found);
    if (hasInstanceError(found)) setPanelOpen(true); // an error in a closed panel would be hidden
    if (request) onSubmit(request);
  };
  // ADR 0028: what this run costs of the week's credits.
  const cost = plan.count === null ? null : runCost(plan.count, plan.environments.length);
  const left = account?.credits?.remaining;
  const overBudget = cost !== null && left !== undefined && cost > left;
  const credits = !account?.rules
    ? null
    : account.credits === null
      ? t('w11.credits.unlimited')
      : t('w11.credits.line', {
          cost: cost === null ? '–' : f.int(cost),
          left: f.int(account.credits.remaining),
          weekly: f.int(account.credits.weekly),
          reset: new Date(account.credits.resetsAt).toLocaleDateString(locale, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          }),
        });
  const blocked = useBlockedAlgorithms(account);
  const computer = (env: Environment) => COMPUTERS.find((c) => c.id === plan.computers[env])?.label;

  return (
    <WidgetCard id="W-11" kind="plain" title={t('w11.title')} subtitle={t('w11.subtitle')}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!locked) submit();
        }}
      >
        {locked && <Notice tone="info">{t('w11.locked')}</Notice>}
        {blocked && <Notice tone="info">{blocked}</Notice>}
        {/* A disabled fieldset disables every control inside it and keeps the values visible. */}
        <fieldset disabled={locked} className="min-w-0 space-y-8">
          <InstanceConfig
            values={form.instances}
            useCase={form.useCase}
            onUseCase={(id) =>
              setForm((f) => capInstances(applyUseCase(f, id), withUseCaseItems(id, bounds)))
            }
            open={panelOpen}
            onOpen={setPanelOpen}
            bounds={bounds}
            correlation={form.correlation}
            onCorrelation={(c) =>
              setForm((f) => ({
                ...f,
                correlation: {
                  families: c.families,
                  weak_noise_ratio: String(c.weak_noise_ratio),
                  strong_offset_ratio: String(c.strong_offset_ratio),
                },
              }))
            }
            errors={{
              min_items: errorAt('instances.min_items'),
              max_items: errorAt('instances.max_items'),
              max_coefficient: errorAt('instances.max_coefficient'),
              capacity_ratio: errorAt('instances.capacity_ratio'),
              weak_noise_ratio: errorAt('instances.correlation.weak_noise_ratio'),
              strong_offset_ratio: errorAt('instances.correlation.strong_offset_ratio'),
            }}
            onChange={(k, v) => setForm((f) => setInstance(f, k, v))}
          />

          <fieldset className="min-w-0 space-y-3">
            <legend className="text-foreground mb-3 text-sm font-semibold">{t('w11.algorithms')}</legend>
            {form.ownAlgorithms && (
              <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                {t('w11.ownAlgorithms')}
                <button
                  type="button"
                  className="text-highlight underline underline-offset-2"
                  onClick={() => {
                    setForm((f) => ({
                      ...f,
                      ...algorithmDefaults(catalog, settings),
                      ownAlgorithms: false,
                    }));
                    setErrors((list) => list.filter((e) => !e.path.startsWith('algorithm')));
                  }}
                >
                  {t('w11.useDefaults')}
                </button>
              </p>
            )}
            <AlgorithmsForm
              catalog={catalog}
              algos={offered}
              values={form}
              onSelected={(algorithms) => setForm((f) => ({ ...f, algorithms, ownAlgorithms: true }))}
              onConfig={(id, k, v) =>
                setForm((f) => ({
                  ...f,
                  ownAlgorithms: true,
                  config: { ...f.config, [id]: { ...f.config[id], [k]: v } },
                }))
              }
              errors={errors}
              hint={
                offered.length < algos.length && form.useCase
                  ? `${t('w11.algorithmsHint')} ${t('w11.algorithms.useCase', {
                      name: t(`uc.${form.useCase}.label` as Key),
                      list: offered.map((a) => a.label).join(', '),
                    })}`
                  : t('w11.algorithmsHint')
              }
            />
          </fieldset>

          {errors.length > 0 && <Notice tone="critical">{t('w11.err.summary', { n: errors.length })}</Notice>}
          {submitError && <Notice tone="critical">{submitError}</Notice>}
          <div className="space-y-2">
            {/* Read only here: chosen in Settings (ADR 0034). */}
            <section
              aria-label={t('w11.plan')}
              className="border-border text-muted-foreground space-y-1 rounded-xl border px-4 py-2.5 text-sm"
            >
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                <span>
                  {t('cfg.inst.count')}{' '}
                  <strong className="text-foreground font-semibold tabular-nums">
                    {plan.count === null ? '–' : f.int(plan.count)}
                  </strong>
                </span>
                <span>
                  {t('w11.environments')}{' '}
                  <strong className="text-foreground font-semibold">
                    {plan.environments
                      .map((env) =>
                        // shortcut: local launchers ignore the computer, so only the production build names it.
                        import.meta.env.PROD ? `${ENV_LABEL[env]} (${computer(env)})` : ENV_LABEL[env],
                      )
                      .join(', ') || '–'}
                  </strong>
                </span>
                <Link
                  href={`${ROUTES.settings}?tab=simulation`}
                  className="text-highlight ml-auto underline underline-offset-2"
                >
                  {t('w11.plan.change')}
                </Link>
              </div>
              <p role="status" className="text-info empty:hidden">
                {countNote}
              </p>
              {plan.count === null && <p className="text-destructive">{t('w11.err.noCount')}</p>}
              {errorAt('environments') && <p className="text-destructive">{errorAt('environments')}</p>}
            </section>
            {/* The instances as they will run, read once more before the run starts (ADR 0026). */}
            {/* The button is outside the summary, which would clip it; half of it (pb-6) hangs below the border. */}
            <div className="relative pb-6">
              <InstanceSummary
                floor
                useCase={form.useCase}
                values={{ ...form.instances, count: plan.count ?? '' }}
                correlation={form.correlation}
                algorithms={offered
                  .filter((a) => a.reference || form.algorithms.includes(a.id))
                  .map((a) => a.id)}
                environments={plan.environments.map((env) => ({
                  env,
                  machine: import.meta.env.PROD ? computer(env) : undefined,
                }))}
              />
              <button
                type="submit"
                className={startButton}
                aria-label={t('w11.submit')}
                title={t('w11.submit')}
                aria-busy={busy}
                aria-describedby={credits ? 'w11-credits' : undefined}
                disabled={busy || overBudget}
              >
                {busy ? (
                  <span className="motion-safe:animate-spin">
                    <Icon name="pending" size={20} />
                  </span>
                ) : (
                  <Icon name="run" size={20} />
                )}
              </button>
            </div>
            {credits && (
              <p
                id="w11-credits"
                className={`text-center text-sm ${overBudget ? 'text-destructive font-medium' : 'text-muted-foreground'}`}
                aria-live="polite"
              >
                {overBudget && `${t('w11.credits.over')} `}
                {credits}
              </p>
            )}
          </div>
        </fieldset>
      </form>
    </WidgetCard>
  );
}

/** W-11 while the catalog or the account loads: the use cases, the settings, the algorithms, the summary. */
function FormSkeleton() {
  const { t } = useT();
  return (
    <WidgetCard id="W-11" kind="plain" title={t('w11.title')} subtitle={t('w11.subtitle')}>
      <Loading className="space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-12 w-72 max-w-full rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </Loading>
    </WidgetCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// W-12 — live progress

/** Duration of an ended phase; a running phase shows none (pure render: no clock). */
const seconds = (span: { start: string; end: string | null }): number =>
  (Date.parse(span.end ?? span.start) - Date.parse(span.start)) / 1000;

export const statusKey = (s: RunStatus) => `status.${s}` as Key;

function PhaseTimeline({ run, t, dur }: { run: PublicRun; t: Translate; dur: (s: number | null) => string }) {
  return (
    <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-2">
      {PHASES.map((p) => {
        const span = run.phases[p];
        const state = !span
          ? 'pending'
          : span.end
            ? 'done'
            : isTerminalStatus(run.status)
              ? 'stopped'
              : 'active';
        return (
          <li
            key={p}
            data-phase-state={state}
            aria-current={state === 'active' ? 'step' : undefined}
            className={`rounded-md border px-3 py-2 text-sm ${state === 'active' ? 'border-primary' : 'border-border'} ${state === 'pending' ? 'text-muted-foreground' : 'text-foreground'}`}
          >
            <span className="block font-medium">
              {state === 'done' ? '✓ ' : state === 'active' ? '● ' : ''}
              {t(`phase.${p}` as Key)}
            </span>
            <span className="text-muted-foreground block tabular-nums">
              {span?.end ? dur(seconds(span)) : '–'}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function W81Progress({
  run,
  onCancel,
  cancelling,
  cancelError = null,
}: {
  run: PublicRun;
  onCancel: () => void;
  cancelling: boolean;
  cancelError?: string | null;
}) {
  const { t, f } = useT();
  const terminal = isTerminalStatus(run.status);
  const tone =
    run.status === 'succeeded'
      ? 'good'
      : run.status === 'failed'
        ? 'critical'
        : run.status === 'cancelled'
          ? 'warning'
          : 'info';
  return (
    <WidgetCard id="W-12" kind="plain" title={t('w12.title')} subtitle={t('w12.subtitle', { id: run.runId })}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Notice tone={tone}>
            <span data-status={run.status}>{t(statusKey(run.status))}</span>
            {run.error && ` — ${run.error.message} (${run.error.code})`}
          </Notice>
          {!terminal && (
            <button type="button" className={button} onClick={onCancel} disabled={cancelling}>
              {cancelling ? t('common.loading') : t('w12.cancel')}
            </button>
          )}
        </div>
        {cancelError && <Notice tone="critical">{cancelError}</Notice>}
        <PhaseTimeline run={run} t={t} dur={f.dur} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {run.request.environments.map((env) => {
            const p = run.envs[env];
            const share = p && p.instancesTotal > 0 ? p.instancesDone / p.instancesTotal : 0;
            return (
              <section
                key={env}
                aria-label={ENV_LABEL[env]}
                className="border-border space-y-2 rounded-lg border p-4"
              >
                <h3 className="text-foreground flex items-center justify-between gap-2 text-sm font-semibold">
                  {ENV_LABEL[env]}
                  <span className="text-muted-foreground font-normal">
                    {/* a cancelled run's workers are killed before they report: show the run status */}
                    {terminal && p?.state !== 'done' && p?.state !== 'failed'
                      ? t(statusKey(run.status))
                      : t(`envState.${p?.state ?? 'pending'}` as Key)}
                  </span>
                </h3>
                <Bar value={share} />
                <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">{t('w12.instances')}</dt>
                  <dd className="text-foreground tabular-nums">
                    {f.int(p?.instancesDone ?? 0)} / {f.int(p?.instancesTotal ?? run.request.instances.count)}
                  </dd>
                  <dt className="text-muted-foreground">{t('w12.current')}</dt>
                  <dd className="text-foreground">
                    {p?.currentAlgorithm ? <AlgoChip id={p.currentAlgorithm} /> : '–'}
                  </dd>
                  <dt className="text-muted-foreground">{t('w12.eta')}</dt>
                  <dd className="text-foreground tabular-nums">
                    {p?.etaSeconds !== null && p?.etaSeconds !== undefined && !terminal
                      ? f.dur(p.etaSeconds)
                      : '–'}
                  </dd>
                  <dt className="text-muted-foreground">{t('w12.vm')}</dt>
                  <dd className="text-foreground">
                    {p?.vm
                      ? `${p.vm.type} · ${p.vm.market}`
                      : p && ['running', 'uploading', 'done'].includes(p.state)
                        ? t('w12.noVm')
                        : '–'}
                  </dd>
                  <dt className="text-muted-foreground">{t('w12.processes')}</dt>
                  <dd className="text-foreground tabular-nums">{p?.processes ?? '–'}</dd>
                </dl>
              </section>
            );
          })}
        </div>
      </div>
    </WidgetCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// W-13 — result

/**
 * Open (load into the slots, make the run the active dataset, go to Active) or download the result files of a
 * succeeded run; shared with W-10. `stay`: open without leaving the page (W-13 Make active).
 */
export function useRunResult({ stay = false }: { stay?: boolean } = {}) {
  const api = useApi();
  const { loadText, activeSlot, setActive } = useRuns();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const act = async (runId: string, envs: Environment[], mode: 'open' | 'download') => {
    setBusy(true);
    setError(null);
    try {
      const files = await fetchRunFiles(api, runId, envs);
      if (mode === 'download') {
        for (const file of files)
          download(new Blob([file.text], { type: 'application/json' }), file.fileName);
      } else {
        const results = files.map((file) => loadText(file.text, file.fileName));
        const failed = results.find((r) => !r.ok);
        if (failed && !failed.ok)
          throw new Error(
            `${failed.fileName}: ${failed.issues.map((i) => `${i.path} ${i.detail}`).join('; ')}`,
          );
        // The opened run becomes the active dataset, even when another environment was active.
        const slot = slotAfterOpen(
          activeSlot,
          results.flatMap((r) => (r.ok ? [r.loaded.slot] : [])),
        );
        if (slot) setActive(slot);
        if (!stay) navigate(`${ROUTES.active}/`);
      }
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return {
    busy,
    error,
    open: (id: string, envs: Environment[]) => act(id, envs, 'open'),
    download: (id: string, envs: Environment[]) => act(id, envs, 'download'),
  };
}

export function W82Result({ run }: { run: PublicRun }) {
  const { t } = useT();
  const result = useRunResult({ stay: true });
  const { active } = useRuns();
  // Read from the active dataset, so the button comes back when another dataset is made active elsewhere.
  const isActive = datasetOf(active) === run.runId;
  const envs = run.request.environments.filter((env) => run.outputs?.files[env]);
  return (
    <WidgetCard id="W-13" kind="plain" title={t('w13.title')} subtitle={t('w13.subtitle')}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={primary}
            disabled={result.busy || isActive}
            onClick={() => void result.open(run.runId, envs)}
          >
            {isActive ? t('w13.isActive') : t('w13.open')}
          </button>
          <button
            type="button"
            className={button}
            disabled={result.busy}
            onClick={() => void result.download(run.runId, envs)}
          >
            {t('w13.download')}
          </button>
        </div>
        {result.error && <Notice tone="critical">{result.error}</Notice>}
      </div>
    </WidgetCard>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Page

/** A watched run: first GET, then the SSE stream until a terminal status. */
function useLiveRun(runId: string | null) {
  const api = useApi();
  const [run, setRun] = useState<PublicRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!runId) return;
    const stop = new AbortController();
    const update = (r: PublicRun) =>
      setRun((current) =>
        current && current.runId === r.runId && current.version > r.version ? current : r,
      );
    api
      .getRun(runId)
      .then((r) => {
        update(r);
        if (!isTerminalStatus(r.status)) return api.watch(runId, update, stop.signal);
      })
      .catch((e: unknown) => !stop.signal.aborted && setError(apiMessage(e)));
    return () => stop.abort();
  }, [api, runId]);
  return { run: run?.runId === runId ? run : null, error };
}

/**
 * W-11 disable-edit: while submitting, while the watched run is not read yet or has not ended, and (no run in the
 * URL) until the server said whether the user has one in progress.
 */
export function formLocked({
  busy,
  runId,
  run,
  runError,
  checked,
}: {
  busy: boolean;
  runId: string | null;
  run: PublicRun | null;
  runError: string | null;
  checked: boolean;
}): boolean {
  if (busy) return true;
  if (runId) return run ? !isTerminalStatus(run.status) : runError === null;
  return !checked;
}

/** The 409 of `POST /runs` when the user already has a simulation queued or running (one at a time). */
export const isRunInProgress = (e: unknown): boolean =>
  e instanceof ApiError && e.problem?.type === PROBLEM_TYPES.runInProgress;

/** The server's algorithm catalog, and a retry when it did not load (it needs a signed-in user). */
export function useCatalog() {
  const api = useApi();
  const [catalog, setCatalog] = useState<AlgorithmCatalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(
    () => api.algorithms().then(setCatalog, (e: unknown) => setError(apiMessage(e))),
    [api],
  );
  useEffect(() => {
    void load();
  }, [load]);
  const retry = () => {
    setError(null);
    void load();
  };
  return { catalog, error, retry };
}

/** Why the catalog did not load, and the way out. */
export function CatalogError({ error, retry }: { error: string; retry: () => void }) {
  const { t } = useT();
  return (
    <div className="space-y-2">
      <Notice tone="critical">{error}</Notice>
      <button type="button" className={button} onClick={retry}>
        {t('common.retry')}
      </button>
    </div>
  );
}

export function RunPanels() {
  const api = useApi();
  const { account, reloadAccount, user } = useAuth();
  const navigate = useNavigate();
  const runId = useQueryParam('id');
  const { catalog, error: catalogError, retry } = useCatalog();
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  /** Set by a start from this page: scroll to W-12 once it shows the run. */
  const scrollPending = useRef(false);
  const live = useLiveRun(runId);
  const watch = (id: string, replace = false) =>
    navigate(`${ROUTES.create}?id=${encodeURIComponent(id)}`, replace);

  // A simulation of the user this page does not watch (reload, another tab, coming back later): show it in W-12.
  // shortcut: checked once per page visit; a run started meanwhile in another tab is caught by the 409 on submit.
  useEffect(() => {
    if (runId) return;
    let current = true;
    api
      .activeRun()
      .then((r) => {
        if (current && r.runId) navigate(`${ROUTES.create}?id=${encodeURIComponent(r.runId)}`, true);
      })
      .catch(() => undefined) // an older server has no GET /runs/active: nothing to attach to
      .finally(() => current && setChecked(true));
    return () => {
      current = false;
    };
  }, [api, runId, navigate]);

  useEffect(() => {
    if (!live.run || !scrollPending.current) return;
    scrollPending.current = false;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('W-12-title')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }, [live.run]);

  // A failed run gives its credits back (ADR 0028): read them again once the watched run ends.
  const ended = live.run && isTerminalStatus(live.run.status);
  useEffect(() => {
    if (ended) reloadAccount();
  }, [ended, reloadAccount]);

  const submit = (request: RunRequestInput) => {
    setBusy(true);
    setSubmitError(null);
    api
      .createRun(request)
      .then((created) => {
        scrollPending.current = true;
        reloadAccount(); // the run was charged on the week's credits
        watch(created.runId);
      })
      .catch((e: unknown) => {
        if (!isRunInProgress(e)) return setSubmitError(apiMessage(e));
        // Started elsewhere (another tab): show that run instead of starting a second one.
        return api.activeRun().then(
          (r) => {
            if (!r.runId) return setSubmitError(apiMessage(e));
            scrollPending.current = true;
            watch(r.runId);
          },
          () => setSubmitError(apiMessage(e)),
        );
      })
      .finally(() => setBusy(false));
  };
  const cancel = () => {
    if (!runId) return;
    setCancelling(true);
    setCancelError(null);
    api
      .cancelRun(runId)
      .catch((e: unknown) => setCancelError(apiMessage(e)))
      .finally(() => setCancelling(false));
  };

  return (
    <>
      {catalogError && <CatalogError error={catalogError} retry={retry} />}
      {catalog && account !== undefined ? (
        <W80Form
          key={user?.profile.sub}
          catalog={accountCatalog(catalog, account?.rules)}
          account={account}
          onSubmit={submit}
          busy={busy}
          submitError={submitError}
          locked={formLocked({ busy, runId, run: live.run, runError: live.error, checked })}
        />
      ) : (
        !catalogError && <FormSkeleton />
      )}
      {live.error && <Notice tone="critical">{live.error}</Notice>}
      {live.run && (
        <W81Progress run={live.run} onCancel={cancel} cancelling={cancelling} cancelError={cancelError} />
      )}
      {live.run?.status === 'succeeded' && <W82Result run={live.run} />}
    </>
  );
}
