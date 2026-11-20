'use client';

import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlgoChip, Notice, PageTitle } from '@/components/bits';
import { WidgetCard } from '@/components/WidgetCard';
import type { LoadIssue, LoadedRun } from '@/data/load';
import { SLOTS, show, type Slot } from '@/data/normalize';
import type { Key } from '@/i18n/en';
import { Link, ROUTES } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { useLabels } from './common';

const SLOT_LABEL: Record<Slot, string> = { matlab: 'MATLAB', python: 'Python' };
const SLOT_PROJECT: Record<Slot, string> = {
  matlab: 'knapsack-benchmark-matlab',
  python: 'knapsack-benchmark-python',
};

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
    <WidgetCard id="W-01" kind="plain" title={t('w01.title')} subtitle={t('w01.subtitle')}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center gap-3 rounded-lg border-2 border-dashed px-6 py-10 text-center ${over ? 'border-ring bg-background' : 'border-input bg-muted'}`}
      >
        <p className="text-foreground text-sm">{t('w01.drop')}</p>
        <p className="text-muted-foreground font-mono text-sm">output/run-dd-mm-yy-hh-mm.json</p>
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium hover:opacity-90"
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
        <p className="text-muted-foreground text-sm">{t('w01.privacy')}</p>
      </div>
    </WidgetCard>
  );
}

/** W-02 — run card of one project slot. */
function W02RunCard({ slot, loaded }: { slot: Slot; loaded: LoadedRun | undefined }) {
  const { t, f } = useLabels();
  const { activeSlot, setActive, remove } = useRuns();
  const title = `${SLOT_LABEL[slot]} — ${SLOT_PROJECT[slot]}`;
  if (!loaded) {
    return (
      <WidgetCard id={`W-02-${slot}`} kind="plain" title={title}>
        <p className="text-muted-foreground py-6 text-center text-sm">{t('w02.empty')}</p>
      </WidgetCard>
    );
  }
  const { run } = loaded;
  const facts: [Key, string][] = [
    ['w02.file', loaded.fileName],
    ['w02.created', f.date(run.created)],
    ['w02.interpreter', `${show(run.environment.interpreter)} ${show(run.environment.version)}`.trim()],
    ['w02.instances', f.int(run.instances.length)],
    ['w02.totalTime', f.dur(run.summary.total_time_seconds)],
    ['w02.schema', String(run.schema_version)],
  ];
  const active = activeSlot === slot;
  const button =
    'inline-flex h-9 items-center rounded-md border border-border bg-background px-3.5 text-sm font-medium text-foreground hover:bg-accent';
  return (
    <WidgetCard id={`W-02-${slot}`} kind="plain" title={title}>
      <div className="space-y-3">
        <Notice tone="good">{t('w02.valid')}</Notice>
        <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
          {facts.map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-muted-foreground">{t(key)}</dt>
              <dd className="text-foreground break-all">{value}</dd>
            </div>
          ))}
          <div className="contents">
            <dt className="text-muted-foreground">{t('w02.algorithms')}</dt>
            <dd className="text-foreground flex flex-wrap gap-1.5">
              {run.algorithms.map((a) => (
                <AlgoChip key={a} id={a} />
              ))}
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          {active ? (
            <Link href={ROUTES.benchmark} className={button}>
              {t('w02.open')}
            </Link>
          ) : (
            <button type="button" className={button} onClick={() => setActive(slot)}>
              {t('w02.activate')}
            </button>
          )}
          <button type="button" className={button} onClick={() => remove(slot)}>
            {t('w02.remove')}
          </button>
        </div>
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
};

export function LoadView() {
  const { t } = useLabels();
  const { runs, ready } = useRuns();
  const [failures, setFailures] = useState<Failure[]>([]);
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.load.intro')} hint={t('page.load.hint')} />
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
      {ready && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {SLOTS.map((slot) => (
            <W02RunCard key={slot} slot={slot} loaded={runs[slot]} />
          ))}
        </div>
      )}
    </div>
  );
}
