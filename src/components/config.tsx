import { Fragment, useId, useState, type ReactNode } from 'react';
import {
  FAMILIES,
  LIMITS,
  MAX_ITEMS,
  USE_CASES,
  VISIBLE_USE_CASE_IDS,
  type Environment,
  type Family,
  type RequestInstances,
  type UseCaseId,
  type UseCaseRule,
  type UseCaseRuleKey,
} from '@/api/types';
import { AlgoChip, FamilyChip } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { Simulation3dView } from '@/components/simulation-3d/simulation-3d-view';
import { flatten, show } from '@/data/normalize';
import type { Run } from '@/data/schema';
import { algoShort } from '@/domain/colors';
import { algoLabel } from '@/domain/selectors';
import type { Key } from '@/i18n/en';
import { useT, type Translate } from '@/i18n/useT';

/**
 * The three configuration components of a run (instances, environments, algorithms), shared by W-11 (edit and
 * select), W-14 (read_only and select) and W-95 (read_only). Environments and algorithms keep one layout in
 * every state: a value is a field in edit, text in read_only, and select adds a checkbox (or a radio button) in front.
 * Instances are edited with `InstanceConfig` and shown read only by `InstanceSummary` (ADR 0026), which W-11 also
 * shows above its submit button.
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
/** Items of a use case that sets its own range (ADR 0032): above LIMITS.maxItems and every account's cap. */
const USE_CASE_ITEMS: Bounds = { min: 1, max: MAX_ITEMS, integer: true };
/** The instance bounds while a use case is picked: its item range replaces the run and account caps on items. */
export const withUseCaseItems = (
  useCase: UseCaseId | null,
  bounds: Record<keyof RequestInstances, Bounds>,
): Record<keyof RequestInstances, Bounds> =>
  useCase && USE_CASES[useCase].rules.items
    ? { ...bounds, min_items: USE_CASE_ITEMS, max_items: USE_CASE_ITEMS }
    : bounds;

/** Slider bounds: an exclusive bound moves in by one step. */
function sliderRange({ min, max, integer, exclusiveMin, exclusiveMax }: Bounds) {
  const step = integer ? 1 : (max - min) / 100;
  return { step, lo: exclusiveMin ? min + step : min, hi: exclusiveMax ? max - step : max };
}

const numOf = (text: string | number, fallback: number) => {
  const n = typeof text === 'number' ? text : text.trim() === '' ? NaN : Number(text);
  return Number.isFinite(n) ? n : fallback;
};

/** The value of a strip cell, typed in place: no box, a dashed underline that turns solid on focus. */
const inlineInput =
  'h-9 w-full min-w-0 border-0 border-b border-dashed border-input bg-transparent p-0 text-xl font-semibold tracking-tight text-foreground tabular-nums focus-visible:border-solid focus-visible:border-foreground aria-[invalid=true]:border-destructive';
const field =
  'h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground tabular-nums aria-[invalid=true]:border-destructive';
const checkbox = 'accent-primary size-4 shrink-0';
const ghost =
  'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground';

// ---------------------------------------------------------------------------------------------------------------
// instance-configuration (edit) and its read-only summary (ADR 0026)

/** As typed (W-11) or stored (W-14); a run has one capacity rule of the two (ADR 0032). */
type InstanceValues = Omit<Record<keyof RequestInstances, string | number>, 'capacity_ratio'> & {
  capacity_ratio?: string | number;
  capacity_items?: number;
};
/** The correlation block as shown or typed (ratios as text in edit). */
export interface CorrelationValues {
  families: string[];
  weak_noise_ratio: string | number;
  strong_offset_ratio: string | number;
}
export type CorrelationKey = 'families' | 'weak_noise_ratio' | 'strong_offset_ratio';

/** The use-case rule of a setting; null = free within the run limits. */
export const ruleOf = (useCase: UseCaseId | null, key: UseCaseRuleKey): UseCaseRule | null =>
  (useCase && USE_CASES[useCase].rules[key]) || null;
export const isFixed = (r: UseCaseRule | null): r is { value: number } => r !== null && 'value' in r;
const isRange = (r: UseCaseRule | null): r is { min: number; max: number } => r !== null && 'min' in r;
const pctOf = (v: number, b: { min: number; max: number }) =>
  Math.min(100, Math.max(0, ((v - b.min) / (b.max - b.min)) * 100));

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
  /** Spans the row of the two-column strip (the last of three cells). */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`bg-card flex min-w-0 flex-col gap-1.5 px-4 pt-3 pb-3.5 ${wide ? '@2xs:col-span-2 @3xl:col-span-1' : ''}`}
    >
      {/* One line: a caption that changes with the use case must not push the cell taller. */}
      <div className="flex min-w-0 items-baseline justify-between gap-x-2 text-sm">
        {htmlFor ? (
          <label htmlFor={htmlFor} title={title} className="text-foreground font-medium whitespace-nowrap">
            {label}
          </label>
        ) : (
          <span title={title} className="text-foreground font-medium whitespace-nowrap">
            {label}
          </span>
        )}
        <span className="text-muted-foreground min-w-0 truncate tabular-nums">{caption}</span>
      </div>
      {children}
      {error && <span className="text-destructive text-sm">{error}</span>}
    </div>
  );
}

/** A value the use case fixes: text with a lock, as tall as an editable cell (value row and slider row). */
function FixedValue({ text }: { text: string }) {
  const { t } = useT();
  return (
    <>
      <span className="text-foreground flex h-9 items-center gap-2 text-xl font-semibold tracking-tight tabular-nums">
        <span className="text-muted-foreground">
          <Icon name="lock" size={16} />
        </span>
        {text}
        <span className="sr-only">{t('cfg.uc.fixedBy')}</span>
      </span>
      <span aria-hidden="true" className="h-6" />
    </>
  );
}

/** A slider runs over the range its use case suggests (inclusive, inside the run limits), else over the run limits. */
/** The slider's range: the use case's band inside the field's bounds (an account may cap them, ADR 0028). */
const sliderBounds = (b: Bounds, rule: UseCaseRule | null): Bounds =>
  isRange(rule) ? { min: Math.max(b.min, rule.min), max: Math.min(b.max, rule.max), integer: b.integer } : b;

/** One capped number: the value typed in place and a slider on the same text value. */
function EditCell({
  name,
  label,
  caption,
  value,
  bounds,
  rule,
  onChange,
  error,
  wide,
  extra,
}: {
  name: string;
  label: string;
  caption: string;
  value: string;
  bounds: Bounds;
  rule: UseCaseRule | null;
  onChange: (v: string) => void;
  error?: string;
  wide?: boolean;
  /** Below the value (the capacity line under the capacity ratio). */
  extra?: ReactNode;
}) {
  const id = useId();
  const { step, lo, hi } = sliderRange(sliderBounds(bounds, rule));
  const thumb = Math.min(hi, Math.max(lo, numOf(value, lo)));
  const cell = { label, caption, title: name, error, wide };
  if (isFixed(rule))
    return (
      <StripCell {...cell}>
        <FixedValue text={value} />
        {extra}
      </StripCell>
    );
  return (
    <StripCell {...cell} htmlFor={id}>
      <input
        id={id}
        className={inlineInput}
        inputMode={bounds.integer ? 'numeric' : 'decimal'}
        value={value}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="relative h-6 min-w-0">
        <input
          type="range"
          aria-label={name}
          className="accent-primary h-6 w-full min-w-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          min={lo}
          max={hi}
          step={step}
          value={thumb}
          onChange={(e) => onChange(String(Number(Number(e.target.value).toPrecision(3))))}
        />
      </div>
      {extra}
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
  rule,
  onMin,
  onMax,
  error,
  bounds = ITEMS,
}: {
  label: string;
  caption: string;
  min: string;
  max: string;
  rule: UseCaseRule | null;
  onMin: (v: string) => void;
  onMax: (v: string) => void;
  error?: string;
  bounds?: Bounds;
}) {
  const { t } = useT();
  const { min: lo, max: hi } = sliderBounds(bounds, rule);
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

/** Which ratio of the correlation block each family uses; uncorrelated items use none. */
const FAMILY_RATIO: Partial<Record<Family, 'weak_noise_ratio' | 'strong_offset_ratio'>> = {
  weakly_correlated: 'weak_noise_ratio',
  strongly_correlated: 'strong_offset_ratio',
};

/**
 * The families as compact tiles in the generator's order: a checkbox, the chip, the name, and the ratio that shapes
 * the weakly and strongly correlated ones (a field while the family is on, text while it is off). Where a use case
 * fixes the families, its own stay on and locked, and the others are unavailable, with the reason below.
 * shortcut: the form keeps the generator's order (the benchmarks accept any order); a reorder control is the upgrade
 * if a run ever needs another rotation.
 */
function FamilyTiles({
  value,
  useCase,
  rule,
  caption,
  errors,
  onChange,
}: {
  value: CorrelationValues;
  useCase: UseCaseId | null;
  rule: (key: UseCaseRuleKey) => UseCaseRule | null;
  caption: (rule: UseCaseRule | null, b: Bounds) => string;
  errors?: InstanceConfigProps['errors'];
  onChange: (v: CorrelationValues) => void;
}) {
  const { t, family } = useT();
  const id = useId();
  const only = useCase ? USE_CASES[useCase].families : undefined;
  return (
    <div className="border-border space-y-2.5 border-t px-4 pt-3 pb-4">
      <div className="flex min-w-0 items-baseline justify-between gap-x-2 text-sm">
        <span id={id} title="correlation.families" className="text-foreground font-medium">
          {t('cfg.inst.families')}
        </span>
        <span className="text-muted-foreground min-w-0 truncate">
          {only ? t('cfg.uc.fixed') : t('cfg.inst.familiesCaption')}
        </span>
      </div>
      <div role="group" aria-labelledby={id} className="grid grid-cols-1 gap-2 @3xl:grid-cols-3">
        {FAMILIES.map((fam) => {
          const on = value.families.includes(fam);
          const unavailable = !!only && !only.includes(fam);
          const ratio = FAMILY_RATIO[fam];
          const ratioRule = ratio ? rule(ratio) : null;
          const label = ratio && t(ratio === 'weak_noise_ratio' ? 'cfg.fam.noise' : 'cfg.fam.offset');
          const surface = on
            ? 'border-foreground bg-accent ring-foreground ring-1'
            : unavailable
              ? 'border-border border-dashed'
              : 'border-border hover:border-muted-foreground';
          return (
            <div
              key={fam}
              data-family={fam}
              className={`flex min-h-13 min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-xl border px-3 py-1.5 text-sm ${surface}`}
            >
              {/* The name keeps its contrast when unavailable: the checkbox, the dashes and the reason say it. */}
              <label
                className={`flex min-h-9 items-center gap-2 font-medium ${unavailable ? 'text-muted-foreground' : 'text-foreground'} ${only ? '' : 'cursor-pointer'}`}
              >
                <input
                  type="checkbox"
                  className={checkbox}
                  checked={on}
                  disabled={!!only}
                  aria-invalid={!!errors?.families}
                  aria-describedby={unavailable ? `${id}-why` : undefined}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      families: FAMILIES.filter((f) =>
                        f === fam ? e.target.checked : value.families.includes(f),
                      ),
                    })
                  }
                />
                {/* The short code is a visual cue; the name that follows is what a screen reader reads. */}
                <span aria-hidden="true">
                  <FamilyChip id={fam} />
                </span>
                {family(fam)}
                {only && on && (
                  <span className="text-muted-foreground">
                    <Icon name="lock" size={14} />
                    <span className="sr-only">{t('cfg.uc.fixedBy')}</span>
                  </span>
                )}
              </label>
              {!ratio ? (
                <span className="text-muted-foreground">{t('cfg.fam.noRatio')}</span>
              ) : on && !isFixed(ratioRule) ? (
                <label
                  title={`correlation.${ratio} · ${caption(ratioRule, CORRELATION_RATIO)}`}
                  className="text-muted-foreground flex items-center gap-2"
                >
                  {label}
                  <input
                    className="border-input bg-background text-foreground aria-[invalid=true]:border-destructive h-8 w-16 rounded-md border px-2 text-right tabular-nums"
                    inputMode="decimal"
                    value={String(value[ratio])}
                    aria-invalid={!!errors?.[ratio]}
                    aria-describedby={errors?.[ratio] ? `${id}-${ratio}` : undefined}
                    onChange={(e) => onChange({ ...value, [ratio]: e.target.value })}
                  />
                </label>
              ) : (
                <span className="text-muted-foreground tabular-nums">
                  {label} {String(value[ratio])}
                </span>
              )}
              {ratio && errors?.[ratio] && (
                <span id={`${id}-${ratio}`} className="text-destructive w-full pb-1">
                  {errors[ratio]}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {only && (
        <p id={`${id}-why`} className="text-muted-foreground text-sm">
          {t('cfg.fam.only', { name: ucLabel(t, useCase), families: only.map(family).join(', ') })}
        </p>
      )}
      {errors?.families && <p className="text-destructive text-sm">{errors.families}</p>}
    </div>
  );
}

const ucLabel = (t: Translate, id: UseCaseId | null) => t((id ? `uc.${id}.label` : 'uc.custom.label') as Key);
const ucDesc = (t: Translate, id: UseCaseId | null) => t((id ? `uc.${id}.desc` : 'uc.custom.desc') as Key);
const ucKey = (id: UseCaseId | null, part: 'tagline' | 'unit') => `uc.${id ?? 'custom'}.${part}` as Key;

/** One weight unit of a use case's story, in the capacity line's unit (100 kg in t; cm in m). */
const UNIT: Record<UseCaseId, { size: number; suffix: string }> = {
  cargo_loading: { size: 0.1, suffix: ' t' },
  cutting_stock: { size: 0.01, suffix: ' m' },
};

/**
 * Expected knapsack capacity of one simulation, for the fewest and the most items: ratio × items × mean weight, or
 * with `capacity_items` that many items × mean weight for any item count (ADR 0032). The generator draws weights
 * uniformly from 1 to the max coefficient, so the mean weight is (1 + max) / 2; a drawn instance lands near, not on,
 * this value. null while a value is not a number yet.
 */
export function capacityRange(v: InstanceValues): { lo: number; hi: number } | null {
  const [min, max, coef] = [v.min_items, v.max_items, v.max_coefficient].map(numberOrNull);
  if (coef === null) return null;
  const mean = (1 + coef) / 2;
  if (v.capacity_items !== undefined) return { lo: v.capacity_items * mean, hi: v.capacity_items * mean };
  const ratio = v.capacity_ratio === undefined ? null : numberOrNull(v.capacity_ratio);
  if (ratio === null || min === null || max === null) return null;
  return { lo: ratio * min * mean, hi: ratio * max * mean };
}

/** "Capacity ≈ 5 to 25.1 t" under the capacity cell, in the use case's unit (tonnes, metres) or without one. */
function CapacityLine({ values, useCase }: { values: InstanceValues; useCase: UseCaseId | null }) {
  const { t, f } = useT();
  const range = capacityRange(values);
  const unit = useCase ? UNIT[useCase] : null;
  // The unit comes once, after the range.
  const suffix = unit?.suffix ?? '';
  const text = (x: number) => (unit ? f.num(x * unit.size, 1) : f.int(Math.round(x)));
  const value =
    range &&
    (range.lo === range.hi
      ? t('cfg.capacity.one', { value: text(range.lo) })
      : t('cfg.capacity.value', { lo: text(range.lo), hi: text(range.hi) }));
  return (
    <>
      <p className="bg-muted text-foreground mt-1 flex items-center gap-2 rounded-md px-2.5 py-2 text-sm">
        <span className="text-muted-foreground">
          <Icon name="scale" size={16} />
        </span>
        <span className="text-muted-foreground">{t('cfg.capacity')}</span>
        <strong className="font-semibold tabular-nums">{value ? `${value}${suffix}` : '–'}</strong>
      </p>
      <p className="text-muted-foreground text-sm">
        {values.capacity_items === undefined
          ? t('cfg.capacity.hint')
          : t('cfg.capacity.hintShip', { n: f.int(values.capacity_items) })}
      </p>
    </>
  );
}

/**
 * The use cases as radio cards (icon, name, one line, unit and families), the chosen one's story below, and a status
 * line saying what a switch did (the change lands in many cells at once). The story keeps its height, so switching
 * never moves the blocks below. Hidden use cases (`VISIBLE_USE_CASE_IDS`) get no card.
 */
function UseCaseField({
  value,
  onChange,
}: {
  value: UseCaseId | null;
  onChange: (id: UseCaseId | null) => void;
}) {
  const { t } = useT();
  const name = useId();
  const [notice, setNotice] = useState('');
  const options: (UseCaseId | null)[] = [...VISIBLE_USE_CASE_IDS, null];
  const pick = (id: UseCaseId | null) => {
    onChange(id);
    if (!id) return setNotice(t('cfg.uc.noticeCustom'));
    const rules = Object.values(USE_CASES[id].rules);
    const fixed = rules.filter((r) => 'value' in r).length + (USE_CASES[id].families ? 1 : 0);
    const ranged = rules.filter((r) => 'min' in r).length;
    setNotice(t('cfg.uc.notice', { name: ucLabel(t, id), fixed, ranged }));
  };
  return (
    <fieldset className="min-w-0 space-y-2.5">
      <legend className="text-foreground mb-2.5 text-sm font-semibold">{t('cfg.uc.label')}</legend>
      <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
        {options.map((id) => {
          const on = id === value;
          const families = id ? USE_CASES[id].families : undefined;
          return (
            <label
              key={id ?? 'custom'}
              className={`has-focus-visible:outline-ring relative flex min-w-0 cursor-pointer gap-3 rounded-xl border p-3.5 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 motion-reduce:transition-none ${on ? 'border-foreground bg-card ring-foreground shadow-sm ring-1' : 'border-border bg-muted/40 hover:border-muted-foreground'}`}
            >
              <input type="radio" name={name} className="sr-only" checked={on} onChange={() => pick(id)} />
              <span
                aria-hidden="true"
                className={`grid size-11 shrink-0 place-items-center rounded-lg ${on ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground'}`}
              >
                <Icon name={id ? 'cargo' : 'sliders'} size={24} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-foreground text-base font-semibold tracking-tight">
                    {ucLabel(t, id)}
                  </span>
                  {on && <Icon name="check" size={18} />}
                </span>
                <span className="text-muted-foreground text-sm">{t(ucKey(id, 'tagline'))}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="bg-muted text-foreground inline-flex h-6 items-center rounded-md px-2 text-sm">
                    {t(ucKey(id, 'unit'))}
                  </span>
                  {families?.map((f) => (
                    <FamilyChip key={f} id={f} />
                  ))}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {/* Every story sits in one grid cell, the others invisible: the box keeps the longest one's height. */}
      <p className="text-muted-foreground grid max-w-[72ch] text-sm">
        {options.map((id) => (
          <span key={id ?? 'custom'} className={`[grid-area:1/1] ${id === value ? '' : 'invisible'}`}>
            {ucDesc(t, id)}
          </span>
        ))}
      </p>
      <p role="status" className="text-info flex min-h-5 items-center gap-1.5 text-sm">
        {notice && (
          <>
            <Icon name="info" size={16} />
            {notice}
          </>
        )}
      </p>
    </fieldset>
  );
}

type InstanceConfigProps = {
  values: InstanceValues;
  correlation: CorrelationValues;
  useCase: UseCaseId | null;
  onUseCase: (id: UseCaseId | null) => void;
  onChange: (key: keyof RequestInstances, value: string) => void;
  onCorrelation: (value: CorrelationValues) => void;
  errors?: Partial<Record<keyof RequestInstances | CorrelationKey, string>>;
  /** Tighter bounds than `INSTANCE_BOUNDS` (the account's caps, ADR 0028). */
  bounds?: Record<keyof RequestInstances, Bounds>;
};

/** A titled block of setting cells (Run, Each simulation). */
function SettingsBlock({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-border overflow-hidden rounded-xl border">
      <div className="border-border bg-muted/40 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b px-4 py-2.5">
        <h4 id={id} className="text-foreground text-sm font-semibold">
          {title}
        </h4>
        {hint && <span className="text-muted-foreground text-sm">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

/**
 * The generator settings (the seed is the server's, see W-11), led by the use case: a Run block (how many
 * simulations) and an Each simulation block (items, max coefficient, capacity ratio with the capacity it gives, and
 * the families with the ratio each one uses).
 */
export function InstanceConfig(props: InstanceConfigProps) {
  const { t, f } = useT();
  const { values, useCase, errors } = props;
  const B = withUseCaseItems(useCase, props.bounds ?? INSTANCE_BOUNDS);
  const caption = (rule: UseCaseRule | null, b: Bounds) => {
    const r = sliderBounds(b, rule);
    return isFixed(rule) ? t('cfg.uc.fixed') : t('cfg.range', { min: f.num(r.min), max: f.num(r.max) });
  };
  const rule = (key: UseCaseRuleKey) => ruleOf(useCase, key);
  // The scene shows the waiting containers, so cargo sets how many there are right under it (backlog T9).
  const underScene = useCase === 'cargo_loading';
  // ADR 0032: a use case that fixes the ship's capacity in items shows it in place of the capacity ratio.
  const ship = rule('capacity_items');
  const capacityValues = isFixed(ship) ? { ...values, capacity_items: ship.value } : values;
  const items = (
    <ItemsCell
      label={t('cfg.inst.items')}
      caption={caption(rule('items'), B.max_items)}
      bounds={B.max_items}
      min={String(values.min_items)}
      max={String(values.max_items)}
      rule={rule('items')}
      error={errors?.min_items ?? errors?.max_items}
      onMin={(v) => props.onChange('min_items', v)}
      onMax={(v) => props.onChange('max_items', v)}
    />
  );
  return (
    <div className="@container space-y-4">
      <UseCaseField value={useCase} onChange={props.onUseCase} />
      <SettingsBlock title={t('cfg.block.run')}>
        <div className="bg-border grid grid-cols-1 gap-px @xl:grid-cols-[1fr_2fr]">
          <EditCell
            name="count"
            label={t('cfg.inst.count')}
            caption={caption(rule('count'), B.count)}
            value={String(values.count)}
            bounds={B.count}
            rule={rule('count')}
            error={errors?.count}
            onChange={(v) => props.onChange('count', v)}
          />
          <p className="bg-card text-muted-foreground flex items-center px-4 py-3 text-sm">
            {t('cfg.block.runHint')}
          </p>
        </div>
      </SettingsBlock>
      <SettingsBlock title={t('cfg.block.sim')} hint={t('cfg.block.simHint')}>
        <div
          className={`bg-border grid grid-cols-1 gap-px @2xs:grid-cols-2 ${underScene ? '' : '@3xl:grid-cols-[1.5fr_1fr_1.2fr]'}`}
        >
          {!underScene && items}
          <EditCell
            name="max_coefficient"
            label={t('cfg.inst.maxCoef')}
            caption={caption(rule('max_coefficient'), B.max_coefficient)}
            value={String(values.max_coefficient)}
            bounds={B.max_coefficient}
            rule={rule('max_coefficient')}
            error={errors?.max_coefficient}
            onChange={(v) => props.onChange('max_coefficient', v)}
          />
          {isFixed(ship) ? (
            <EditCell
              wide={!underScene}
              name="capacity_items"
              label={t('cfg.inst.ship')}
              caption={t('cfg.uc.fixed')}
              value={t('cfg.inst.shipValue', { n: f.int(ship.value) })}
              bounds={USE_CASE_ITEMS}
              rule={ship}
              onChange={() => undefined}
              extra={<CapacityLine values={capacityValues} useCase={useCase} />}
            />
          ) : (
            <EditCell
              wide
              name="capacity_ratio"
              label={t('cfg.inst.ratio')}
              caption={caption(rule('capacity_ratio'), B.capacity_ratio)}
              value={String(values.capacity_ratio)}
              bounds={B.capacity_ratio}
              rule={rule('capacity_ratio')}
              error={errors?.capacity_ratio}
              onChange={(v) => props.onChange('capacity_ratio', v)}
              extra={<CapacityLine values={values} useCase={useCase} />}
            />
          )}
        </div>
        <FamilyTiles
          value={props.correlation}
          useCase={useCase}
          rule={rule}
          caption={caption}
          errors={errors}
          onChange={props.onCorrelation}
        />
      </SettingsBlock>
      <Simulation3dView useCase={useCase} maxItems={numberOrNull(values.max_items)} />
      {underScene && <div className="border-border overflow-hidden rounded-xl border">{items}</div>}
    </div>
  );
}

/** A number as typed or stored; null when it is not one yet (an empty or half-typed field). */
const numberOrNull = (v: string | number): number | null => {
  const n = typeof v === 'number' ? v : v.trim() === '' ? NaN : Number(v);
  return Number.isFinite(n) ? n : null;
};

/** One value (or the item range) on the run limits, inside the band its use case allows. */
function RangeScale({
  values,
  bounds,
  rule,
}: {
  values: (number | null)[];
  bounds: { min: number; max: number };
  rule: UseCaseRule | null;
}) {
  const marks = values.filter((v): v is number => v !== null).map((v) => pctOf(v, bounds));
  return (
    <div aria-hidden="true" className="relative h-3.5">
      <span className="bg-input absolute inset-x-0 top-[7px] h-px" />
      {isRange(rule) && (
        <span
          className="bg-highlight/20 ring-highlight/55 absolute top-[3px] h-[9px] rounded-[3px] ring-1 ring-inset"
          style={{
            left: `${pctOf(rule.min, bounds)}%`,
            width: `${pctOf(rule.max, bounds) - pctOf(rule.min, bounds)}%`,
          }}
        />
      )}
      {marks.length === 2 && (
        <span
          className="bg-foreground absolute top-1.5 h-[3px]"
          style={{ left: `${marks[0]}%`, width: `${marks[1] - marks[0]}%` }}
        />
      )}
      {marks.map((m, i) => (
        <span
          key={i}
          className="bg-foreground absolute top-0 h-[15px] w-[3px] -translate-x-1/2 rounded-sm"
          style={{ left: `${m}%` }}
        />
      ))}
    </div>
  );
}

/**
 * The instance settings read at a glance (W-11 above the start button, W-14 and the W-10 details read only): the use
 * case and the families, then each value on its run-limit scale inside the band the use case allows, with a lock on
 * what it fixes. The ends of the scales are for screen readers only. `floor` leaves room for a button that sits on the
 * bottom border.
 */
export function InstanceSummary({
  useCase,
  values,
  correlation,
  floor = false,
}: {
  useCase: UseCaseId | null;
  values: InstanceValues;
  correlation: CorrelationValues;
  floor?: boolean;
}) {
  const { t, f } = useT();
  const B = withUseCaseItems(useCase, INSTANCE_BOUNDS);
  const show = (n: number | null, b: Bounds) => (n === null ? '–' : b.integer ? f.int(n) : f.num(n, 3));
  const cell = (key: UseCaseRuleKey, label: string, b: Bounds, raw: (string | number | undefined)[]) => {
    const nums = raw.map((v) => (v === undefined ? null : numberOrNull(v)));
    const text = nums.map((n) => show(n, b)).join(` ${t('cfg.to')} `);
    return { key, label, b, nums, text, rule: ruleOf(useCase, key) };
  };
  // The ship's capacity in items: stored in the run, or fixed by the use case in W-11 (ADR 0032).
  const ship = ruleOf(useCase, 'capacity_items');
  const shipItems = values.capacity_items ?? (isFixed(ship) ? ship.value : undefined);
  const cells = [
    cell('count', t('cfg.inst.count'), B.count, [values.count]),
    cell('items', t('cfg.inst.items'), B.max_items, [values.min_items, values.max_items]),
    cell('max_coefficient', t('cfg.inst.maxCoef'), B.max_coefficient, [values.max_coefficient]),
    shipItems === undefined
      ? cell('capacity_ratio', t('cfg.inst.ratio'), B.capacity_ratio, [values.capacity_ratio])
      : cell('capacity_items', t('cfg.inst.ship'), USE_CASE_ITEMS, [shipItems]),
    cell('weak_noise_ratio', t('cfg.inst.weak'), CORRELATION_RATIO, [correlation.weak_noise_ratio]),
    cell('strong_offset_ratio', t('cfg.inst.strong'), CORRELATION_RATIO, [correlation.strong_offset_ratio]),
  ];
  const famFixed = !!useCase && !!USE_CASES[useCase].families;
  const lock = (
    <span className="text-muted-foreground">
      <Icon name="lock" size={14} />
      <span className="sr-only">{t('cfg.uc.fixedBy')}</span>
    </span>
  );
  return (
    <section
      aria-label={t('cfg.uc.summary')}
      className="border-border bg-card @container overflow-hidden rounded-xl border"
    >
      <div className="border-border flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2">
        <span className="text-muted-foreground text-sm">{t('cfg.uc.label')}</span>
        <h4 className="text-foreground text-sm font-semibold">{ucLabel(t, useCase)}</h4>
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground text-sm">{t('cfg.inst.families')}</span>
          {famFixed && lock}
          {correlation.families.map((id) => (
            <FamilyChip key={id} id={id} />
          ))}
        </span>
      </div>
      <dl className="bg-border grid grid-cols-1 gap-px @md:grid-cols-2 @3xl:grid-cols-3 @7xl:grid-cols-6">
        {cells.map((c) => (
          <div key={c.key} className="bg-card flex min-w-0 flex-col gap-1 px-4 py-1.5">
            <div className="flex min-w-0 items-baseline justify-between gap-2">
              <dt className="text-muted-foreground text-sm">{c.label}</dt>
              <dd className="text-foreground inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap tabular-nums">
                {isFixed(c.rule) && lock}
                {c.text}
                <span className="sr-only">
                  {t('cfg.range.sr', { min: f.num(c.b.min), max: f.num(c.b.max) })}
                </span>
              </dd>
            </div>
            <RangeScale values={c.nums} bounds={c.b} rule={c.rule} />
          </div>
        ))}
      </dl>
      {floor && <div aria-hidden="true" className="h-7" />}
    </section>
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
  /** Set on the row a select mode can turn into a control. */
  id?: 'computer';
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
            ? [{ id: 'computer' as const, label: t('cfg.env.computer'), node: e.computer, mono: true }]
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
      /** Worker computer per environment (ADR 0029): a dropdown in the Computer row in place of the catalog's text. */
      computers?: {
        options: { value: string; label: string }[];
        value: Partial<Record<Environment, string>>;
        onChange: (env: Environment, value: string) => void;
      };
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
  // Collapsed, the table shrinks to its header row: tighter cells, smaller names, only as wide as its content.
  const pad = minimal ? 'px-3 py-2' : 'px-4 py-3';
  const computers = select?.computers;
  return (
    <div className="space-y-2">
      <div className={`border-border overflow-x-auto rounded-xl border ${minimal ? 'w-fit max-w-full' : ''}`}>
        <table
          className={`border-collapse text-sm ${minimal ? 'w-auto' : 'w-full min-w-[32rem] table-fixed'}`}
        >
          <colgroup>
            <col className={minimal ? '' : 'w-40'} />
            {cols.map((c) => (
              <col key={c.info.env} />
            ))}
          </colgroup>
          <thead>
            <tr className={minimal ? '' : 'border-border border-b'}>
              <th scope="col" className={`${pad} text-left font-normal`}>
                {/* The column label is the display-mode switch: a disclosure for the attribute rows. */}
                <button
                  type="button"
                  aria-expanded={!minimal}
                  title={t(minimal ? 'cfg.env.show' : 'cfg.env.hide')}
                  onClick={() => setView(minimal ? 'advanced' : 'minimal')}
                  className={`inline-flex w-full items-center justify-between gap-2 rounded-md pr-2 pl-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 ${
                    minimal
                      ? 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground h-7 shadow-[inset_0_0_0_1px_var(--color-accent)]'
                      : 'bg-accent text-foreground h-8'
                  }`}
                >
                  {t('cfg.env.column')}
                  <Icon name={minimal ? 'chevron-down' : 'chevron-up'} size={16} />
                </button>
              </th>
              {cols.map((c) => {
                const logo = c.logo && (
                  <svg
                    viewBox="0 0 24 24"
                    role="img"
                    aria-label={t('cfg.env.logo', { name: c.logo.name })}
                    className={`${minimal ? 'size-[18px]' : 'size-[22px]'} shrink-0`}
                  >
                    <path fill={c.logo.color} d={c.logo.path} />
                  </svg>
                );
                const names = (
                  <>
                    {logo}
                    <span className={`text-foreground font-semibold ${minimal ? 'text-sm' : 'text-base'}`}>
                      {c.name}
                    </span>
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
                    className={`border-border border-l ${pad} text-left font-normal ${select && c.on ? 'bg-accent shadow-[inset_0_-2px_0_var(--color-primary)]' : ''}`}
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
                        {row?.id === 'computer' && computers && c.available ? (
                          <select
                            aria-label={t('cfg.env.computerOf', { name: c.name })}
                            className="border-input bg-background text-foreground w-full max-w-72 min-w-0 rounded-md border px-2 py-1 font-mono text-[13px]"
                            value={computers.value[c.info.env] ?? computers.options[0]?.value}
                            onChange={(ev) => computers.onChange(c.info.env, ev.target.value)}
                          >
                            {computers.options.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          row && (
                            <div
                              className={`${row.wrap ? '' : 'truncate'} ${row.mono ? 'font-mono text-[13px]' : ''}`}
                              title={typeof row.node === 'string' ? row.node : undefined}
                            >
                              {row.node}
                            </div>
                          )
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

/** The algorithms of a run with the settings they ran with, nested groups dotted (W-14). */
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

/**
 * The layout of EnvironmentsConfig turned a quarter (a run has up to a dozen algorithms, too many for columns): one
 * row per algorithm, the first header cell is the display switch. Collapsed: chip and name, only as wide as its
 * content; expanded: the settings, and an Edit button per row when a form is given (it opens under the row).
 */
export function AlgorithmsConfig(props: AlgorithmsConfigProps) {
  const { t } = useT();
  const [view, setView] = useState<View>(props.defaultView ?? 'minimal');
  const [editing, setEditing] = useState<string | null>(null);
  const select = props.mode === 'select' ? props : null;
  const isOn = (a: AlgoItem) => !select || a.reference || select.selected.includes(a.id);
  const count = select
    ? t('cfg.algo.selected', { n: props.items.filter(isOn).length, total: props.items.length })
    : t('cfg.algo.count', { n: props.items.length });
  const minimal = view === 'minimal';
  const editable = !minimal && !!select?.editor;
  const span = 2 + (minimal ? 0 : 1) + (editable ? 1 : 0);
  const pad = minimal ? 'px-3 py-2' : 'px-4 py-3';
  const cell = minimal ? 'px-3 py-1.5' : 'px-4 py-2';

  return (
    <div className="space-y-2">
      <div className={`border-border overflow-x-auto rounded-xl border ${minimal ? 'w-fit max-w-full' : ''}`}>
        <table
          className={`border-collapse text-sm ${minimal ? 'w-auto' : 'w-full min-w-[40rem] table-fixed'}`}
        >
          <colgroup>
            <col className={minimal ? '' : 'w-40'} />
            <col className={minimal ? '' : 'w-72'} />
            {!minimal && <col />}
            {editable && <col className="w-48" />}
          </colgroup>
          <thead>
            <tr className="border-border border-b">
              <th scope="col" className={`${pad} text-left font-normal`}>
                {/* The column label is the display-mode switch: a disclosure for the settings. */}
                <button
                  type="button"
                  aria-expanded={!minimal}
                  title={t(minimal ? 'cfg.env.show' : 'cfg.env.hide')}
                  onClick={() => setView(minimal ? 'advanced' : 'minimal')}
                  className={`inline-flex w-full items-center justify-between gap-2 rounded-md pr-2 pl-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 ${
                    minimal
                      ? 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground h-7 shadow-[inset_0_0_0_1px_var(--color-accent)]'
                      : 'bg-accent text-foreground h-8'
                  }`}
                >
                  {t('cfg.algo.column')}
                  <Icon name={minimal ? 'chevron-down' : 'chevron-up'} size={16} />
                </button>
              </th>
              <th
                scope="col"
                colSpan={span - 1}
                className={`border-border border-l ${pad} text-left font-normal`}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-muted-foreground whitespace-nowrap">{count}</span>
                  {select && (
                    <span className="ml-auto inline-flex gap-1">
                      <button type="button" className={ghost} onClick={select.onSelectAll}>
                        {t('cfg.algo.selectAll')}
                      </button>
                      <button type="button" className={ghost} onClick={select.onClear}>
                        {t('cfg.algo.clear')}
                      </button>
                    </span>
                  )}
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {props.items.map((a) => {
              const on = isOn(a);
              const open = editable && on && editing === a.id;
              const changed = select?.changed?.(a.id) ?? 0;
              const errors = select?.errors?.(a.id) ?? 0;
              const tint = select && on ? 'bg-muted' : '';
              const chip = select ? (
                <label className="inline-flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    className={checkbox}
                    checked={on}
                    disabled={a.reference}
                    aria-label={a.label}
                    onChange={(e) => select.onToggle(a.id, e.target.checked)}
                  />
                  <AlgoChip id={a.id} />
                </label>
              ) : (
                <AlgoChip id={a.id} />
              );
              return (
                <Fragment key={a.id}>
                  <tr data-algo={a.id}>
                    <th
                      scope="row"
                      className={`${cell} text-left align-top font-normal whitespace-nowrap ${select && on ? 'bg-accent shadow-[inset_2px_0_0_var(--color-primary)]' : ''}`}
                    >
                      {chip}
                    </th>
                    <td
                      className={`border-border border-l ${cell} align-top leading-snug ${tint} ${on ? 'text-foreground' : 'text-muted-foreground'}`}
                    >
                      {a.label}
                      {a.reference && (
                        // Its own line when expanded, so the narrower name column does not break the name.
                        <span className={`text-muted-foreground whitespace-nowrap ${minimal ? '' : 'block'}`}>
                          {minimal && ' · '}
                          {t(select ? 'cfg.algo.always' : 'cfg.algo.reference')}
                        </span>
                      )}
                    </td>
                    {!minimal && (
                      <td className={`border-border border-l ${cell} align-top ${tint}`}>
                        <Stats settings={a.settings} />
                      </td>
                    )}
                    {editable && (
                      <td className={`border-border border-l ${cell} align-top ${tint}`}>
                        {on && a.settings.length > 0 && (
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-muted-foreground text-sm">
                              {errors > 0 ? (
                                <span className="text-destructive">
                                  {t('cfg.algo.errors', { n: errors })}
                                </span>
                              ) : changed > 0 ? (
                                t('cfg.algo.changed', { n: changed })
                              ) : null}
                            </span>
                            <button
                              type="button"
                              className={`${ghost} -my-1.5`}
                              aria-expanded={open}
                              aria-label={open ? undefined : t('cfg.algo.edit', { name: a.label })}
                              onClick={() => setEditing(open ? null : a.id)}
                            >
                              {t(open ? 'cfg.algo.done' : 'cfg.algo.editShort')}
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                  {open && (
                    <tr>
                      <td colSpan={span} className="bg-card px-4 py-3">
                        {select?.editor?.(a.id)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {select?.error && <p className="text-destructive text-sm">{select.error}</p>}
      {select?.hint && <p className="text-muted-foreground text-sm">{select.hint}</p>}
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
