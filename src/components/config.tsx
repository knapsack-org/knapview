'use client';

import { useId, useState, type ReactNode } from 'react';
import { FAMILIES, LIMITS, type Environment, type RequestInstances } from '@/api/types';
import { AlgoChip, FamilyChip } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { flatten, show } from '@/data/normalize';
import type { Run } from '@/data/schema';
import { algoShort } from '@/domain/colors';
import { algoLabel } from '@/domain/selectors';
import { useT } from '@/i18n/useT';

/**
 * The three configuration components of a run (instances, environments, algorithms), shared by W-11 (edit and
 * select), W-14 (read_only and select), W-41 and W-95 (read_only). Each keeps one layout in every state: a value is a
 * field in edit, text in read_only, and select adds a checkbox (or a radio button) in front.
 */

export const ENV_LABEL: Record<Environment, string> = { matlab: 'MATLAB', python: 'Python' };

export interface Bounds {
  min: number;
  max: number;
  integer: boolean;
  /** Each bound on its own: `0 < t ≤ 300` excludes the minimum only (JSON Schema exclusiveMinimum + maximum). */
  exclusiveMin?: boolean;
  exclusiveMax?: boolean;
}

const ITEMS: Bounds = { min: 1, max: LIMITS.maxItems, integer: true };
/** Every instance setting is capped, so each one is a slider. */
export const INSTANCE_BOUNDS: Record<keyof RequestInstances, Bounds> = {
  count: { min: 1, max: LIMITS.maxInstances, integer: true },
  min_items: ITEMS,
  max_items: ITEMS,
  max_coefficient: { min: 1, max: LIMITS.maxCoefficient, integer: true },
  capacity_ratio: { min: 0, max: 1, integer: false, exclusiveMin: true, exclusiveMax: true },
};
/** `correlation.weak_noise_ratio` and `correlation.strong_offset_ratio`: 0 ≤ r ≤ 1. */
export const CORRELATION_RATIO: Bounds = { min: 0, max: 1, integer: false };

/** Slider bounds: an exclusive bound moves in by one step. */
function sliderRange({ min, max, integer, exclusiveMin, exclusiveMax }: Bounds) {
  const step = integer ? 1 : (max - min) / 100;
  return { step, lo: exclusiveMin ? min + step : min, hi: exclusiveMax ? max - step : max };
}

const numOf = (text: string | number, fallback: number) => {
  const n = typeof text === 'number' ? text : text.trim() === '' ? NaN : Number(text);
  return Number.isFinite(n) ? n : fallback;
};

const card = 'border-border bg-card';
const tileOn = 'border-primary shadow-[inset_0_0_0_1px_var(--color-primary)]';
const tileOff = 'border-dashed bg-transparent';
/** The value of a strip cell, typed in place: no box, a dashed underline that turns solid on focus. */
const inlineInput =
  'h-9 w-full min-w-0 border-0 border-b border-dashed border-input bg-transparent p-0 text-xl font-semibold tracking-tight text-foreground tabular-nums focus-visible:border-solid focus-visible:border-foreground aria-[invalid=true]:border-destructive';
const field =
  'h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground tabular-nums aria-[invalid=true]:border-destructive';
const checkbox = 'accent-primary size-4 shrink-0';
const ghost =
  'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground';

// ---------------------------------------------------------------------------------------------------------------
// instance-configuration (edit, read_only)

type InstanceValues = Record<keyof RequestInstances, string | number>;
/** The correlation block as shown or typed (ratios as text in edit). */
export interface CorrelationValues {
  families: string[];
  weak_noise_ratio: string | number;
  strong_offset_ratio: string | number;
}
export type CorrelationKey = 'families' | 'weak_noise_ratio' | 'strong_offset_ratio';

function StripCell({
  label,
  caption,
  htmlFor,
  title,
  error,
  wide,
  children,
}: {
  label: string;
  caption: string;
  htmlFor?: string;
  title: string;
  error?: string;
  /** Spans the row of the two-column strip (the families cell). */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`bg-card flex min-w-0 flex-col gap-1.5 px-4 pt-3 pb-3.5 ${wide ? '@2xs:col-span-2 @3xl:col-span-1' : ''}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
        {htmlFor ? (
          <label htmlFor={htmlFor} title={title} className="text-foreground font-medium">
            {label}
          </label>
        ) : (
          <span title={title} className="text-foreground font-medium">
            {label}
          </span>
        )}
        <span className="text-muted-foreground tabular-nums">{caption}</span>
      </div>
      {children}
      {error && <span className="text-destructive text-sm">{error}</span>}
    </div>
  );
}

/** One capped number: the value typed in place and a slider on the same text value. */
function EditCell({
  name,
  label,
  caption,
  value,
  bounds,
  onChange,
  error,
}: {
  name: string;
  label: string;
  caption: string;
  value: string;
  bounds: Bounds;
  onChange: (v: string) => void;
  error?: string;
}) {
  const id = useId();
  const { step, lo, hi } = sliderRange(bounds);
  const thumb = Math.min(hi, Math.max(lo, numOf(value, lo)));
  return (
    <StripCell label={label} caption={caption} htmlFor={id} title={name} error={error}>
      <input
        id={id}
        className={inlineInput}
        inputMode={bounds.integer ? 'numeric' : 'decimal'}
        value={value}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        type="range"
        aria-label={name}
        className="accent-primary h-6 w-full min-w-0 cursor-pointer"
        min={lo}
        max={hi}
        step={step}
        value={thumb}
        onChange={(e) => onChange(String(Number(Number(e.target.value).toPrecision(3))))}
      />
    </StripCell>
  );
}

/**
 * The item range: both values typed in place, and two handles on one track that cannot cross or meet (the lower
 * value always stays below the upper one).
 */
function ItemsCell({
  label,
  caption,
  min: minValue,
  max: maxValue,
  onMin,
  onMax,
  error,
}: {
  label: string;
  caption: string;
  min: string;
  max: string;
  onMin: (v: string) => void;
  onMax: (v: string) => void;
  error?: string;
}) {
  const { t } = useT();
  const { min: lo, max: hi } = ITEMS;
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const a = clamp(numOf(minValue, lo), lo, hi - 1);
  const b = clamp(numOf(maxValue, hi), a + 1, hi);
  const pct = (v: number) => ((v - lo) / (hi - lo)) * 100;
  return (
    <StripCell label={label} caption={caption} title="min_items, max_items" error={error}>
      <div className="flex items-center gap-3">
        <input
          className={`${inlineInput} w-16`}
          inputMode="numeric"
          value={minValue}
          aria-label={`${label}: min_items`}
          aria-invalid={!!error}
          onChange={(e) => onMin(e.target.value)}
        />
        <span className="text-muted-foreground text-sm">{t('cfg.to')}</span>
        <input
          className={`${inlineInput} w-16`}
          inputMode="numeric"
          value={maxValue}
          aria-label={`${label}: max_items`}
          aria-invalid={!!error}
          onChange={(e) => onMax(e.target.value)}
        />
      </div>
      <div className="dual-range relative h-6 min-w-0">
        <div
          aria-hidden="true"
          className="bg-accent absolute inset-x-[9px] top-1/2 h-1 -translate-y-1/2 rounded-full"
        >
          <div
            className="bg-primary absolute h-full rounded-full"
            style={{ left: `${pct(a)}%`, width: `${pct(b) - pct(a)}%` }}
          />
        </div>
        <input
          type="range"
          aria-label="min_items"
          min={lo}
          max={hi}
          step={1}
          value={a}
          onChange={(e) => onMin(String(Math.min(Number(e.target.value), b - 1)))}
        />
        <input
          type="range"
          aria-label="max_items"
          min={lo}
          max={hi}
          step={1}
          value={b}
          onChange={(e) => onMax(String(Math.max(Number(e.target.value), a + 1)))}
        />
      </div>
    </StripCell>
  );
}

function ReadCell({
  label,
  caption,
  title,
  value,
}: {
  label: string;
  caption: string;
  title: string;
  value: string;
}) {
  return (
    <StripCell label={label} caption={caption} title={title}>
      <span className="text-foreground text-xl leading-9 font-semibold tracking-tight tabular-nums">
        {value}
      </span>
    </StripCell>
  );
}

type InstanceConfigProps = {
  values: InstanceValues;
  correlation: CorrelationValues;
  footnote?: ReactNode;
} & (
  | { mode: 'read_only' }
  | {
      mode: 'edit';
      onChange: (key: keyof RequestInstances, value: string) => void;
      onCorrelation: (value: CorrelationValues) => void;
      errors?: Partial<Record<keyof RequestInstances | CorrelationKey, string>>;
    }
);

/**
 * The families as checkboxes in the generator's order. shortcut: the form keeps that order (the benchmarks accept any
 * order); a reorder control is the upgrade if a run ever needs another rotation.
 */
function FamiliesCell({
  label,
  caption,
  value,
  onChange,
  error,
}: {
  label: string;
  caption: string;
  value: string[];
  onChange: (v: string[]) => void;
  error?: string;
}) {
  const { family } = useT();
  return (
    <StripCell label={label} caption={caption} title="correlation.families" error={error} wide>
      <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1">
        {FAMILIES.map((id) => (
          <label key={id} className="text-foreground inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className={checkbox}
              checked={value.includes(id)}
              aria-invalid={!!error}
              onChange={(e) =>
                onChange(FAMILIES.filter((f) => (f === id ? e.target.checked : value.includes(f))))
              }
            />
            {family(id)}
          </label>
        ))}
      </div>
    </StripCell>
  );
}

/** The generator settings in one strip of cells (the seed is the server's, see W-11). */
export function InstanceConfig(props: InstanceConfigProps) {
  const { t, f } = useT();
  const { values } = props;
  const label = {
    count: t('cfg.inst.count'),
    items: t('cfg.inst.items'),
    max_coefficient: t('cfg.inst.maxCoef'),
    capacity_ratio: t('cfg.inst.ratio'),
  };
  const range = (b: Bounds) => t('cfg.range', { min: f.num(b.min), max: f.num(b.max) });
  const of = (b: Bounds) => t('cfg.of', { max: f.int(b.max) });
  const B = INSTANCE_BOUNDS;
  const corr = props.correlation;
  const corrLabel = {
    families: t('cfg.inst.families'),
    weak: t('cfg.inst.weak'),
    strong: t('cfg.inst.strong'),
  };
  const strip =
    'border-border bg-border grid grid-cols-1 gap-px overflow-hidden rounded-xl border @2xs:grid-cols-2 @3xl:grid-cols-[2fr_1fr_1fr]';
  return (
    <div className="@container space-y-2">
      <div className="border-border bg-border grid grid-cols-1 gap-px overflow-hidden rounded-xl border @2xs:grid-cols-2 @3xl:grid-cols-[1fr_1.5fr_1fr_1fr]">
        {props.mode === 'edit' ? (
          <>
            <EditCell
              name="count"
              label={label.count}
              caption={range(B.count)}
              value={String(values.count)}
              bounds={B.count}
              error={props.errors?.count}
              onChange={(v) => props.onChange('count', v)}
            />
            <ItemsCell
              label={label.items}
              caption={range(ITEMS)}
              min={String(values.min_items)}
              max={String(values.max_items)}
              error={props.errors?.min_items ?? props.errors?.max_items}
              onMin={(v) => props.onChange('min_items', v)}
              onMax={(v) => props.onChange('max_items', v)}
            />
            <EditCell
              name="max_coefficient"
              label={label.max_coefficient}
              caption={range(B.max_coefficient)}
              value={String(values.max_coefficient)}
              bounds={B.max_coefficient}
              error={props.errors?.max_coefficient}
              onChange={(v) => props.onChange('max_coefficient', v)}
            />
            <EditCell
              name="capacity_ratio"
              label={label.capacity_ratio}
              caption={range(B.capacity_ratio)}
              value={String(values.capacity_ratio)}
              bounds={B.capacity_ratio}
              error={props.errors?.capacity_ratio}
              onChange={(v) => props.onChange('capacity_ratio', v)}
            />
          </>
        ) : (
          <>
            <ReadCell
              label={label.count}
              caption={of(B.count)}
              title="count"
              value={f.int(Number(values.count))}
            />
            <ReadCell
              label={label.items}
              caption={of(ITEMS)}
              title="min_items, max_items"
              value={`${f.int(Number(values.min_items))} ${t('cfg.to')} ${f.int(Number(values.max_items))}`}
            />
            <ReadCell
              label={label.max_coefficient}
              caption={of(B.max_coefficient)}
              title="max_coefficient"
              value={f.int(Number(values.max_coefficient))}
            />
            <ReadCell
              label={label.capacity_ratio}
              caption={t('cfg.ofWeight')}
              title="capacity_ratio"
              value={f.num(Number(values.capacity_ratio), 3)}
            />
          </>
        )}
      </div>
      <div className={strip}>
        {props.mode === 'edit' ? (
          <>
            <FamiliesCell
              label={corrLabel.families}
              caption={t('cfg.inst.familiesCaption')}
              value={corr.families}
              error={props.errors?.families}
              onChange={(v) => props.onCorrelation({ ...corr, families: v })}
            />
            <EditCell
              name="correlation.weak_noise_ratio"
              label={corrLabel.weak}
              caption={range(CORRELATION_RATIO)}
              value={String(corr.weak_noise_ratio)}
              bounds={CORRELATION_RATIO}
              error={props.errors?.weak_noise_ratio}
              onChange={(v) => props.onCorrelation({ ...corr, weak_noise_ratio: v })}
            />
            <EditCell
              name="correlation.strong_offset_ratio"
              label={corrLabel.strong}
              caption={range(CORRELATION_RATIO)}
              value={String(corr.strong_offset_ratio)}
              bounds={CORRELATION_RATIO}
              error={props.errors?.strong_offset_ratio}
              onChange={(v) => props.onCorrelation({ ...corr, strong_offset_ratio: v })}
            />
          </>
        ) : (
          <>
            <StripCell
              label={corrLabel.families}
              caption={t('cfg.inst.familiesCaption')}
              wide
              title="correlation.families"
            >
              <span className="flex min-h-9 flex-wrap items-center gap-1.5">
                {corr.families.map((id) => (
                  <FamilyChip key={id} id={id} />
                ))}
              </span>
            </StripCell>
            <ReadCell
              label={corrLabel.weak}
              caption={t('cfg.inst.timesR')}
              title="correlation.weak_noise_ratio"
              value={f.num(Number(corr.weak_noise_ratio), 3)}
            />
            <ReadCell
              label={corrLabel.strong}
              caption={t('cfg.inst.timesR')}
              title="correlation.strong_offset_ratio"
              value={f.num(Number(corr.strong_offset_ratio), 3)}
            />
          </>
        )}
      </div>
      {props.footnote && <p className="text-muted-foreground text-sm">{props.footnote}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// environments-configuration (select, read_only)

/** Simple Icons marks (CC0), in each project's own colour. */
export const LOGOS: { test: RegExp; name: string; color: string; path: string }[] = [
  {
    test: /octave/i,
    name: 'GNU Octave',
    color: '#0790C0',
    path: 'M10.5.007c-2.414-.09-4.658.715-6.286 2.485C2.913 3.906 2.188 5.75 1.987 7.77h-.42C.703 7.77 0 8.473 0 9.335v4.743c0 .863.702 1.567 1.565 1.567h2.091a16.899 16.899 0 002.57 3.687c4.46 4.848 10.696 6.036 14.561 3.016h2.102c.577 0 1.05-.473 1.05-1.05V18.43a1.03 1.03 0 00-.257-.668c.858-3.433-.045-7.642-2.52-11.219.002-.017.01-.032.01-.049V4.482a.822.822 0 00-.816-.819h-1.703C16.142 1.372 13.218.11 10.5.007zm1.75 2.18c1.78-.01 3.69.62 5.425 1.85a.797.797 0 00-.15.445v2.013c0 .449.368.82.816.82h2.016a.788.788 0 00.392-.116c2.248 3.302 2.735 7.322 1.24 10.18h-1.964c-.579 0-1.052.475-1.052 1.051v1.794c-2.991 1.3-7.005.222-9.964-2.992a12.743 12.743 0 01-1.55-2.098c.256-.279.416-.647.416-1.056V9.335c0-.862-.702-1.565-1.565-1.565H5.9c.238-1.364.781-2.612 1.688-3.596 1.225-1.331 2.88-1.98 4.661-1.988zm6.091 2.01h2.016c.162 0 .283.123.283.285v2.013c0 .163-.12.285-.283.285H18.34a.28.28 0 01-.285-.285V4.482a.28.28 0 01.285-.285zM1.566 8.303h4.743c.578 0 1.033.456 1.033 1.032v4.743c0 .577-.455 1.033-1.032 1.033H1.567a1.024 1.024 0 01-1.034-1.032V9.335c0-.576.455-1.032 1.032-1.032zm18.459 9.61h2.865c.29 0 .52.226.52.518v2.865a.512.512 0 01-.52.519h-2.865a.51.51 0 01-.519-.519v-2.864a.51.51 0 01.519-.518z',
  },
  {
    test: /python/i,
    name: 'Python',
    color: '#3776AB',
    path: 'M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05zm-6.3 1.98l-.23.33-.08.41.08.41.23.34.33.22.41.09.41-.09.33-.22.23-.34.08-.41-.08-.41-.23-.33-.33-.22-.41-.09-.41.09zm13.09 3.95l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01zm-6.47 14.25l-.23.33-.08.41.08.41.23.33.33.23.41.08.41-.08.33-.23.23-.33.08-.41-.08-.41-.23-.33-.33-.23-.41-.08-.41.08z',
  },
];

/** Environment fields shown in the interpreter block or as their own rows; every other string field is a library. */
const ENV_KNOWN = new Set(['interpreter', 'version', 'computer', 'process_memory_available', 'algorithms']);

export interface EnvInfo {
  env: Environment;
  /** The `environment` block of the run file or of the server catalog; absent = not offered by the server. */
  environment?: Record<string, unknown>;
  /** ISO date: the run file's `created` (read_only) or the active dataset of this environment (select). */
  created?: string;
  /** The date is when that environment's active dataset was made (W-11), not when this run was (W-14, W-95). */
  activeDate?: boolean;
  project?: string;
  /** Name of the loaded file. */
  file?: string;
  schemaVersion?: number;
  totalSeconds?: number | null;
}

/** An environment as a loaded run describes it (W-14, W-95). */
export const envInfoOfRun = (env: Environment, run: Run, file?: string): EnvInfo => ({
  env,
  environment: run.environment,
  created: run.created,
  project: run.project,
  file,
  schemaVersion: run.schema_version,
  totalSeconds: run.summary.total_time_seconds,
});

/** "18 Nov 2026, 19:30" and "5 days ago"; `now` is read once per mount, so rendering stays pure. */
export function useDate() {
  const { f, locale } = useT();
  const [now] = useState(() => Date.now());
  return (iso: string) => {
    const days = Math.round((now - new Date(iso).getTime()) / 86_400_000);
    const ago = Number.isFinite(days)
      ? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-days, 'day')
      : '';
    return { date: f.date(iso), ago };
  };
}

interface EnvRow {
  label: string;
  node: ReactNode;
  mono?: boolean;
  /** Chips that wrap instead of one truncated line. */
  wrap?: boolean;
}

/** What one environment shows: its header (logo, names) and the attribute rows of the Advanced view. */
function useEnvColumn() {
  const { t } = useT();
  const when = useDate();
  return (info: EnvInfo) => {
    const e = info.environment ?? {};
    const available = info.environment !== undefined;
    const name = ENV_LABEL[info.env];
    const interpreter = typeof e.interpreter === 'string' ? e.interpreter : name;
    // The interpreter is named only where it differs from the environment (MATLAB runs on GNU Octave).
    const otherName = interpreter.toLowerCase() === name.toLowerCase() ? null : interpreter;
    const logo = LOGOS.find((l) => l.test.test(interpreter));
    const version = typeof e.version === 'string' ? e.version : null;
    const libraries = Object.entries(e).filter(
      (kv): kv is [string, string] => !ENV_KNOWN.has(kv[0]) && typeof kv[1] === 'string',
    );
    const others = Object.entries(e).filter(([k, v]) => !ENV_KNOWN.has(k) && typeof v !== 'string');
    const algoRows = Object.entries((e.algorithms ?? {}) as Record<string, unknown>).flatMap(([id, block]) =>
      block && typeof block === 'object'
        ? Object.entries(block as Record<string, unknown>).map(
            ([k, v]) => [`${algoShort(id)} ${k}`, show(v)] as const,
          )
        : [],
    );
    const created = info.created ? when(info.created) : null;
    const rows: EnvRow[] = available
      ? [
          ...(otherName || version
            ? [{ label: t('cfg.env.interpreter'), node: [otherName, version].filter(Boolean).join(' ') }]
            : []),
          {
            label: t('cfg.env.libraries'),
            wrap: true,
            node:
              libraries.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5" aria-label={t('cfg.env.libraries')}>
                  {libraries.map(([lib, v]) => (
                    <li
                      key={lib}
                      className="border-border bg-card text-muted-foreground inline-flex h-6 items-center gap-1.5 rounded-md border px-2 font-mono text-[13px]"
                    >
                      <span className="text-foreground font-medium">{lib}</span>
                      {v}
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-muted-foreground">{t('cfg.env.noLibraries')}</span>
              ),
          },
          ...(created
            ? [
                {
                  label: t(info.activeDate ? 'cfg.env.active' : 'cfg.env.created'),
                  node: (
                    <>
                      <span className="tabular-nums">{created.date}</span>{' '}
                      <span className="text-muted-foreground">{created.ago}</span>
                    </>
                  ),
                },
              ]
            : []),
          ...(info.project ? [{ label: t('cfg.env.project'), node: info.project, mono: true }] : []),
          ...(info.file ? [{ label: t('cfg.env.file'), node: info.file, mono: true }] : []),
          ...(info.schemaVersion !== undefined
            ? [{ label: t('cfg.env.schema'), node: String(info.schemaVersion) }]
            : []),
          ...algoRows.map(([k, v]) => ({ label: k, node: v, mono: true })),
          ...(typeof e.computer === 'string'
            ? [{ label: t('cfg.env.computer'), node: e.computer, mono: true }]
            : []),
          ...(typeof e.process_memory_available === 'boolean'
            ? [
                {
                  label: t('cfg.env.memory'),
                  node: t(e.process_memory_available ? 'cfg.env.measured' : 'cfg.env.notMeasured'),
                },
              ]
            : []),
          ...others.map(([k, v]) => ({ label: k, node: show(v), mono: true })),
        ]
      : [];
    return { available, name, otherName, logo, rows };
  };
}

type EnvironmentsConfigProps = { envs: EnvInfo[]; defaultView?: View } & (
  | { mode: 'read_only' }
  | {
      mode: 'select';
      selected: Environment[];
      onToggle: (env: Environment, on: boolean) => void;
      /** Only one environment at a time (radio buttons): the active dataset of W-14. */
      single?: boolean;
      hint?: string;
      error?: string;
    }
);

/**
 * One table for all environments: a column each, its name once in the column header (with the logo, the
 * choice and the total time), the attributes read across for comparison; the chosen column is tinted.
 */
export function EnvironmentsConfig(props: EnvironmentsConfigProps) {
  const { t, f } = useT();
  const group = useId();
  const [view, setView] = useState<View>(props.defaultView ?? 'minimal');
  const select = props.mode === 'select' ? props : null;
  const column = useEnvColumn();
  const cols = props.envs.map((info) => ({
    info,
    on: !!select?.selected.includes(info.env),
    ...column(info),
  }));
  const labels = [...new Set(cols.flatMap((c) => c.rows.map((r) => r.label)))];
  const minimal = view === 'minimal';
  const chosen = (on: boolean) => (select && on ? 'bg-muted' : '');
  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <ViewToggle view={view} onChange={setView} />
      </div>
      <div className="border-border overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[32rem] table-fixed border-collapse text-sm">
          <colgroup>
            <col className="w-36" />
            {cols.map((c) => (
              <col key={c.info.env} />
            ))}
          </colgroup>
          <thead>
            <tr className={minimal ? '' : 'border-border border-b'}>
              <th scope="col" className="text-muted-foreground px-4 py-3 text-left text-[13px] font-medium">
                {t('cfg.env.column')}
              </th>
              {cols.map((c) => {
                const logo = c.logo && (
                  <svg
                    viewBox="0 0 24 24"
                    role="img"
                    aria-label={t('cfg.env.logo', { name: c.logo.name })}
                    className="size-[22px] shrink-0"
                  >
                    <path fill={c.logo.color} d={c.logo.path} />
                  </svg>
                );
                const names = (
                  <>
                    {logo}
                    <span className="text-foreground text-base font-semibold">{c.name}</span>
                    {minimal && c.otherName && (
                      <span className="text-muted-foreground font-normal whitespace-nowrap">
                        {c.otherName}
                      </span>
                    )}
                  </>
                );
                return (
                  <th
                    key={c.info.env}
                    scope="col"
                    data-env={c.info.env}
                    className={`border-border border-l px-4 py-3 text-left font-normal ${select && c.on ? 'bg-accent shadow-[inset_0_-2px_0_var(--color-primary)]' : ''}`}
                  >
                    {/* A narrow column wraps the total under the names rather than hiding a name. */}
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                      {select ? (
                        <label className="inline-flex items-center gap-2.5">
                          <input
                            type={select.single ? 'radio' : 'checkbox'}
                            name={select.single ? group : undefined}
                            className={checkbox}
                            aria-label={c.name}
                            checked={c.on}
                            disabled={!c.available}
                            onChange={(ev) => select.onToggle(c.info.env, ev.target.checked)}
                          />
                          {names}
                        </label>
                      ) : (
                        names
                      )}
                      {c.available ? (
                        c.info.totalSeconds != null && (
                          <span className="text-muted-foreground ml-auto whitespace-nowrap tabular-nums">
                            {t('cfg.env.total', { time: f.dur(c.info.totalSeconds) })}
                          </span>
                        )
                      ) : (
                        <span className="text-muted-foreground ml-auto">{t('cfg.env.unavailable')}</span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          {!minimal && labels.length > 0 && (
            <tbody className="[&>tr:first-child>*]:pt-3 [&>tr:last-child>*]:pb-3">
              {labels.map((label) => (
                <tr key={label}>
                  <th scope="row" className="text-muted-foreground px-4 py-1 text-left align-top font-normal">
                    {label}
                  </th>
                  {cols.map((c) => {
                    const row = c.rows.find((r) => r.label === label);
                    return (
                      <td
                        key={c.info.env}
                        className={`border-border text-foreground border-l px-4 py-1 align-top ${chosen(c.on)}`}
                      >
                        {row && (
                          <div
                            className={`${row.wrap ? '' : 'truncate'} ${row.mono ? 'font-mono text-[13px]' : ''}`}
                            title={typeof row.node === 'string' ? row.node : undefined}
                          >
                            {row.node}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div>
      {select?.error && <p className="text-destructive text-sm">{select.error}</p>}
      {select?.hint && <p className="text-muted-foreground text-sm">{select.hint}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// algorithms-configuration (select + edit, read_only)

/** The algorithms of a run with the settings they ran with, nested groups dotted (W-14, W-41). */
export const algoItemsOfRun = (run: Run): AlgoItem[] =>
  run.algorithms.map((id) => {
    const info = run.algorithm_info.find((a) => a.id === id);
    const block = run.parameters[id];
    return {
      id,
      label: info?.label ?? algoLabel(run, id),
      reference: info?.reference ?? id === run.reference_algorithm,
      settings:
        block !== null && typeof block === 'object' && !Array.isArray(block)
          ? Object.entries(flatten(block as Record<string, unknown>))
          : [],
    };
  });

export interface AlgoItem {
  id: string;
  label: string;
  reference: boolean;
  /** Settings as shown on the card, in order (`tabu.mode` for nested ones). */
  settings: [string, unknown][];
}

type AlgorithmsConfigProps = { items: AlgoItem[]; defaultView?: View } & (
  | { mode: 'read_only' }
  | {
      mode: 'select';
      selected: string[];
      onToggle: (id: string, on: boolean) => void;
      onSelectAll: () => void;
      onClear: () => void;
      /** The settings form of one algorithm, shown in its card while it is edited (none: settings read only). */
      editor?: (id: string) => ReactNode;
      /** Number of settings changed from their defaults, and of settings with an error. */
      changed?: (id: string) => number;
      errors?: (id: string) => number;
      hint?: string;
      error?: string;
    }
);

type View = 'minimal' | 'advanced';

/** Display-mode selector: one icon button per mode (the name is its tooltip and accessible label). */
function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const { t } = useT();
  return (
    <div
      role="group"
      aria-label={t('cfg.algo.view')}
      className="border-border bg-muted inline-flex rounded-lg border p-0.5"
    >
      {(['minimal', 'advanced'] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          aria-label={t(v === 'minimal' ? 'cfg.algo.minimal' : 'cfg.algo.advanced')}
          title={t(v === 'minimal' ? 'cfg.algo.minimal' : 'cfg.algo.advanced')}
          onClick={() => onChange(v)}
          className="text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground inline-flex size-7 items-center justify-center rounded-md aria-pressed:shadow-xs"
        >
          <Icon name={v === 'minimal' ? 'view-minimal' : 'view-advanced'} size={16} />
        </button>
      ))}
    </div>
  );
}

function Stats({ settings }: { settings: [string, unknown][] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {settings.map(([k, v]) => (
        <li key={k} className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="text-muted-foreground font-mono text-[13px]">{k}</span>
          <span className="text-foreground text-sm font-semibold tabular-nums">{show(v)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Chips and checkboxes in Minimal view (the default), a bento of cards in Advanced view. */
export function AlgorithmsConfig(props: AlgorithmsConfigProps) {
  const { t } = useT();
  const [view, setView] = useState<View>(props.defaultView ?? 'minimal');
  const [editing, setEditing] = useState<string | null>(null);
  const select = props.mode === 'select' ? props : null;
  const isOn = (a: AlgoItem) => !select || a.reference || select.selected.includes(a.id);
  const count = select
    ? t('cfg.algo.selected', { n: props.items.filter(isOn).length, total: props.items.length })
    : t('cfg.algo.count', { n: props.items.length });

  const toggle = (a: AlgoItem, className = checkbox) =>
    select && (
      <input
        type="checkbox"
        className={className}
        checked={isOn(a)}
        disabled={a.reference}
        aria-label={a.label}
        onChange={(e) => select.onToggle(a.id, e.target.checked)}
      />
    );

  return (
    <div className="@container space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-muted-foreground text-sm">{count}</span>
        <span className="flex-1" />
        <ViewToggle view={view} onChange={setView} />
        {select && (
          <>
            <button type="button" className={ghost} onClick={select.onSelectAll}>
              {t('cfg.algo.selectAll')}
            </button>
            <button type="button" className={ghost} onClick={select.onClear}>
              {t('cfg.algo.clear')}
            </button>
          </>
        )}
      </div>
      {select?.hint && <p className="text-muted-foreground text-sm">{select.hint}</p>}
      {select?.error && <p className="text-destructive text-sm">{select.error}</p>}

      {view === 'minimal' ? (
        <ul className="flex flex-wrap gap-2">
          {props.items.map((a) => (
            <li key={a.id}>
              {select ? (
                <label
                  className={`inline-flex h-10 items-center gap-2.5 rounded-lg border px-3 ${isOn(a) ? 'border-border bg-card' : `border-border ${tileOff}`}`}
                >
                  {toggle(a)}
                  <AlgoChip id={a.id} />
                </label>
              ) : (
                <span className="border-border bg-card inline-flex h-10 items-center rounded-lg border px-2.5">
                  <AlgoChip id={a.id} />
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid [grid-auto-flow:dense] grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-4">
          {props.items.map((a) => {
            const on = isOn(a);
            const open = select?.editor !== undefined && on && editing === a.id;
            const changed = select?.changed?.(a.id) ?? 0;
            const errors = select?.errors?.(a.id) ?? 0;
            const span = open
              ? '@lg:col-span-2 @4xl:row-span-2'
              : a.settings.length >= 4
                ? '@lg:col-span-2'
                : '';
            return (
              <div
                key={a.id}
                data-algo={a.id}
                className={`flex min-w-0 flex-col gap-2.5 rounded-xl border p-4 ${span} ${select ? (on ? tileOn : `border-border ${tileOff}`) : card}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <AlgoChip id={a.id} />
                  {a.reference ? (
                    <span className="text-muted-foreground inline-flex items-center gap-2 text-sm">
                      {t(select ? 'cfg.algo.always' : 'cfg.algo.reference')}
                      {toggle(a)}
                    </span>
                  ) : (
                    toggle(a)
                  )}
                </div>
                <span className={`leading-snug ${on ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {a.label}
                </span>
                {open ? select?.editor?.(a.id) : <Stats settings={a.settings} />}
                {select?.editor && on && a.settings.length > 0 && (
                  <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                    <span className="text-muted-foreground text-sm">
                      {errors > 0 ? (
                        <span className="text-destructive">{t('cfg.algo.errors', { n: errors })}</span>
                      ) : changed > 0 ? (
                        t('cfg.algo.changed', { n: changed })
                      ) : null}
                    </span>
                    <button
                      type="button"
                      className={ghost}
                      aria-expanded={open}
                      aria-label={open ? undefined : t('cfg.algo.edit', { name: a.label })}
                      onClick={() => setEditing(open ? null : a.id)}
                    >
                      {t(open ? 'cfg.algo.done' : 'cfg.algo.editShort')}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** One algorithm setting in its card: name on the left, the field on the right, a slider under both when bounded. */
export function SettingRow({
  name,
  value,
  bounds,
  onChange,
  error,
  defaultValue,
  onReset,
}: {
  name: string;
  value: string;
  bounds?: Bounds;
  onChange: (v: string) => void;
  error?: string;
  /** Shown as a reset link while the value differs from it. */
  defaultValue: string;
  onReset: () => void;
}) {
  const { t } = useT();
  const id = useId();
  const changed = value !== defaultValue;
  const slider =
    bounds && Number.isFinite(bounds.min) && Number.isFinite(bounds.max) ? sliderRange(bounds) : null;
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_6rem] items-center gap-x-3 gap-y-1.5">
      <div className="flex min-w-0 items-center gap-2">
        <label htmlFor={id} className="text-muted-foreground truncate font-mono text-[13px]">
          {name}
        </label>
        {changed && (
          <button type="button" className="text-highlight shrink-0 text-sm hover:underline" onClick={onReset}>
            {t('cfg.algo.default', { v: defaultValue })}
          </button>
        )}
      </div>
      <input
        id={id}
        className={`${field} ${changed ? 'border-highlight shadow-[inset_0_0_0_1px_var(--color-highlight)]' : ''}`}
        inputMode={bounds?.integer ? 'numeric' : 'decimal'}
        value={value}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      />
      {slider && (
        <input
          type="range"
          aria-label={name}
          className="accent-primary col-span-full h-6 w-full min-w-0 cursor-pointer"
          min={slider.lo}
          max={slider.hi}
          step={slider.step}
          value={Math.min(slider.hi, Math.max(slider.lo, numOf(value, slider.lo)))}
          onChange={(e) => onChange(String(Number(Number(e.target.value).toPrecision(3))))}
        />
      )}
      {error && <span className="text-destructive col-span-full text-sm">{error}</span>}
    </div>
  );
}

/** A boolean setting in its card. */
export function SettingToggle({
  name,
  value,
  onChange,
}: {
  name: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="text-foreground inline-flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        className={checkbox}
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="font-mono text-[13px]">{name}</span>
    </label>
  );
}
