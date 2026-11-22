'use client';

import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { ApiError, makeApi, type Api } from '@/api/client';
import { fetchRunFiles } from '@/api/results';
import {
  DEFAULT_INSTANCE_CONFIG,
  DEFAULT_SEED,
  ENVIRONMENTS,
  LIMITS,
  PHASES,
  isTerminalStatus,
  type AlgorithmCatalog,
  type AlgorithmEntry,
  type Environment,
  type JsonSchema,
  type PublicRun,
  type RequestInstances,
  type RunRequestInput,
  type RunStatus,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { AlgoChip, Bar, Notice } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { WidgetCard } from '@/components/WidgetCard';
import { download } from '@/export/csv';
import type { Key } from '@/i18n/en';
import { useT, type Translate } from '@/i18n/useT';
import { ROUTES, useNavigate, useQueryParam } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';

export const ENV_LABEL: Record<Environment, string> = { matlab: 'MATLAB', python: 'Python' };

const button =
  'inline-flex h-9 items-center rounded-md border border-border bg-background px-3.5 text-sm font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60';
const primary =
  'inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60';
const input =
  'h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground aria-[invalid=true]:border-destructive';

/** The number field beside a slider: fixed width, so `w-full` does not squeeze the slider away. */
const numberInput = input.replace('w-full', 'w-20 shrink-0');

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

const INSTANCE_FIELDS = [
  'count',
  'min_items',
  'max_items',
  'max_coefficient',
  'capacity_ratio',
] as const satisfies readonly (keyof RequestInstances)[];

const ITEMS: Bounds = { min: 1, max: LIMITS.maxItems, integer: true };
/** Every instance setting is capped, so each one is a slider. */
const INSTANCE_BOUNDS: Record<keyof RequestInstances, Bounds> = {
  count: { min: 1, max: LIMITS.maxInstances, integer: true },
  min_items: ITEMS,
  max_items: ITEMS,
  max_coefficient: { min: 1, max: LIMITS.maxCoefficient, integer: true },
  capacity_ratio: { min: 0, max: 1, integer: false, exclusiveMin: true, exclusiveMax: true },
};

export interface RunForm {
  environments: Environment[];
  seed: string;
  instances: Record<keyof RequestInstances, string>;
  algorithms: string[];
  /** Edited settings per algorithm, as typed (numbers as text). */
  config: Record<string, Record<string, string | boolean>>;
}

export interface FormError {
  /** `seed`, `instances.count`, `algorithm_config.qubo.repeats`, … */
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

export function initialForm(catalog: AlgorithmCatalog): RunForm {
  const algos = catalogAlgorithms(catalog);
  return {
    environments: ENVIRONMENTS.filter((env) => catalog[env]),
    seed: String(DEFAULT_SEED),
    instances: Object.fromEntries(
      INSTANCE_FIELDS.map((k) => [k, String(DEFAULT_INSTANCE_CONFIG[k])]),
    ) as RunForm['instances'],
    algorithms: algos.map((a) => a.id),
    config: Object.fromEntries(
      algos.map((a) => [
        a.id,
        Object.fromEntries(editableConfig(a).map(([k, v]) => [k, typeof v === 'boolean' ? v : String(v)])),
      ]),
    ),
  };
}

export interface Bounds {
  min: number;
  max: number;
  integer: boolean;
  /** Each bound on its own: `0 < t ≤ 300` excludes the minimum only (JSON Schema exclusiveMinimum + maximum). */
  exclusiveMin?: boolean;
  exclusiveMax?: boolean;
}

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

/** Validate the form (the API checks again) and build the request; only edited algorithm settings are sent. */
export function buildRequest(
  form: RunForm,
  catalog: AlgorithmCatalog,
): { request: RunRequestInput | null; errors: FormError[] } {
  const errors: FormError[] = [];
  if (form.environments.length === 0) errors.push({ path: 'environments', key: 'w11.err.environments' });
  const seed = readNumber(form.seed, 'seed', errors, { min: 0, max: LIMITS.maxSeed, integer: true });
  const instances: Partial<RequestInstances> = {};
  const bounds = INSTANCE_BOUNDS;
  for (const k of INSTANCE_FIELDS) {
    const v = readNumber(form.instances[k], `instances.${k}`, errors, bounds[k]);
    if (v !== null) instances[k] = v;
  }
  if (
    instances.min_items !== undefined &&
    instances.max_items !== undefined &&
    instances.min_items >= instances.max_items
  )
    errors.push({ path: 'instances.min_items', key: 'w11.err.minMax' });

  const algos = catalogAlgorithms(catalog);
  const selected = algos.filter((a) => a.reference || form.algorithms.includes(a.id));
  if (!selected.some((a) => !a.reference)) errors.push({ path: 'algorithms', key: 'w11.err.algorithms' });
  const algorithm_config: Record<string, Record<string, unknown>> = {};
  for (const a of selected) {
    const props = configSchema(catalog, a.id)?.properties ?? {};
    for (const [k, def] of editableConfig(a)) {
      const typed = form.config[a.id]?.[k];
      // A default is never sent, so the benchmark's own value stands (greedy repeats 20 > LIMITS.maxRepeats).
      if (typed === undefined || typed === (typeof def === 'boolean' ? def : String(def))) continue;
      const path = `algorithm_config.${a.id}.${k}`;
      let v: number | boolean | null;
      if (typeof def === 'boolean') v = typed === true;
      else v = readNumber(String(typed), path, errors, settingBounds(k, def, props[k] ?? {}));
      if (v !== null && v !== def) (algorithm_config[a.id] ??= {})[k] = v;
    }
  }
  if (errors.length > 0) return { request: null, errors };
  return {
    request: {
      environments: form.environments,
      seed: seed!,
      instances,
      algorithms: selected.map((a) => a.id),
      algorithm_config,
    },
    errors,
  };
}

function Field({ label, error, children }: { label: ReactNode; error?: string; children: ReactNode }) {
  return (
    <label className="text-muted-foreground flex min-w-0 flex-col gap-1 text-sm">
      <span>{label}</span>
      {children}
      {error && <span className="text-destructive">{error}</span>}
    </label>
  );
}

/**
 * A capped number: a slider and a number field on the same text value, so an exact value can still be typed.
 * The slider only offers values the bounds allow (an exclusive bound moves in by one step).
 */
function RangeField({
  name,
  value,
  bounds,
  onChange,
  error,
}: {
  name: string;
  value: string;
  bounds: Bounds;
  onChange: (v: string) => void;
  error?: string;
}) {
  const id = useId();
  const { min, max, integer, exclusiveMin, exclusiveMax } = bounds;
  const step = integer ? 1 : (max - min) / 100;
  const lo = exclusiveMin ? min + step : min;
  const hi = exclusiveMax ? max - step : max;
  const n = value.trim() === '' ? NaN : Number(value);
  const thumb = Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
  return (
    <div className="flex min-w-0 flex-col gap-1 text-sm">
      <label htmlFor={id} className="text-muted-foreground font-mono">
        {name}
      </label>
      <div className="flex items-center gap-3">
        <input
          type="range"
          aria-label={name}
          className="accent-primary h-11 min-w-0 flex-1 cursor-pointer md:h-9"
          min={lo}
          max={hi}
          step={step}
          value={thumb}
          onChange={(e) => onChange(String(Number(Number(e.target.value).toPrecision(3))))}
        />
        <input
          id={id}
          className={`${numberInput} tabular-nums`}
          inputMode={integer ? 'numeric' : 'decimal'}
          value={value}
          aria-invalid={!!error}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {error && <span className="text-destructive">{error}</span>}
    </div>
  );
}

/**
 * Two handles on one track for a pair of bounds: the lower value is always below the upper one (the handles
 * cannot cross or meet), and each value also has a field at its end of the track for an exact value.
 */
function DualRangeField({
  minName,
  maxName,
  minValue,
  maxValue,
  bounds,
  onMin,
  onMax,
  error,
}: {
  minName: string;
  maxName: string;
  minValue: string;
  maxValue: string;
  bounds: Bounds;
  onMin: (v: string) => void;
  onMax: (v: string) => void;
  error?: string;
}) {
  const minId = useId();
  const maxId = useId();
  const { min: lo, max: hi } = bounds;
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const num = (text: string, fallback: number) =>
    text.trim() === '' || !Number.isFinite(Number(text)) ? fallback : Number(text);
  const a = clamp(num(minValue, lo), lo, hi - 1);
  const b = clamp(num(maxValue, hi), a + 1, hi);
  const pct = (v: number) => ((v - lo) / (hi - lo)) * 100;
  return (
    <div className="col-span-full flex min-w-0 flex-col gap-1 text-sm">
      <div className="text-muted-foreground flex justify-between font-mono">
        <label htmlFor={minId}>{minName}</label>
        <label htmlFor={maxId}>{maxName}</label>
      </div>
      <div className="flex items-center gap-3">
        <input
          id={minId}
          className={`${numberInput} tabular-nums`}
          inputMode="numeric"
          value={minValue}
          aria-invalid={!!error}
          onChange={(e) => onMin(e.target.value)}
        />
        <div className="dual-range relative h-11 min-w-0 flex-1 md:h-9">
          <div
            aria-hidden="true"
            className="bg-muted absolute inset-x-[9px] top-1/2 h-1.5 -translate-y-1/2 rounded-full"
          >
            <div
              className="bg-primary absolute h-full rounded-full"
              style={{ left: `${pct(a)}%`, width: `${pct(b) - pct(a)}%` }}
            />
          </div>
          <input
            type="range"
            aria-label={minName}
            min={lo}
            max={hi}
            step={1}
            value={a}
            onChange={(e) => onMin(String(Math.min(Number(e.target.value), b - 1)))}
          />
          <input
            type="range"
            aria-label={maxName}
            min={lo}
            max={hi}
            step={1}
            value={b}
            onChange={(e) => onMax(String(Math.max(Number(e.target.value), a + 1)))}
          />
        </div>
        <input
          id={maxId}
          className={`${numberInput} tabular-nums`}
          inputMode="numeric"
          value={maxValue}
          aria-invalid={!!error}
          onChange={(e) => onMax(e.target.value)}
        />
      </div>
      {error && <span className="text-destructive">{error}</span>}
    </div>
  );
}

export function W80Form({
  catalog,
  onSubmit,
  busy,
  submitError,
}: {
  catalog: AlgorithmCatalog;
  onSubmit: (r: RunRequestInput) => void;
  busy: boolean;
  submitError: string | null;
}) {
  const { t } = useT();
  const [form, setForm] = useState(() => initialForm(catalog));
  const [errors, setErrors] = useState<FormError[]>([]);
  const algos = catalogAlgorithms(catalog);
  const errorAt = (path: string) => {
    const e = errors.find((x) => x.path === path);
    return e ? t(e.key, e.params) : undefined;
  };
  const toggle = <T,>(list: T[], v: T, on: boolean) => (on ? [...list, v] : list.filter((x) => x !== v));
  const submit = () => {
    const { request, errors: found } = buildRequest(form, catalog);
    setErrors(found);
    if (request) onSubmit(request);
  };

  return (
    <WidgetCard id="W-11" kind="plain" title={t('w11.title')} subtitle={t('w11.subtitle')}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset className="min-w-0 space-y-3">
          <legend className="text-foreground text-sm font-semibold">{t('w11.instances')}</legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-x-6 gap-y-4">
            <Field label={t('w11.seed')} error={errorAt('seed')}>
              <input
                className={input}
                inputMode="numeric"
                value={form.seed}
                aria-invalid={!!errorAt('seed')}
                onChange={(e) => setForm({ ...form, seed: e.target.value })}
              />
            </Field>
            {INSTANCE_FIELDS.map((k) =>
              k === 'min_items' ? (
                <DualRangeField
                  key={k}
                  minName="min_items"
                  maxName="max_items"
                  minValue={form.instances.min_items}
                  maxValue={form.instances.max_items}
                  bounds={ITEMS}
                  error={errorAt('instances.min_items') ?? errorAt('instances.max_items')}
                  onMin={(v) => setForm({ ...form, instances: { ...form.instances, min_items: v } })}
                  onMax={(v) => setForm({ ...form, instances: { ...form.instances, max_items: v } })}
                />
              ) : k === 'max_items' ? null : (
                <RangeField
                  key={k}
                  name={k}
                  value={form.instances[k]}
                  bounds={INSTANCE_BOUNDS[k]}
                  error={errorAt(`instances.${k}`)}
                  onChange={(v) => setForm({ ...form, instances: { ...form.instances, [k]: v } })}
                />
              ),
            )}
          </div>
        </fieldset>

        <fieldset className="min-w-0 space-y-2">
          <legend className="text-foreground text-sm font-semibold">{t('w11.environments')}</legend>
          <div className="flex flex-wrap gap-4">
            {ENVIRONMENTS.map((env) => (
              <label key={env} className="text-foreground inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-primary size-4"
                  disabled={!catalog[env]}
                  checked={form.environments.includes(env)}
                  onChange={(e) =>
                    setForm({ ...form, environments: toggle(form.environments, env, e.target.checked) })
                  }
                />
                {ENV_LABEL[env]}
              </label>
            ))}
          </div>
          {errorAt('environments') && <p className="text-destructive text-sm">{errorAt('environments')}</p>}
        </fieldset>

        <fieldset className="min-w-0 space-y-2">
          <legend className="text-foreground text-sm font-semibold">{t('w11.algorithms')}</legend>
          <p className="text-muted-foreground text-sm">{t('w11.algorithmsHint')}</p>
          {errorAt('algorithms') && <p className="text-destructive text-sm">{errorAt('algorithms')}</p>}
          <ul className="space-y-2">
            {algos.map((a) => {
              const on = a.reference || form.algorithms.includes(a.id);
              return (
                <li key={a.id} className="border-border rounded-md border px-3 py-2">
                  <label className="text-foreground flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="accent-primary size-4"
                      checked={on}
                      disabled={a.reference}
                      aria-label={a.label}
                      onChange={(e) =>
                        setForm({ ...form, algorithms: toggle(form.algorithms, a.id, e.target.checked) })
                      }
                    />
                    <AlgoChip id={a.id} />
                    <span className="min-w-0 truncate">{a.label}</span>
                    {a.reference && <span className="text-muted-foreground">({t('w11.reference')})</span>}
                  </label>
                  {on && editableConfig(a).length > 0 && (
                    <details className="mt-2">
                      <summary className="text-muted-foreground cursor-pointer text-sm">
                        {t('w11.settings')}
                      </summary>
                      <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-3">
                        {editableConfig(a).map(([k, def]) => {
                          const path = `algorithm_config.${a.id}.${k}`;
                          const value =
                            form.config[a.id]?.[k] ?? (typeof def === 'boolean' ? def : String(def));
                          const set = (v: string | boolean) =>
                            setForm({
                              ...form,
                              config: { ...form.config, [a.id]: { ...form.config[a.id], [k]: v } },
                            });
                          if (typeof def === 'boolean')
                            return (
                              <label
                                key={k}
                                className="text-foreground inline-flex items-center gap-2 text-sm"
                              >
                                <input
                                  type="checkbox"
                                  className="accent-primary size-4"
                                  checked={value === true}
                                  onChange={(e) => set(e.target.checked)}
                                />
                                <span className="font-mono">{k}</span>
                              </label>
                            );
                          const bounds = settingBounds(
                            k,
                            def,
                            configSchema(catalog, a.id)?.properties?.[k] ?? {},
                          );
                          return Number.isFinite(bounds.min) && Number.isFinite(bounds.max) ? (
                            <RangeField
                              key={k}
                              name={k}
                              value={String(value)}
                              bounds={bounds}
                              error={errorAt(path)}
                              onChange={set}
                            />
                          ) : (
                            <Field
                              key={k}
                              label={<span className="font-mono">{k}</span>}
                              error={errorAt(path)}
                            >
                              <input
                                className={input}
                                inputMode="decimal"
                                value={String(value)}
                                aria-invalid={!!errorAt(path)}
                                onChange={(e) => set(e.target.value)}
                              />
                            </Field>
                          );
                        })}
                      </div>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        </fieldset>

        {errors.length > 0 && <Notice tone="critical">{t('w11.err.summary', { n: errors.length })}</Notice>}
        {submitError && <Notice tone="critical">{submitError}</Notice>}
        <button type="submit" className={primary} disabled={busy}>
          {busy ? (
            t('common.loading')
          ) : (
            <>
              <Icon name="run" />
              {t('w11.submit')}
            </>
          )}
        </button>
      </form>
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

/** Open (load into the slots, go to Overview) or download the result files of a succeeded run; shared with W-10. */
export function useRunResult() {
  const api = useApi();
  const { loadText } = useRuns();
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
        const failed = files.map((file) => loadText(file.text, file.fileName)).find((r) => !r.ok);
        if (failed && !failed.ok)
          throw new Error(
            `${failed.fileName}: ${failed.issues.map((i) => `${i.path} ${i.detail}`).join('; ')}`,
          );
        navigate(ROUTES.dataset);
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

function W82Result({ run }: { run: PublicRun }) {
  const { t } = useT();
  const result = useRunResult();
  const envs = run.request.environments.filter((env) => run.outputs?.files[env]);
  return (
    <WidgetCard id="W-13" kind="plain" title={t('w13.title')} subtitle={t('w13.subtitle')}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={primary}
            disabled={result.busy}
            onClick={() => void result.open(run.runId, envs)}
          >
            {t('w13.open')}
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

export function RunPanels() {
  const { t } = useT();
  const api = useApi();
  const navigate = useNavigate();
  const runId = useQueryParam('id');
  const [catalog, setCatalog] = useState<AlgorithmCatalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const live = useLiveRun(runId);

  useEffect(() => {
    api.algorithms().then(setCatalog, (e: unknown) => setCatalogError(apiMessage(e)));
  }, [api]);

  const submit = (request: RunRequestInput) => {
    setBusy(true);
    setSubmitError(null);
    api
      .createRun(request)
      .then((created) => navigate(`${ROUTES.simulation}?id=${encodeURIComponent(created.runId)}`))
      .catch((e: unknown) => setSubmitError(apiMessage(e)))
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
      {catalogError && <Notice tone="critical">{catalogError}</Notice>}
      {catalog ? (
        <W80Form catalog={catalog} onSubmit={submit} busy={busy} submitError={submitError} />
      ) : (
        !catalogError && <p className="text-muted-foreground text-sm">{t('common.loading')}</p>
      )}
      {live.error && <Notice tone="critical">{live.error}</Notice>}
      {live.run && (
        <W81Progress run={live.run} onCancel={cancel} cancelling={cancelling} cancelError={cancelError} />
      )}
      {live.run?.status === 'succeeded' && <W82Result run={live.run} />}
    </>
  );
}
