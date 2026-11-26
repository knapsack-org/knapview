import { DEFAULT_CORRELATION, runUseCase } from '@/api/types';
import { Histogram } from '@/charts/Histogram';
import { AlgoChip, Bar, EmptyState, Notice, PageTitle } from '@/components/bits';
import {
  AlgorithmsConfig,
  EnvironmentsConfig,
  InstanceSummary,
  UseCasePreview,
  algoItemsOfRun,
  envInfoOfRun,
} from '@/components/config';
import { DataTable, type Column } from '@/components/DataTable';
import { Icon } from '@/components/Icon';
import { WidgetCard } from '@/components/WidgetCard';
import type { Run } from '@/data/schema';
import { INSTANCE, algoColor } from '@/domain/colors';
import { consistency } from '@/domain/selectors';
import { Link, ROUTES, algorithmHref } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { useLabels } from './common';

interface P {
  run: Run;
}

/**
 * W-20 — run facts and consistency in the header, then a scoreboard with one row per algorithm (FR-10).
 * `run` holds every algorithm; the ones the analysis pages show are chosen in W-14 on the Dataset page.
 */
export function W10RunSummary({ run }: P) {
  const { t, f } = useLabels();
  const { active } = useRuns();
  const n = run.instances.length;
  const issues = consistency(run);
  const s = (a: string) => run.summary.algorithms[a];
  const ok = issues.length === 0;
  const fact = (value: string, unit: string) => (
    <span>
      <span className="text-foreground font-semibold tabular-nums">{value}</span> {unit}
    </span>
  );
  const columns: Column<string>[] = [
    {
      key: 'id',
      header: t('col.algorithm'),
      value: (a) => a,
      cell: (a) => (
        <Link href={algorithmHref(a)} className="rounded-sm underline-offset-2 hover:underline">
          <AlgoChip id={a} />
        </Link>
      ),
    },
    { key: 'type', header: t('w20.type'), value: (a) => (s(a)?.exact ? t('w50.exact') : t('w50.heuristic')) },
    {
      key: 'opt',
      header: t('col.optimal'),
      value: (a) => s(a)?.num_optimal ?? null,
      cell: (a) => (
        <div className="flex min-w-40 items-center gap-3">
          <div className="flex-1">
            <Bar value={n > 0 ? (s(a)?.num_optimal ?? 0) / n : 0} color={algoColor(a)} />
          </div>
          <span className="whitespace-nowrap tabular-nums">
            {f.int(s(a)?.num_optimal)} / {f.int(n)}
          </span>
        </div>
      ),
    },
    {
      key: 'meanGap',
      header: t('col.meanGap'),
      align: 'right',
      value: (a) => s(a)?.mean_gap_percent ?? null,
      cell: (a) => f.pct(s(a)?.mean_gap_percent),
    },
    {
      key: 'medTime',
      header: t('col.medianTime'),
      align: 'right',
      value: (a) => s(a)?.median_wall_time_s ?? null,
      cell: (a) => f.dur(s(a)?.median_wall_time_s),
    },
  ];
  return (
    <WidgetCard id="W-20" kind="plain" title={t('w20.title')}>
      <div className="text-muted-foreground mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        {fact(f.int(n), t('w20.unitInstances'))}
        {fact(f.dur(run.summary.total_time_seconds), t('w20.unitTime'))}
        {fact(f.int(run.algorithms.length), t('w20.unitAlgorithms'))}
        {active && active.run.algorithms.length < run.algorithms.length && (
          <Link
            href={`${ROUTES.active}#W-14-title`}
            className="hover:text-foreground underline underline-offset-2"
          >
            {t('w20.hiddenCount', { n: run.algorithms.length - active.run.algorithms.length })}
          </Link>
        )}
        <span
          className={`inline-flex items-center gap-1.5 font-medium ${ok ? 'text-success' : 'text-warning'}`}
        >
          <Icon name={ok ? 'check' : 'alert'} size={16} />
          {ok ? t('w20.ok') : t('w20.issues', { n: issues.length })}
        </span>
      </div>
      <DataTable
        columns={columns}
        rows={run.algorithms}
        rowKey={(a) => a}
        sortLabel={t('common.sortBy')}
        empty={t('common.noData')}
      />
      {!ok && (
        <div className="mt-3">
          <Notice tone="warning">
            {t('w20.inconsistent', { n: issues.length })}{' '}
            {issues
              .slice(0, 6)
              .map(
                (i) =>
                  `${i.algo ? `${i.algo}.` : ''}${i.field}: ${f.num(i.summary, 6)} ≠ ${f.num(i.computed, 6)}`,
              )
              .join(' · ')}
          </Notice>
        </div>
      )}
    </WidgetCard>
  );
}

/**
 * W-14 — the active dataset in the layout of W-11: its instances (read only), the environment the analysis pages
 * use (one of the loaded runs) and the algorithms they show (ADR 0012).
 */
export function W02ActiveDataset() {
  const { t } = useLabels();
  const { runs, activeSlot, activeFull, datasetSlots, setActive, setShown, hidden } = useRuns();
  const run = activeFull?.run;
  if (!run)
    return (
      <WidgetCard id="W-14" kind="plain" title={t('w14.name')}>
        <p className="text-muted-foreground py-6 text-center text-sm">{t('w14.empty')}</p>
      </WidgetCard>
    );
  const section = 'text-foreground mb-3 text-sm font-semibold';
  return (
    <WidgetCard id="W-14" kind="plain" title={t('w14.name')}>
      <div className="space-y-8">
        <section>
          <h3 className={section}>{t('w11.instances')}</h3>
          <InstanceSummary
            useCase={runUseCase(run)}
            values={run.instance_config}
            correlation={run.instance_config.correlation ?? DEFAULT_CORRELATION}
            footnote={t('cfg.seed', { seed: run.instance_config.seed })}
          />
          <UseCasePreview useCase={runUseCase(run)} />
        </section>
        <section>
          {/* The table's first cell names the section; the heading stays for screen readers. */}
          <h3 className="sr-only">{t('w11.environments')}</h3>
          <EnvironmentsConfig
            mode="select"
            single
            envs={datasetSlots.flatMap((slot) => {
              const loaded = runs[slot];
              return loaded ? [envInfoOfRun(slot, loaded.run, loaded.fileName)] : [];
            })}
            selected={activeSlot ? [activeSlot] : []}
            onToggle={(slot, on) => on && setActive(slot)}
            hint={t('w14.envHint')}
          />
        </section>
        <section>
          <h3 className={section}>{t('w11.algorithms')}</h3>
          <AlgorithmsConfig
            mode="select"
            items={algoItemsOfRun(run)}
            selected={run.algorithms.filter((a) => !hidden.has(a))}
            onToggle={setShown}
            onSelectAll={() => run.algorithms.forEach((a) => setShown(a, true))}
            onClear={() => run.algorithms.forEach((a) => a !== run.reference_algorithm && setShown(a, false))}
            hint={t('w14.algorithmsHint')}
          />
        </section>
      </div>
    </WidgetCard>
  );
}

/** W-22 — distribution of the instance sizes. */
export function W15Sizes({ run }: P) {
  const { t, f, noData } = useLabels();
  return (
    <WidgetCard
      id="W-22"
      title={t('w22.title')}
      data={{ columns: [t('col.instance'), t('axis.items')], rows: run.instances.map((i) => [i.id, i.n]) }}
    >
      <Histogram
        values={run.instances.map((i) => i.n)}
        thresholds={10}
        color={INSTANCE}
        xLabel={t('axis.items')}
        yLabel={t('axis.instances')}
        format={(v) => f.int(v)}
        height={240}
        ariaLabel={t('w22.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** Active: the dataset the analysis pages use (W-14), then the sizes of its instances (W-22). */
export function ActiveView() {
  const { t } = useLabels();
  const { active, ready } = useRuns();
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.active.intro')} hint={t('page.active.hint')} />
      {ready ? <W02ActiveDataset /> : <EmptyState />}
      {active && <W15Sizes run={active.run} />}
    </div>
  );
}
