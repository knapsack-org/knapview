'use client';

import { BarChart } from '@/charts/BarChart';
import { Histogram } from '@/charts/Histogram';
import { ScatterChart } from '@/charts/ScatterChart';
import { AlgoChip, Bar, DefTable, EmptyState, Grid, Notice, PageTitle } from '@/components/bits';
import { DataTable, type Column } from '@/components/DataTable';
import { Icon } from '@/components/Icon';
import { WidgetCard } from '@/components/WidgetCard';
import type { Run } from '@/data/schema';
import { INSTANCE, algoColor, algoShape, familyColor, familyShape } from '@/domain/colors';
import { algoLabel, consistency, families, sumWeights, trivialInstances } from '@/domain/selectors';
import { countBy } from '@/domain/stats';
import { Link, ROUTES, algorithmHref, instanceHref, useNavigate } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { algoCategories, algoChipLabel, useLabels } from './common';

interface P {
  run: Run;
}

/**
 * W-20 — run facts and consistency in the header, then a scoreboard with one row per algorithm (FR-10).
 * `run` holds every algorithm; the ones the analysis pages show are chosen in W-14 on the Simulation page.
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
    { key: 'type', header: t('w20.type'), value: (a) => (s(a)?.exact ? t('w40.exact') : t('w40.heuristic')) },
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
            href={`${ROUTES.simulation}#W-14-title`}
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

/** Keys of the per-algorithm settings blocks of `parameters`: every algorithm block has `repeats`. */
const algorithmBlocks = (parameters: Record<string, unknown>): string[] =>
  Object.keys(parameters).filter((k) => {
    const v = parameters[k];
    return v !== null && typeof v === 'object' && !Array.isArray(v) && 'repeats' in v;
  });

/** W-21 — the machine and software the run was made on. */
export function W21EnvironmentConfig({ run }: P) {
  const { t } = useLabels();
  return (
    <WidgetCard id="W-21" kind="plain" title={t('w21.title')}>
      <DefTable value={run.environment} />
    </WidgetCard>
  );
}

/** W-22 — the instance generator settings of the run (seed included). */
export function W22InstancesConfig({ run }: P) {
  const { t } = useLabels();
  return (
    <WidgetCard id="W-22" kind="plain" title={t('w22.title')}>
      <DefTable value={{ ...run.instance_config }} />
    </WidgetCard>
  );
}

/** W-23 — one settings block per algorithm (the seed and the instance settings are in W-22). */
export function W23AlgorithmsConfig({ run }: P) {
  const { t } = useLabels();
  const { seed, instances, ...rest } = run.parameters;
  void seed;
  void instances;
  return (
    <WidgetCard id="W-23" kind="plain" title={t('w23.title')}>
      <DefTable value={rest} chipKeys={algorithmBlocks(rest)} />
    </WidgetCard>
  );
}

/** W-24 — quality vs time, one point per algorithm (headline chart). */
export function W12QualityVsTime({ run }: P) {
  const { t, f, noData } = useLabels();
  const points = run.algorithms.map((a) => {
    const s = run.summary.algorithms[a];
    return {
      key: a,
      x: s?.median_wall_time_s ?? null,
      y: s?.mean_gap_percent ?? null,
      color: algoColor(a),
      shape: algoShape(a),
      label: algoChipLabel(a).label,
      labelChip: algoChipLabel(a).chip,
      tip: [
        algoLabel(run, a),
        `${t('axis.medianTime')}: ${f.dur(s?.median_wall_time_s)}`,
        `${t('axis.meanGap')}: ${f.pct(s?.mean_gap_percent)}`,
      ],
    };
  });
  return (
    <WidgetCard
      id="W-24"
      title={t('w24.title')}
      subtitle={t('w24.subtitle')}
      logToggle
      data={{
        columns: [t('col.algorithm'), `${t('axis.medianTime')} (s)`, t('axis.meanGap')],
        rows: points.map((p) => [p.key, p.x, p.y]),
      }}
    >
      {({ log }) => (
        <ScatterChart
          points={points}
          xLabel={t('axis.medianTime')}
          yLabel={t('axis.meanGap')}
          xLog={log}
          zero
          xFormat={f.dur}
          yFormat={(v) => f.num(v, 2)}
          radius={6}
          ariaLabel={t('w24.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-25 — ranking by median time. */
export function W13Ranking({ run }: P) {
  const { t, f, noData } = useLabels();
  const ranked = run.summary.ranking_by_median_time.filter((a) => run.algorithms.includes(a));
  const order = [...ranked, ...run.algorithms.filter((a) => !ranked.includes(a))];
  const med = (a: string) => run.summary.algorithms[a]?.median_wall_time_s ?? null;
  return (
    <WidgetCard
      id="W-25"
      title={t('w25.title')}
      logToggle
      data={{
        columns: [t('col.rank'), t('col.algorithm'), `${t('axis.medianTime')} (s)`],
        rows: order.map((a, i) => [i + 1, a, med(a)]),
      }}
    >
      {({ log }) => (
        <BarChart
          categories={algoCategories(run, order)}
          series={[{ key: 'time', label: t('axis.medianTime'), color: algoColor('') }]}
          value={(a) => med(a)}
          horizontal
          log={log}
          showValues
          axisLabel={t('axis.medianTime')}
          format={f.dur}
          ariaLabel={t('w25.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-26 — number of instances per family. */
export function W14Families({ run }: P) {
  const { t, f, noData, familyCategories } = useLabels();
  const counts = countBy(run.instances, (i) => i.family);
  const cats = familyCategories(run);
  return (
    <WidgetCard
      id="W-26"
      title={t('w26.title')}
      data={{
        columns: [t('col.family'), t('axis.instances')],
        rows: cats.map((c) => [c.key, counts.get(c.key) ?? 0]),
      }}
    >
      <BarChart
        categories={cats}
        series={[{ key: 'count', label: t('axis.instances'), color: algoColor('') }]}
        value={(fam) => counts.get(fam) ?? 0}
        showValues
        axisLabel={t('axis.instances')}
        format={(v) => f.int(v)}
        height={240}
        ariaLabel={t('w26.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-27 — distribution of the instance sizes. */
export function W15Sizes({ run }: P) {
  const { t, f, noData } = useLabels();
  return (
    <WidgetCard
      id="W-27"
      title={t('w27.title')}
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
        ariaLabel={t('w27.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-28 — hardness check: total weight against capacity. */
export function W16Hardness({ run }: P) {
  const { t, f, family, noData, familyLegend } = useLabels();
  const go = useNavigate();
  const trivial = trivialInstances(run).length;
  return (
    <WidgetCard
      id="W-28"
      title={t('w28.title')}
      subtitle={trivial === 0 ? t('w28.noneTrivial') : t('w28.trivial', { n: trivial })}
      data={{
        columns: [t('col.instance'), t('col.family'), t('axis.sumWeights'), t('axis.capacity')],
        rows: run.instances.map((i) => [i.id, i.family, sumWeights(i), i.capacity]),
      }}
    >
      <ScatterChart
        points={run.instances.map((i) => ({
          key: String(i.id),
          x: sumWeights(i),
          y: i.capacity,
          color: familyColor(i.family),
          shape: familyShape(i.family),
          tip: [
            `${t('col.instance')} ${i.id}`,
            family(i.family),
            `${t('axis.sumWeights')}: ${f.int(sumWeights(i))}`,
            `${t('axis.capacity')}: ${f.int(i.capacity)}`,
          ],
          onClick: () => go(instanceHref(i.id)),
        }))}
        xLabel={t('axis.sumWeights')}
        yLabel={t('axis.capacity')}
        xFormat={(v) => f.int(v)}
        yFormat={(v) => f.int(v)}
        diagonal
        zero
        legend={familyLegend(run)}
        ariaLabel={t('w28.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

export function BenchmarkView() {
  const { t } = useLabels();
  const { active, activeFull } = useRuns();
  if (!active || !activeFull) return <EmptyState />;
  const { run } = active;
  return (
    <div className="space-y-6">
      <PageTitle
        intro={t('page.benchmark.intro')}
        hint={t('page.benchmark.hint', { instances: run.instances.length, families: families(run).length })}
        selection
      />
      <W10RunSummary run={activeFull.run} />
      <Grid>
        <W12QualityVsTime run={run} />
        <W13Ranking run={run} />
      </Grid>
      <Grid>
        <W14Families run={run} />
        <W15Sizes run={run} />
      </Grid>
      <Grid>
        <W16Hardness run={run} />
        <W21EnvironmentConfig run={run} />
      </Grid>
      <Grid>
        <W22InstancesConfig run={run} />
        <W23AlgorithmsConfig run={run} />
      </Grid>
    </div>
  );
}
