'use client';

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { isTerminalStatus, type RunListEntry, type RunStatus } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { AlgoChip, Notice, PageTitle } from '@/components/bits';
import { DataTable, type Column } from '@/components/DataTable';
import { WidgetCard } from '@/components/WidgetCard';
import type { LoadIssue } from '@/data/load';
import type { Key } from '@/i18n/en';
import { Link, ROUTES } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { useLabels } from './common';
import { apiMessage, ENV_LABEL, RunPanels, statusKey, useApi, useRunResult } from './RunView';

interface Failure {
  fileName: string;
  issues: LoadIssue[];
}

/** W-15 — drop zone and file picker; the project named in the file decides the slot (FR-01 to FR-03). */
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

/** W-10 links to the live view only while a run is active, and for a failed run, whose error that view shows. */
export const showsProgress = (status: RunStatus): boolean => !isTerminalStatus(status) || status === 'failed';

/** Rows per request of W-10 (the API allows 1–100). */
const W03_PAGE = 50;

/** W-10 — runs of the knapsack-server (signed-in users only, plan P9); "Load more" follows `nextCursor`. */
export function W03ServerRuns() {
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
    { key: 'created', header: t('w10.created'), value: (r) => r.createdAt, cell: (r) => f.date(r.createdAt) },
    { key: 'status', header: t('w10.status'), value: (r) => r.status, cell: (r) => t(statusKey(r.status)) },
    {
      key: 'envs',
      header: t('w10.envs'),
      value: (r) => r.environments.join(', '),
      cell: (r) => r.environments.map((e) => ENV_LABEL[e]).join(', '),
    },
    {
      key: 'instances',
      header: t('w10.instances'),
      align: 'right',
      value: (r) => r.instanceCount,
      cell: (r) => f.int(r.instanceCount),
    },
    {
      key: 'algorithms',
      header: t('w10.algorithms'),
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
      header: t('w10.execution'),
      align: 'right',
      value: (r) => r.phasesSeconds.execution ?? null,
      cell: (r) => f.dur(r.phasesSeconds.execution),
    },
    { key: 'total', header: t('w10.total'), align: 'right', value: total, cell: (r) => f.dur(total(r)) },
    {
      key: 'actions',
      header: t('w10.actions'),
      sortable: false,
      value: () => null,
      cell: (r) => (
        <span className="inline-flex gap-2">
          {showsProgress(r.status) && (
            <Link
              href={`${ROUTES.create}?id=${encodeURIComponent(r.runId)}`}
              className="hover:text-foreground underline underline-offset-2"
            >
              {t('w10.details')}
            </Link>
          )}
          {r.status === 'succeeded' && (
            <>
              <button
                type="button"
                className="hover:text-foreground underline underline-offset-2"
                disabled={result.busy}
                onClick={() => void result.open(r.runId, r.environments)}
              >
                {t('w13.open')}
              </button>
              <button
                type="button"
                className="hover:text-foreground underline underline-offset-2"
                disabled={result.busy}
                onClick={() => void result.download(r.runId, r.environments)}
              >
                {t('w13.download')}
              </button>
            </>
          )}
        </span>
      ),
    },
  ];
  return (
    <WidgetCard id="W-10" kind="plain" title={t('w10.title')} subtitle={t('w10.subtitle')}>
      <div className="space-y-3">
        {(error ?? result.error) && <Notice tone="critical">{error ?? result.error}</Notice>}
        {rows ? (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(r) => r.runId}
            initialSort={{ key: 'created', dir: -1 }}
            sortLabel={t('common.sortBy')}
            empty={t('w10.empty')}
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
            {loading ? t('common.loading') : t('w10.more')}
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

/** Create: a new run (W-11), followed live (W-12), and its result (W-13). */
export function CreateView() {
  const { t } = useLabels();
  const auth = useAuth();
  const server = auth.enabled && auth.user;
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.create.intro')} hint={t('page.create.hint')} />
      {server ? <RunPanels /> : <Notice tone="info">{t('page.create.noServer')}</Notice>}
    </div>
  );
}

/** Select: the runs of the account (W-10, signed in), then a result file from this computer (W-15). */
export function SelectView() {
  const { t } = useLabels();
  const auth = useAuth();
  const [failures, setFailures] = useState<Failure[]>([]);
  const server = auth.enabled && auth.user;
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.select.intro')} hint={t('page.select.hint')} />
      {server && <W03ServerRuns />}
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
