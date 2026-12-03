import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from 'react';
import {
  DEFAULT_CORRELATION,
  isTerminalStatus,
  runFileName,
  USE_CASE_IDS,
  type Correlation,
  type Environment,
  type PublicRun,
  type RequestInstances,
  type RunListEntry,
  type UseCaseId,
} from '@/api/types';
import { COMPUTERS, DEFAULT_COMPUTER } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { Loading, Notice, Skeleton } from '@/components/bits';
import { InstanceSummary, LOGOS } from '@/components/config';
import { DataTable, type Column } from '@/components/DataTable';
import { Icon } from '@/components/Icon';
import { Modal, RowMenu } from '@/components/Overlays';
import { SourceBadge, UseCaseBadge } from '@/components/RunBadges';
import { WidgetCard } from '@/components/WidgetCard';
import { parseRun, type LoadedRun, type LoadIssue } from '@/data/load';
import type { Key } from '@/i18n/en';
import { ROUTES, useNeedsDataset } from '@/lib/nav';
import { datasetOf, useRuns } from '@/state/RunsProvider';
import { useLabels } from './common';
import { apiMessage, ENV_LABEL, RunPanels, useApi, useRunResult } from './RunView';

interface Failure {
  fileName: string;
  issues: LoadIssue[];
}

/**
 * W-15 — drop zone and file picker, for a Knapview built without the server (plan P9): the file stays in this browser
 * and the project named in it decides the slot (FR-01 to FR-03). With the server, W-10 loads files instead (ADR 0022).
 */
function W01DropZone({ onFailures }: { onFailures: (failures: Failure[]) => void }) {
  const { t } = useLabels();
  const { loadText } = useRuns();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const handle = async (files: File[]) => {
    setBusy(true);
    const failures: Failure[] = [];
    for (const file of files) {
      try {
        const result = loadText(await file.text(), file.name);
        if (!result.ok) failures.push({ fileName: result.fileName, issues: result.issues });
      } catch (e) {
        failures.push({
          fileName: file.name,
          issues: [{ path: '', code: 'json', detail: e instanceof Error ? e.message : String(e) }],
        });
      }
    }
    onFailures(failures);
    setBusy(false);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    void handle(Array.from(e.dataTransfer.files));
  };
  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    void handle(Array.from(e.target.files ?? []));
    e.target.value = '';
  };

  return (
    <WidgetCard id="W-15" kind="plain" title={t('w15.title')}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border-2 border-dashed px-4 py-3 ${over ? 'border-ring bg-background' : 'border-input bg-muted'}`}
      >
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="bg-primary text-primary-foreground inline-flex h-9 items-center rounded-md px-4 text-sm font-medium hover:opacity-90 disabled:opacity-60"
        >
          {busy ? t('common.loading') : t('w15.choose')}
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          multiple
          hidden
          onChange={onPick}
          aria-label={t('w15.choose')}
        />
        <p className="text-foreground text-sm">{t('w15.drop')}</p>
        <p className="text-muted-foreground text-sm sm:ml-auto">{t('w15.privacy')}</p>
      </div>
    </WidgetCard>
  );
}

/** Rows per request of W-10 (the API allows 1–100); W-10 pages through the whole list. */
const W03_PAGE = 100;
/** Rows per page of the W-10 table (user, 2026-11-27). */
const W03_ROWS = 10;

/** The W-10 row of the active dataset (`datasetOf`: the row it was opened from, else its own server block). */
export const activeRunId = (loaded: LoadedRun | null): string | undefined => datasetOf(loaded) ?? undefined;

export interface RunFilter {
  /** Part of the run id, any case. */
  id: string;
  /** Local days `YYYY-MM-DD` (`<input type="date">`), both included; '' = open. */
  from: string;
  to: string;
  source: 'all' | 'simulation' | 'upload' | 'showcase';
  useCase: 'all' | 'none' | UseCaseId;
}
export const NO_FILTER: RunFilter = { id: '', from: '', to: '', source: 'all', useCase: 'all' };

/** The day of an ISO time in this browser's time zone, as `YYYY-MM-DD`. */
const localDay = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** W-10 shows succeeded runs, plus the caller's run in progress (its row carries the progress bar). */
export const completedRuns = (rows: RunListEntry[], inProgress: string | null): RunListEntry[] =>
  rows.filter((r) => r.status === 'succeeded' || (r.runId === inProgress && !isTerminalStatus(r.status)));

export function filterRuns(rows: RunListEntry[], f: RunFilter): RunListEntry[] {
  const id = f.id.trim().toUpperCase();
  return rows.filter((r) => {
    const day = localDay(r.createdAt);
    return (
      (!id || r.runId.toUpperCase().includes(id)) &&
      (!f.from || day >= f.from) &&
      (!f.to || day <= f.to) &&
      (f.source === 'all' || (r.source ?? 'simulation') === f.source) &&
      (f.useCase === 'all' || (r.useCase ?? 'none') === f.useCase)
    );
  });
}

/** Share of the instances done over every environment of a run (W-10 progress bar), 0 to 1. */
export function progressShare(run: PublicRun): number {
  let done = 0;
  let total = 0;
  for (const env of run.request.environments) {
    const p = run.envs[env];
    done += p?.instancesDone ?? 0;
    total += p?.instancesTotal || run.request.instances.count;
  }
  return total ? Math.min(1, done / total) : 0;
}

/** W-10 Created cell: "Today" / "Yesterday" / "27 Nov" (with the year when it is not this year) over the time. */
export function createdParts(
  iso: string,
  now: number,
  locale: string,
  words: { today: string; yesterday: string },
): { day: string; time: string } {
  const d = new Date(iso);
  const n = new Date(now);
  const yesterday = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1);
  const day =
    localDay(iso) === localDay(n.toISOString())
      ? words.today
      : localDay(iso) === localDay(yesterday.toISOString())
        ? words.yesterday
        : new Intl.DateTimeFormat(locale, {
            day: 'numeric',
            month: 'short',
            ...(d.getFullYear() !== n.getFullYear() && { year: 'numeric' }),
          }).format(d);
  return { day, time: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(d) };
}

/**
 * Last 8 characters of a run id, its title being the full id. A ULID starts with its creation time, so runs made in
 * the same millisecond (two files uploaded at once) share the start; the random end tells them apart.
 */
export const shortId = (runId: string) => runId.slice(-8);

/** Interpreter logos of a run's environments (MATLAB runs on GNU Octave). */
function EnvLogos({ envs }: { envs: Environment[] }) {
  return (
    <span className="inline-flex items-center gap-2 align-middle">
      {envs.map((e) => {
        const logo = LOGOS.find((l) => l.test.test(e === 'matlab' ? 'octave' : e));
        const label = logo ? `${ENV_LABEL[e]} (${logo.name})` : ENV_LABEL[e];
        return logo ? (
          <svg key={e} viewBox="0 0 24 24" role="img" aria-label={label} className="size-[18px]">
            <title>{label}</title>
            <path fill={logo.color} d={logo.path} />
          </svg>
        ) : (
          <span key={e}>{label}</span>
        );
      })}
    </span>
  );
}

export interface RunsTableProps {
  rows: RunListEntry[];
  /** No run at all (before filters): the "start one" message instead of "no match". */
  none: boolean;
  activeId?: string;
  inProgress: string | null;
  /** 0 to 1; null = not known yet. */
  progress: number | null;
  busy: boolean;
  onSelect: (r: RunListEntry) => void;
  onDetails: (r: RunListEntry) => void;
  onDownload: (r: RunListEntry) => void;
  onDelete: (r: RunListEntry) => void;
  /** Fixed for tests; else the time of the render. */
  now?: number;
}

/** The W-10 table: id first (with the progress bar of the run in progress), select on hover, "..." menu per row. */
export function RunsTable(props: RunsTableProps) {
  const { t, f, locale } = useLabels();
  const { rows, activeId, inProgress, progress, busy } = props;
  const [now] = useState(() => props.now ?? Date.now());
  const words = { today: t('w10.today'), yesterday: t('w10.yesterday') };
  const running = (r: RunListEntry) => r.runId === inProgress && !isTerminalStatus(r.status);
  const columns: Column<RunListEntry>[] = [
    {
      key: 'run',
      header: t('w10.run'),
      value: (r) => r.runId,
      cell: (r) => {
        const pct = running(r) ? Math.round((progress ?? 0) * 100) : null;
        return (
          <span className="relative -mx-2 -my-1 flex items-center gap-2 overflow-hidden px-2 py-2.5">
            {pct !== null && (
              <span aria-hidden="true" className="w10-progress" style={{ width: `${pct}%` }} />
            )}
            <span title={r.runId} className="text-foreground relative font-mono">
              {shortId(r.runId)}
            </span>
            {pct !== null && (
              <span
                role="progressbar"
                aria-label={t('w10.progress')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                className="text-info relative font-medium"
              >
                {f.int(pct)} %
              </span>
            )}
          </span>
        );
      },
    },
    {
      key: 'useCase',
      header: t('w10.useCase'),
      value: (r) => (r.useCase ? t(`uc.${r.useCase}.label`) : null),
      // Long names wrap to a second line (rows already have two, see Created) instead of widening the table.
      cell: (r) => (
        <span className="block max-w-44">
          <UseCaseBadge id={r.useCase} />
        </span>
      ),
    },
    {
      key: 'created',
      header: t('w10.created'),
      value: (r) => r.createdAt,
      cell: (r) => {
        const { day, time } = createdParts(r.createdAt, now, locale, words);
        return (
          <time dateTime={r.createdAt} className="block leading-tight">
            <span className="text-foreground block">{day}</span>
            <span className="text-muted-foreground block font-normal">{time}</span>
          </time>
        );
      },
    },
    {
      key: 'source',
      header: t('w10.source'),
      value: (r) => r.source ?? 'simulation',
      cell: (r) => <SourceBadge entry={r} />,
    },
    {
      key: 'envs',
      header: t('w10.envs'),
      // The column holds two logos: a short header keeps it that narrow.
      headerNode: <span title={t('w10.envs')}>{t('w10.envs.short')}</span>,
      value: (r) => r.environments.join(', '),
      cell: (r) => <EnvLogos envs={r.environments} />,
    },
    {
      key: 'instances',
      header: t('w10.instances'),
      align: 'right',
      value: (r) => r.instanceCount,
      cell: (r) => <span className="text-foreground">{f.int(r.instanceCount)}</span>,
    },
    {
      key: 'actions',
      header: t('w10.actions'),
      headerNode: <span className="sr-only">{t('w10.actions')}</span>,
      align: 'right',
      sortable: false,
      value: () => null,
      cell: (r) => {
        const active = r.runId === activeId;
        const live = running(r);
        return (
          <span className="inline-flex items-center justify-end gap-1">
            {active && (
              <span className="text-success inline-flex h-8 items-center gap-1.5 px-2 font-semibold">
                <Icon name="check" size={16} />
                {t('w10.activeRun')}
              </span>
            )}
            {!active && !live && (
              <button
                type="button"
                disabled={busy}
                onClick={() => props.onSelect(r)}
                aria-label={t('w10.select')}
                title={t('w10.select')}
                className="text-foreground hover:bg-accent inline-flex size-8 items-center justify-center rounded-md opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-50 motion-reduce:transition-none"
              >
                <Icon name="run" size={16} />
              </button>
            )}
            <RowMenu
              label={t('w10.menu', { id: shortId(r.runId) })}
              items={[
                { label: t('w10.menu.details'), icon: 'info', onSelect: () => props.onDetails(r) },
                {
                  label: t('w10.menu.download'),
                  icon: 'download',
                  onSelect: () => props.onDownload(r),
                  disabled: live || busy,
                  hint: live ? t('w10.menu.running') : undefined,
                },
                {
                  label: t('w10.menu.delete'),
                  icon: 'trash',
                  onSelect: () => props.onDelete(r),
                  destructive: true,
                  separated: true,
                  disabled: live || active || r.source === 'showcase',
                  hint: live
                    ? t('w10.menu.running')
                    : active
                      ? t('w10.menu.deleteActive')
                      : r.source === 'showcase'
                        ? t('w10.menu.showcase')
                        : undefined,
                },
              ]}
            />
          </span>
        );
      },
    },
  ];
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.runId}
      initialSort={{ key: 'created', dir: -1 }}
      sortLabel={t('common.sortBy')}
      empty={props.none ? t('w10.empty') : t('w10.noMatch')}
      maxHeight={560}
      current={(r) => r.runId === activeId}
      currentClass="bg-highlight/12 font-semibold"
      onRowClick={(r) => (r.runId !== activeId && !running(r) && !busy ? () => props.onSelect(r) : undefined)}
      pageSize={W03_ROWS}
      pageLabels={{
        nav: t('w10.page.nav'),
        range: (from, to, total) =>
          t('w10.page.range', { from: f.int(from), to: f.int(to), n: f.int(total) }),
        prev: t('w10.page.prev'),
        next: t('w10.page.next'),
        page: (n) => t('w10.page.n', { n }),
      }}
    />
  );
}

/** W-10 filters (run id, created between two days, source, use case): the fields of the row W-10 lays out. */
function RunFilters({ value, onChange }: { value: RunFilter; onChange: (f: RunFilter) => void }) {
  const { t } = useLabels();
  const set = (patch: Partial<RunFilter>) => onChange({ ...value, ...patch });
  const field = 'border-input bg-background text-foreground h-9 rounded-md border px-2.5 text-sm font-normal';
  const label = 'text-foreground flex min-w-0 flex-col gap-1.5 text-sm font-medium';
  return (
    <>
      <label className={`${label} w-44 @[50rem]:w-auto @[50rem]:flex-1`}>
        {t('w10.filter.id')}
        <span className={`${field} flex min-w-0 items-center gap-2`}>
          <Icon name="search" size={16} />
          <input
            type="search"
            value={value.id}
            placeholder={t('w10.filter.idPlaceholder')}
            onChange={(e) => set({ id: e.target.value })}
            className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent font-mono outline-none placeholder:font-sans"
          />
        </span>
      </label>
      {/* min-w-0: a fieldset is as wide as its content by default, too wide for the two date fields on a phone. */}
      <fieldset className="flex max-w-full min-w-0 flex-col gap-1.5">
        <legend className="text-foreground mb-1.5 text-sm font-medium">{t('w10.created')}</legend>
        <span className="flex flex-wrap items-center gap-1.5 @[50rem]:flex-nowrap">
          <label className="sr-only" htmlFor="w10-from">
            {t('w10.filter.from')}
          </label>
          <input
            id="w10-from"
            type="date"
            value={value.from}
            max={value.to || undefined}
            onChange={(e) => set({ from: e.target.value })}
            className={`${field} w-34`}
          />
          <span aria-hidden="true" className="text-muted-foreground text-sm">
            {t('cfg.to')}
          </span>
          <label className="sr-only" htmlFor="w10-to">
            {t('w10.filter.to')}
          </label>
          <input
            id="w10-to"
            type="date"
            value={value.to}
            min={value.from || undefined}
            onChange={(e) => set({ to: e.target.value })}
            className={`${field} w-34`}
          />
        </span>
      </fieldset>
      <label className={label}>
        {t('w10.source')}
        <select
          value={value.source}
          onChange={(e) => set({ source: e.target.value as RunFilter['source'] })}
          className={`${field} w-34`}
        >
          <option value="all">{t('w10.filter.all')}</option>
          {(['simulation', 'upload', 'showcase'] as const).map((id) => (
            <option key={id} value={id}>
              {t(`w10.source.${id}`)}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        {t('w10.useCase')}
        <select
          value={value.useCase}
          onChange={(e) => set({ useCase: e.target.value as RunFilter['useCase'] })}
          className={`${field} w-40`}
        >
          <option value="all">{t('w10.filter.allUseCases')}</option>
          {USE_CASE_IDS.map((id) => (
            <option key={id} value={id}>
              {t(`uc.${id}.label`)}
            </option>
          ))}
          <option value="none">{t('w10.useCase.none')}</option>
        </select>
      </label>
    </>
  );
}

/** W-10 while its list loads: a header and a page of rows, as tall as the table and its page bar. */
function RunsTableSkeleton() {
  return (
    <Loading className="space-y-2">
      <div className="border-border flex h-[560px] flex-col gap-2 overflow-hidden rounded-md border p-2">
        <Skeleton className="h-7 shrink-0" />
        {Array.from({ length: W03_ROWS }, (_, i) => (
          <Skeleton key={i} className="min-h-0 flex-1" />
        ))}
      </div>
      <Skeleton className="ml-auto h-8 w-40" />
    </Loading>
  );
}

/** Details of one run: date, use case, source, run time per environment (from its result files), instance settings. */
function RunDetails({
  entry,
  onClose,
  footer,
}: {
  entry: RunListEntry;
  onClose: () => void;
  footer: ReactNode;
}) {
  const { t, f, locale } = useLabels();
  const api = useApi();
  const [run, setRun] = useState<PublicRun | null>(null);
  const [times, setTimes] = useState<Partial<Record<Environment, number | null>>>({});
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.getRun(entry.runId).then(setRun, (e: unknown) => setError(apiMessage(e)));
    if (entry.status !== 'succeeded') return;
    for (const env of entry.environments)
      api.file(entry.runId, runFileName(env)).then(
        (file) => {
          const s = (file as { summary?: { total_time_seconds?: number } }).summary?.total_time_seconds;
          setTimes((m) => ({ ...m, [env]: typeof s === 'number' ? s : null }));
        },
        () => setTimes((m) => ({ ...m, [env]: null })),
      );
  }, [api, entry]);
  const created = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(entry.createdAt),
  );
  const instances = run?.request.instances as (RequestInstances & { correlation?: Correlation }) | undefined;
  const term = 'text-muted-foreground';
  return (
    <Modal
      title={t('w10.details.title', { id: shortId(entry.runId) })}
      description={<span className="font-mono">{entry.runId}</span>}
      closeLabel={t('w10.close')}
      onClose={onClose}
      footer={footer}
    >
      {error && <Notice tone="critical">{error}</Notice>}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
        <div>
          <dt className={term}>{t('w10.details.date')}</dt>
          <dd className="text-foreground mt-0.5 font-medium">{created}</dd>
        </div>
        <div>
          <dt className={term}>{t('w10.useCase')}</dt>
          <dd className="mt-0.5 font-medium">
            <UseCaseBadge id={entry.useCase} />
          </dd>
        </div>
        <div>
          <dt className={term}>{t('w10.source')}</dt>
          <dd className="mt-0.5 font-medium">
            <SourceBadge entry={entry} />
          </dd>
        </div>
        <div>
          <dt className={term}>{t('w10.instances')}</dt>
          <dd className="text-foreground mt-0.5 font-medium">{f.int(entry.instanceCount)}</dd>
        </div>
      </dl>
      <section className="space-y-2">
        <h3 className="text-foreground text-base font-semibold">{t('w10.details.times')}</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-border border-b">
              <th scope="col" className="text-muted-foreground py-2 text-left font-medium">
                {t('w10.details.env')}
              </th>
              <th scope="col" className="text-muted-foreground py-2 text-right font-medium">
                {t('w10.details.time')}
              </th>
            </tr>
          </thead>
          <tbody>
            {entry.environments.map((env) => (
              <tr key={env} className="border-border border-b">
                <td className="text-foreground py-2">
                  <span className="inline-flex items-center gap-2">
                    <EnvLogos envs={[env]} />
                    {ENV_LABEL[env]}
                  </span>
                </td>
                <td className="text-foreground py-2 text-right tabular-nums">
                  {env in times
                    ? times[env] === null
                      ? t('common.noData')
                      : f.dur(times[env]!)
                    : t('common.loading')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="space-y-2">
        <h3 className="text-foreground text-base font-semibold">{t('w10.details.config')}</h3>
        {instances ? (
          <InstanceSummary
            useCase={entry.useCase ?? null}
            values={instances}
            correlation={instances.correlation ?? DEFAULT_CORRELATION}
            algorithms={entry.algorithms}
            environments={entry.environments.map((env) => ({
              env,
              // Uploaded files were not run on a server computer.
              machine:
                entry.source === 'upload'
                  ? undefined
                  : COMPUTERS.find((c) => c.id === (run?.request.computers?.[env] ?? DEFAULT_COMPUTER))
                      ?.label,
            }))}
          />
        ) : (
          !error && <p className="text-muted-foreground">{t('common.loading')}</p>
        )}
      </section>
    </Modal>
  );
}

/**
 * Every row of the caller (pages may be short: the server filters after its limit, ADR 0027), then the run in
 * progress. A guest reads the showcase runs (public routes) and has no run of its own (ADR 0028).
 */
async function fetchRuns(
  api: ReturnType<typeof useApi>,
  guest: boolean,
): Promise<{ all: RunListEntry[]; active: string | null }> {
  const all: RunListEntry[] = [];
  let cursor: string | undefined;
  do {
    const list = await api.listRuns(W03_PAGE, cursor);
    all.push(...list.items);
    cursor = list.nextCursor ?? undefined;
  } while (cursor);
  return { all, active: guest ? null : (await api.activeRun()).runId };
}

/**
 * W-10 — the caller's runs on the knapsack-server (plan P9; ADR 0022, 0027): succeeded simulations and uploaded
 * files, plus the run in progress with its live progress; a guest sees the showcase runs (ADR 0028). The whole list
 * is loaded and filtered, sorted and paged here. Load checks each file like W-15, then uploads it.
 */
export function W03ServerRuns() {
  const { t } = useLabels();
  const auth = useAuth();
  const api = useApi();
  // ADR 0028: a guest sees the showcase runs only; a viewer (no account type) cannot upload either.
  const guest = !auth.user;
  const uploadBlocked = guest
    ? t('w10.upload.guest')
    : auth.account?.type === 'viewer'
      ? t('w10.upload.viewer')
      : null;
  const result = useRunResult();
  const { activeFull } = useRuns();
  const [rows, setRows] = useState<RunListEntry[] | null>(null);
  const [inProgress, setInProgress] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Why the list itself did not load; apart from `error` (uploads, deletes), so only it offers to load it again. */
  const [listError, setListError] = useState<string | null>(null);
  const [failures, setFailures] = useState<Failure[]>([]);
  const [uploading, setUploading] = useState(false);
  const [filter, setFilter] = useState<RunFilter>(NO_FILTER);
  const [details, setDetails] = useState<RunListEntry | null>(null);
  const [doomed, setDoomed] = useState<RunListEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState('');
  const picker = useRef<HTMLInputElement>(null);

  const reload = useCallback(
    () =>
      fetchRuns(api, guest).then(
        ({ all, active }) => {
          setRows(all);
          setInProgress(active);
          setListError(null);
        },
        (e: unknown) => setListError(apiMessage(e)),
      ),
    [api, guest],
  );
  useEffect(() => {
    reload();
  }, [reload]);
  // Live progress of the run in progress; the list reloads when it ends (it then shows as succeeded, or leaves).
  useEffect(() => {
    if (!inProgress) return;
    const stop = new AbortController();
    api
      .watch(
        inProgress,
        (run) => {
          setProgress(progressShare(run));
          if (isTerminalStatus(run.status)) {
            setProgress(null);
            void reload();
          }
        },
        stop.signal,
      )
      .catch(() => undefined);
    return () => stop.abort();
  }, [api, inProgress, reload]);

  const upload = async (files: File[]) => {
    setUploading(true);
    setError(null);
    const failed: Failure[] = [];
    const refused: string[] = [];
    for (const file of files) {
      try {
        const text = await file.text();
        const checked = parseRun(text, file.name);
        if (!checked.ok) failed.push({ fileName: checked.fileName, issues: checked.issues });
        else await api.uploadRun(file.name, JSON.parse(text));
      } catch (e) {
        refused.push(`${file.name}: ${apiMessage(e)}`);
      }
    }
    setFailures(failed);
    if (refused.length) setError(refused.join(' '));
    await reload();
    setUploading(false);
  };

  const remove = async (entry: RunListEntry) => {
    setDeleting(true);
    setError(null);
    try {
      await api.deleteRun(entry.runId);
      setRows((all) => all?.filter((r) => r.runId !== entry.runId) ?? null);
      setStatus(t('w10.delete.done', { id: shortId(entry.runId) }));
      setDoomed(null);
      setDetails(null);
    } catch (e) {
      setError(apiMessage(e));
      setDoomed(null);
    } finally {
      setDeleting(false);
    }
  };

  const activeId = activeRunId(activeFull);
  const completed = useMemo(() => (rows ? completedRuns(rows, inProgress) : []), [rows, inProgress]);
  const shown = useMemo(() => filterRuns(completed, filter), [completed, filter]);
  const filtered = JSON.stringify(filter) !== JSON.stringify(NO_FILTER);
  const select = (r: RunListEntry) => void result.open(r.runId, r.environments);
  const download = (r: RunListEntry) => void result.download(r.runId, r.environments);
  const outline =
    'border-input bg-background text-foreground hover:bg-accent inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-sm font-medium disabled:opacity-50';
  const danger =
    'bg-destructive text-background inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-sm font-medium hover:opacity-90 disabled:opacity-60';
  return (
    <WidgetCard id="W-10" kind="plain" title={t('w10.title')}>
      <div className="space-y-3">
        {guest && <Notice tone="info">{t('w10.guest')}</Notice>}
        {(error ?? result.error) && <Notice tone="critical">{error ?? result.error}</Notice>}
        {listError && (
          <div className="space-y-2">
            <Notice tone="critical">{listError}</Notice>
            <button
              type="button"
              onClick={() => {
                setListError(null);
                void reload();
              }}
              className={outline}
            >
              {t('w10.reload')}
            </button>
          </div>
        )}
        <LoadFailures failures={failures} />
        {/* One row as soon as the card is wide enough for it (1280 px with the menu open), never a sideways scroll. */}
        <div className="@container">
          <div className="flex flex-wrap items-end gap-2 @[50rem]:flex-nowrap">
            <RunFilters value={filter} onChange={setFilter} />
            <button
              type="button"
              aria-label={t(uploading ? 'w10.uploading' : 'w10.upload')}
              aria-busy={uploading}
              aria-describedby={uploadBlocked ? 'w10-upload-blocked' : undefined}
              title={uploadBlocked ?? t('w10.upload')}
              disabled={uploading || !!uploadBlocked}
              onClick={() => picker.current?.click()}
              className={`${outline} ml-auto shrink-0`}
            >
              <Icon name={uploading ? 'pending' : 'load'} size={16} />
            </button>
          </div>
          <input
            ref={picker}
            type="file"
            accept=".json,application/json"
            multiple
            hidden
            onChange={(e) => {
              void upload(Array.from(e.target.files ?? []));
              e.target.value = '';
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {rows && (
            <span className="text-muted-foreground">
              {t('w10.count', { n: completed.filter((r) => r.status === 'succeeded').length })}
            </span>
          )}
          {filtered && (
            <button
              type="button"
              onClick={() => setFilter(NO_FILTER)}
              className="text-highlight underline underline-offset-2"
            >
              {t('w10.clearFilters')}
            </button>
          )}
          {uploadBlocked && (
            <span id="w10-upload-blocked" className="text-muted-foreground ml-auto">
              {uploadBlocked}
            </span>
          )}
          <span role="status" className="text-foreground ml-auto empty:hidden">
            {uploading ? t('w10.uploading') : status}
          </span>
        </div>
        {!rows && !listError && <RunsTableSkeleton />}
        {rows && (
          <RunsTable
            rows={shown}
            none={completed.length === 0}
            activeId={activeId}
            inProgress={inProgress}
            progress={progress}
            busy={result.busy}
            onSelect={select}
            onDetails={setDetails}
            onDownload={download}
            onDelete={setDoomed}
          />
        )}
      </div>
      {details && (
        <RunDetails
          entry={details}
          onClose={() => setDetails(null)}
          footer={
            <>
              <button
                type="button"
                disabled={
                  details.runId === activeId ||
                  details.status !== 'succeeded' ||
                  details.source === 'showcase'
                }
                title={
                  details.runId === activeId
                    ? t('w10.menu.deleteActive')
                    : details.source === 'showcase'
                      ? t('w10.menu.showcase')
                      : undefined
                }
                onClick={() => setDoomed(details)}
                className="text-destructive hover:bg-accent inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium disabled:opacity-50"
              >
                <Icon name="trash" size={16} />
                {t('w10.menu.delete')}
              </button>
              <span className="flex-1" />
              <button
                type="button"
                disabled={details.status !== 'succeeded' || result.busy}
                onClick={() => download(details)}
                className={outline}
              >
                <Icon name="download" size={16} />
                {t('w10.menu.download')}
              </button>
            </>
          }
        />
      )}
      {doomed && (
        <Modal
          title={t('w10.delete.title', { id: shortId(doomed.runId) })}
          description={t('w10.delete.body')}
          closeLabel={t('w10.close')}
          onClose={() => !deleting && setDoomed(null)}
          footer={
            <>
              <span className="flex-1" />
              <button type="button" disabled={deleting} onClick={() => setDoomed(null)} className={outline}>
                {t('w10.delete.keep')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void remove(doomed)}
                className={danger}
              >
                <Icon name="trash" size={16} />
                {deleting ? t('w10.delete.busy') : t('w10.menu.delete')}
              </button>
            </>
          }
        />
      )}
    </WidgetCard>
  );
}

const ISSUE_KEY: Record<LoadIssue['code'], Key> = {
  json: 'err.json',
  not_object: 'err.notObject',
  project: 'err.project',
  schema_version: 'err.schemaVersion',
  type: 'err.type',
  missing_algorithm: 'err.missingAlgorithm',
  empty: 'err.empty',
  instance_set: 'err.instanceSet',
};

/** Why each file could not be loaded (W-10 and W-15): the checks of `parseRun`, one alert per file. */
function LoadFailures({ failures }: { failures: Failure[] }) {
  const { t } = useLabels();
  return failures.map((failure) => (
    <div key={failure.fileName} role="alert" className="border-destructive bg-card rounded-lg border p-4">
      <h2 className="text-foreground text-sm font-semibold">
        ✕ {t('err.title', { file: failure.fileName })}
      </h2>
      <ul className="text-muted-foreground mt-2 space-y-1 text-sm">
        {failure.issues.map((issue, i) => (
          <li key={i}>
            <span className="text-foreground font-mono">{issue.path || '$'}</span> —{' '}
            {t(ISSUE_KEY[issue.code])}
            {issue.detail ? ` (${issue.detail})` : ''}
          </li>
        ))}
      </ul>
    </div>
  ));
}

/**
 * Create: a new run (W-11), followed live (W-12), and its result (W-13). ADR 0028: only an administrator, premium
 * or pro account runs; a guest is asked to sign in, a viewer (no account type) is told why it cannot.
 */
export function CreateView() {
  const { t } = useLabels();
  const auth = useAuth();
  const locked = !auth.enabled
    ? t('page.create.noServer')
    : !auth.user
      ? t('page.create.guest')
      : auth.account?.type === 'viewer'
        ? t('page.create.viewer')
        : null;
  return (
    <div className="space-y-6">
      {locked ? (
        <Notice tone="info">
          <span className="inline-flex items-center gap-2">
            <Icon name="lock" size={16} />
            {locked}
          </span>
          {auth.enabled && !auth.user && (
            <a
              href={`${ROUTES.home}#sign-in`}
              className="bg-primary text-primary-foreground mt-3 flex h-9 w-fit items-center gap-1.5 rounded-md px-4 text-sm font-medium hover:opacity-90"
            >
              {t('auth.signIn')}
              <Icon name="forward" size={16} />
            </a>
          )}
        </Notice>
      ) : (
        <RunPanels />
      )}
    </div>
  );
}

/**
 * Select: with the server, the runs of the account, the files loaded from this computer (W-10, ADR 0022) and the
 * showcase runs, which are all a guest sees (ADR 0028); without it, a result file from this computer kept in this
 * browser (W-15).
 */
export function SelectView() {
  const { t } = useLabels();
  const auth = useAuth();
  const { active } = useRuns();
  // Sent here by a page that needs a dataset; the history keeps that after a reload, so it also asks for one missing.
  const sentHere = useNeedsDataset() && !active;
  const [failures, setFailures] = useState<Failure[]>([]);
  const server = auth.enabled;
  return (
    <div className="space-y-6">
      <div role="status" className="empty:hidden">
        {sentHere && <Notice tone="info">{t('page.select.needsDataset')}</Notice>}
      </div>
      {server ? (
        <W03ServerRuns />
      ) : (
        !auth.enabled && (
          <>
            <W01DropZone onFailures={setFailures} />
            <LoadFailures failures={failures} />
          </>
        )
      )}
    </div>
  );
}
