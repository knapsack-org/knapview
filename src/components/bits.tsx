'use client';

import { Fragment, type ReactNode } from 'react';
import { show } from '@/data/normalize';
import { algoInk, algoShort, CHIP_BG, familyInk, familyShort } from '@/domain/colors';
import { algoLabel } from '@/domain/selectors';
import { useT } from '@/i18n/useT';
import { Link, ROUTES } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';

/** Short name in its entity's colour on the shared chip background (algorithms, instance families). */
function Chip({ text, color, title }: { text: string; color: string; title: string }) {
  return (
    <span
      data-chip=""
      title={title}
      className="inline-flex h-6 items-center rounded-sm px-1.5 align-middle text-sm leading-none font-medium whitespace-nowrap"
      style={{ color, background: CHIP_BG }}
    >
      {text}
    </span>
  );
}

/** Every mention of an algorithm; the tooltip gives its full name from the active run (else the id). */
export function AlgoChip({ id }: { id: string }) {
  const { active } = useRuns();
  return <Chip text={algoShort(id)} color={algoInk(id)} title={active ? algoLabel(active.run, id) : id} />;
}

/** Every mention of an instance family; the tooltip gives the full (translated) name. */
export function FamilyChip({ id }: { id: string }) {
  const { family } = useT();
  return <Chip text={familyShort(id)} color={familyInk(id)} title={family(id)} />;
}

/** A translated sentence whose {placeholders} name algorithms (one id or a list), each shown as an AlgoChip. */
export function ChipText({
  template,
  algos,
}: {
  template: string;
  algos: Record<string, string | string[]>;
}) {
  const chips = (ids: string[]) =>
    ids.length === 0
      ? '–'
      : ids.map((id, k) => (
          <Fragment key={id}>
            {k > 0 && ' '}
            <AlgoChip id={id} />
          </Fragment>
        ));
  return (
    <>
      {template.split(/\{(\w+)\}/).map((part, i) => (
        <Fragment key={i}>
          {i % 2 === 0 ? part : part in algos ? chips([algos[part]].flat()) : `{${part}}`}
        </Fragment>
      ))}
    </>
  );
}

/** Proportion bar (0–1). Decorative: the figure it shows is always written next to it. */
export function Bar({ value, color = 'var(--color-foreground)' }: { value: number; color?: string }) {
  return (
    <div aria-hidden="true" className="bg-muted h-2 overflow-hidden rounded-full">
      <div
        className="h-full rounded-full"
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color }}
      />
    </div>
  );
}

/** Neutral pill for a category word next to a title (e.g. Exact / Heuristic). */
export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="border-border text-muted-foreground inline-flex h-6 items-center rounded-full border px-2.5 align-middle text-sm font-medium">
      {children}
    </span>
  );
}

const isGroup = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

/** Key / value listing of any JSON object; nested objects become collapsed groups. Unknown keys are shown as they are. */
/** Key/value tree; group keys listed in `chipKeys` are algorithm ids and shown as AlgoChips. */
export function DefTable({
  value,
  format,
  chipKeys = [],
}: {
  value: Record<string, unknown>;
  format?: (key: string, v: unknown) => string;
  chipKeys?: readonly string[];
}) {
  const entries = Object.entries(value);
  const scalars = entries.filter(([, v]) => !isGroup(v));
  const groups = entries.filter((e): e is [string, Record<string, unknown>] => isGroup(e[1]));
  return (
    <div className="text-sm">
      {scalars.length > 0 && (
        <dl className="grid grid-cols-[minmax(8rem,max-content)_1fr] gap-x-4 gap-y-1">
          {scalars.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground font-mono">{k}</dt>
              <dd className="text-foreground break-words tabular-nums">{format ? format(k, v) : show(v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {groups.map(([k, v]) => (
        <details key={k} className="border-border bg-background mt-2 rounded-md border px-2 py-1">
          <summary className="text-muted-foreground cursor-pointer font-mono">
            {chipKeys.includes(k) ? <AlgoChip id={k} /> : k}
          </summary>
          <div className="mt-1 pl-3">
            <DefTable value={v} format={format} />
          </div>
        </details>
      ))}
    </div>
  );
}

/** Intro and page-level controls; the page title itself is the h1 of the top bar (Shell). */
/** Widget ids in a hint ("W-30") become links to that widget, in the monospace of its header's id pill. */
function WidgetRefs({ text }: { text: string }) {
  return text.split(/(W-\d\d)/).map((part, i) =>
    i % 2 ? (
      <a
        key={i}
        href={`#${part}-title`}
        className="text-foreground font-mono text-[0.9em] font-medium whitespace-nowrap underline decoration-dotted underline-offset-[3px] hover:decoration-solid"
      >
        {part}
      </a>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** "4 of 5 algorithms shown", on the analysis pages while W-20 hides some. */
function SelectionNote() {
  const { t } = useT();
  const { active, activeFull } = useRuns();
  const shown = active?.run.algorithms.length ?? 0;
  const total = activeFull?.run.algorithms.length ?? 0;
  if (shown === total) return null;
  return (
    <p className="text-foreground mt-3 flex flex-wrap items-center gap-x-2 text-sm">
      <span className="bg-warning size-1.5 rounded-full" aria-hidden="true" />
      {t('page.selection', { shown, total })}
      <Link
        href={`${ROUTES.simulation}#W-14-title`}
        className="text-muted-foreground hover:text-foreground underline underline-offset-2"
      >
        {t('page.selectionChange')}
      </Link>
    </p>
  );
}

/**
 * Page introduction: a lead sentence (the question the page answers), a hint on how to read it whose widget
 * ids link to the widgets, and on the analysis pages (`selection`) a note while W-20 hides algorithms.
 */
export function PageTitle({
  intro,
  hint,
  selection,
  children,
}: {
  intro?: string;
  hint?: string;
  selection?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      {intro && (
        <div className="max-w-3xl min-w-0">
          <p className="text-foreground text-xl font-medium tracking-tight text-pretty">{intro}</p>
          {hint && (
            <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">
              <WidgetRefs text={hint} />
            </p>
          )}
          {selection && <SelectionNote />}
        </div>
      )}
      {children && <div className="max-w-full min-w-0">{children}</div>}
    </div>
  );
}

/** Shown by every analysis page when no run is loaded (or the needed runs are missing). */
export function EmptyState({ message }: { message?: string }) {
  const { t } = useT();
  const { ready } = useRuns();
  if (!ready) return <p className="text-muted-foreground py-16 text-center text-sm">{t('common.loading')}</p>;
  return (
    <div className="border-input bg-card mx-auto max-w-xl rounded-xl border border-dashed px-6 py-12 text-center">
      <p className="text-foreground text-sm">{message ?? t('empty.noRun')}</p>
      <Link
        href={ROUTES.simulation}
        className="bg-primary text-primary-foreground mt-4 inline-block rounded-md px-4 py-2 text-sm font-medium hover:opacity-90"
      >
        {t('empty.goLoad')}
      </Link>
    </div>
  );
}

export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warning' | 'good' | 'critical';
  children: ReactNode;
}) {
  const tones = {
    info: 'border-border bg-background text-muted-foreground',
    warning: 'border-warning bg-background text-foreground',
    good: 'border-success bg-background text-foreground',
    critical: 'border-destructive bg-background text-foreground',
  };
  // Lucide shapes (circle-alert, triangle-alert, circle-check, circle-x), inlined to avoid a dependency.
  const icons = {
    info: { color: 'text-info', d: 'M12 16v-4M12 8h.01', circle: true },
    warning: {
      color: 'text-warning',
      d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01',
      circle: false,
    },
    good: { color: 'text-success', d: 'm9 12 2 2 4-4', circle: true },
    critical: { color: 'text-destructive', d: 'm15 9-6 6M9 9l6 6', circle: true },
  }[tone];
  return (
    <p className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${tones[tone]}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`mt-px size-[18px] shrink-0 ${icons.color}`}
      >
        {icons.circle && <circle cx="12" cy="12" r="10" />}
        <path d={icons.d} />
      </svg>
      <span>{children}</span>
    </p>
  );
}

export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-muted-foreground flex max-w-full min-w-0 flex-wrap items-center gap-2 text-sm">
      {label}
      <select
        className="border-input bg-background text-foreground max-w-full min-w-0 rounded-md border px-2 py-1 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Coloured swatch + name of an algorithm or family, with the text in ink (never in the series colour). */
export function Swatch({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="inline-block h-2.5 w-2.5 rounded-sm"
        style={{ background: color }}
      />
      {children}
    </span>
  );
}

export function Grid({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 }) {
  // data-row-grid: its cards can widen to the full row (WidgetCard, globals.css).
  return (
    <div
      data-row-grid={cols === 2 ? '' : undefined}
      className={`grid grid-cols-1 gap-6 ${cols === 2 ? 'xl:grid-cols-2' : ''}`}
    >
      {children}
    </div>
  );
}
