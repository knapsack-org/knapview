'use client';

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import type { RunListEntry } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { AlgoChip, Notice, PageTitle } from '@/components/bits';
import { DataTable, type Column } from '@/components/DataTable';
import { WidgetCard } from '@/components/WidgetCard';
import type { LoadIssue } from '@/data/load';
import { SLOTS, show, type Slot } from '@/data/normalize';
import { algoLabel } from '@/domain/selectors';
import type { Key } from '@/i18n/en';
import { Link, ROUTES } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { useLabels } from './common';
import { apiMessage, ENV_LABEL, RunPanels, statusKey, useApi, useRunResult } from './RunView';

const SLOT_LABEL: Record<Slot, string> = { matlab: 'MATLAB', python: 'Python' };

interface Failure {
  fileName: string;
  issues: LoadIssue[];
}

/** W-01 — drop zone and file picker; the project named in the file decides the slot (FR-01 to FR-03). */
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
    <WidgetCard id="W-01" kind="plain" title={t('w01.title')}>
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
          {busy ? t('common.loading') : t('w01.choose')}
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          multiple
          hidden
          onChange={onPick}
          aria-label={t('w01.choose')}
        />
        <p className="text-foreground text-sm">{t('w01.drop')}</p>
        <p className="text-muted-foreground text-sm sm:ml-auto">{t('w01.privacy')}</p>
      </div>
    </WidgetCard>
  );
}

/** W-02 — the dataset the analysis pages use: its facts, and which of its algorithms they show. */
function W02ActiveDataset() {
  const { t, f } = useLabels();
  const { runs, activeSlot, activeFull, setActive, remove, setShown, hidden } = useRuns();
  const run = activeFull?.run;
  const button =
    'inline-flex h-9 items-center rounded-md border border-border bg-background px-3.5 text-sm font-medium text-foreground hover:bg-accent';
  const facts: [Key, string][] =
    activeFull && run
      ? [
          ['w02.project', run.project],
          ['w02.file', activeFull.fileName],
          ['w02.created', f.date(run.created)],
          ['w02.interpreter', `${show(run.environment.interpreter)} ${show(run.environment.version)}`.trim()],
          ['w02.instances', f.int(run.instances.length)],
          ['w02.totalTime', f.dur(run.summary.total_time_seconds)],
          ['w02.schema', String(run.schema_version)],
        ]
      : [];
  return (
    <WidgetCard id="W-02" kind="plain" title={t('w02.name')}>
      {!activeFull || !run ? (
        <p className="text-muted-foreground py-6 text-center text-sm">{t('w02.empty')}</p>
      ) : (
        <div className="space-y-4">
          <div
            role="group"
            aria-label={t('switch.label')}
            className="border-input flex w-fit gap-0.5 rounded-md border p-0.5"
          >
            {SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                disabled={!runs[slot]}
                aria-pressed={activeSlot === slot}
                title={runs[slot]?.fileName ?? t('switch.missing')}
                onClick={() => setActive(slot)}
                className={`h-8 rounded-sm px-3 text-sm ${activeSlot === slot ? 'bg-accent text-foreground font-semibold' : runs[slot] ? 'text-foreground hover:bg-accent font-medium' : 'text-muted-foreground cursor-not-allowed font-medium'}`}
              >
                {SLOT_LABEL[slot]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <Notice tone="good">{t('w02.valid')}</Notice>
              <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
                {facts.map(([key, value]) => (
                  <div key={key} className="contents">
                    <dt className="text-muted-foreground">{t(key)}</dt>
                    <dd className="text-foreground break-all">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <fieldset className="min-w-0 space-y-2">
              <legend className="text-foreground text-sm font-semibold">{t('w02.algorithms')}</legend>
              <p className="text-muted-foreground text-sm">{t('w02.algorithmsHint')}</p>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-2">
                {run.algorithms.map((a) => {
                  const locked = a === run.reference_algorithm;
                  return (
                    <li key={a} className="border-border rounded-md border px-3 py-2">
                      <label className="text-foreground flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="accent-primary size-4"
                          checked={locked || !hidden.has(a)}
                          disabled={locked}
                          title={locked ? t('w02.referenceLocked') : undefined}
                          aria-label={t('w02.showAlgo', { id: algoLabel(run, a) })}
                          onChange={(e) => setShown(a, e.target.checked)}
                        />
                        <AlgoChip id={a} />
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={ROUTES.dataset} className={button}>
              {t('w02.open')}
            </Link>
            <button type="button" className={button} onClick={() => remove(activeSlot!)}>
              {t('w02.remove')}
            </button>
          </div>
        </div>
      )}
    </WidgetCard>
  );
}

/** Rows per request of W-03 (the API allows 1–100). */
const W03_PAGE = 50;

/** W-03 — runs of the knapsack-server (signed-in users only, plan P9); "Load more" follows `nextCursor`. */
function W03ServerRuns() {
  const { t, f } = useLabels();
  const api = useApi();
  const result = useRunResult();
  const [rows, setRows] = useState<RunListEntry[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** One page of the list (newest first), appended to the rows already shown. */
  const page = (after?: string) => {
    setLoading(true);
    return api
      .listRuns(W03_PAGE, after)
      .then(
        (list) => {
          setRows((current) => [...(after ? (current ?? []) : []), ...list.items]);
          setCursor(list.nextCursor);
        },
        (e: unknown) => setError(apiMessage(e)),
      )
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    api.listRuns(W03_PAGE).then(
      (list) => {
        setRows(list.items);
        setCursor(list.nextCursor);
      },
      (e: unknown) => setError(apiMessage(e)),
    );
  }, [api]);
  const total = (r: RunListEntry) => Object.values(r.phasesSeconds).reduce((a, b) => a + b, 0);
  const columns: Column<RunListEntry>[] = [
    { key: 'created', header: t('w03.created'), value: (r) => r.createdAt, cell: (r) => f.date(r.createdAt) },
    { key: 'status', header: t('w03.status'), value: (r) => r.status, cell: (r) => t(statusKey(r.status)) },
    {
      key: 'envs',
      header: t('w03.envs'),
      value: (r) => r.environments.join(', '),
      cell: (r) => r.environments.map((e) => ENV_LABEL[e]).join(', '),
    },
    {
      key: 'instances',
      header: t('w03.instances'),
      align: 'right',
      value: (r) => r.instanceCount,
      cell: (r) => f.int(r.instanceCount),
    },
    {
      key: 'algorithms',
      header: t('w03.algorithms'),
      sortable: false,
      value: (r) => r.algorithms.join(' '),
      cell: (r) => (
        <span className="inline-flex gap-1">
          {r.algorithms.map((a) => (
            <AlgoChip key={a} id={a} />
          ))}
        </span>
      ),
    },
    {
      key: 'execution',
      header: t('w03.execution'),
      align: 'right',
      value: (r) => r.phasesSeconds.execution ?? null,
      cell: (r) => f.dur(r.phasesSeconds.execution),
    },
    { key: 'total', header: t('w03.total'), align: 'right', value: total, cell: (r) => f.dur(total(r)) },
    {
      key: 'actions',
      header: t('w03.actions'),
      sortable: false,
      value: () => null,
      cell: (r) => (
        <span className="inline-flex gap-2">
          <Link
            href={`${ROUTES.simulation}?id=${encodeURIComponent(r.runId)}`}
            className="hover:text-foreground underline underline-offset-2"
          >
            {t('w03.details')}
          </Link>
          {r.status === 'succeeded' && (
            <>
              <button
                type="button"
                className="hover:text-foreground underline underline-offset-2"
                disabled={result.busy}
                onClick={() => void result.open(r.runId, r.environments)}
              >
                {t('w82.open')}
              </button>
              <button
                type="button"
                className="hover:text-foreground underline underline-offset-2"
                disabled={result.busy}
                onClick={() => void result.download(r.runId, r.environments)}
              >
                {t('w82.download')}
              </button>
            </>
          )}
        </span>
      ),
    },
  ];
  return (
    <WidgetCard id="W-03" kind="plain" title={t('w03.title')} subtitle={t('w03.subtitle')}>
      <div className="space-y-3">
        {(error ?? result.error) && <Notice tone="critical">{error ?? result.error}</Notice>}
        {rows ? (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(r) => r.runId}
            initialSort={{ key: 'created', dir: -1 }}
            sortLabel={t('common.sortBy')}
            empty={t('w03.empty')}
            maxHeight={480}
          />
        ) : (
          !error && <p className="text-muted-foreground text-sm">{t('common.loading')}</p>
        )}
        {cursor && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void page(cursor)}
            className="border-border bg-background text-foreground hover:bg-accent inline-flex h-9 items-center rounded-md border px-3.5 text-sm font-medium"
          >
            {loading ? t('common.loading') : t('w03.more')}
          </button>
        )}
      </div>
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

/** Simulation: the account's runs (W-03), a new run (W-80 to W-82), the active dataset (W-02), then a local file (W-01). */
export function SimulationView() {
  const { t } = useLabels();
  const { ready } = useRuns();
  const auth = useAuth();
  const [failures, setFailures] = useState<Failure[]>([]);
  const server = auth.enabled && auth.user;
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.simulation.intro')} hint={t('page.simulation.hint')} />
      {server && <W03ServerRuns />}
      {server && <RunPanels />}
      {ready && <W02ActiveDataset />}
      <W01DropZone onFailures={setFailures} />
      {failures.map((failure) => (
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
      ))}
    </div>
  );
}
