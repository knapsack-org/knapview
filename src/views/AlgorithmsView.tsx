'use client';

import { BarChart } from '@/charts/BarChart';
import { BoxPlot } from '@/charts/BoxPlot';
import { LineChart } from '@/charts/LineChart';
import { ScatterChart } from '@/charts/ScatterChart';
import { AlgoChip, EmptyState, Grid, PageTitle } from '@/components/bits';
import { AlgorithmsConfig } from '@/components/config';
import { DataTable, tableData, type Column } from '@/components/DataTable';
import { WidgetCard } from '@/components/WidgetCard';
import { flatten } from '@/data/normalize';
import type { Run } from '@/data/schema';
import { STATUS, algoColor, algoShape } from '@/domain/colors';
import { algoLabel, familyStats, outcome, rows, sizeBins, timeBySize, wallTime } from '@/domain/selectors';
import { finite } from '@/domain/stats';
import { Link, algorithmHref } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { W10RunSummary } from './BenchmarkView';
import { algoCategories, algoChipLabel, algoGroupLabel, algoSeries, useLabels } from './common';

interface P {
  run: Run;
}

/** W-30 — summary table, one row per algorithm. */
export function W20SummaryTable({ run }: P) {
  const { t, f, yesNo } = useLabels();
  const s = (a: string) => run.summary.algorithms[a];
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
    { key: 'label', header: t('col.method'), value: (a) => algoLabel(run, a) },
    {
      key: 'exact',
      header: t('col.exact'),
      value: (a) => s(a)?.exact ?? null,
      cell: (a) => yesNo(s(a)?.exact),
    },
    {
      key: 'opt',
      header: t('col.optimal'),
      align: 'right',
      value: (a) => s(a)?.num_optimal ?? null,
      cell: (a) => f.int(s(a)?.num_optimal),
    },
    {
      key: 'proven',
      header: t('col.proven'),
      align: 'right',
      value: (a) => s(a)?.num_proven_optimal ?? null,
      cell: (a) => f.int(s(a)?.num_proven_optimal),
    },
    {
      key: 'feasible',
      header: t('col.feasible'),
      align: 'right',
      value: (a) => s(a)?.num_feasible ?? null,
      cell: (a) => f.int(s(a)?.num_feasible),
    },
    {
      key: 'meanGap',
      header: t('col.meanGap'),
      align: 'right',
      value: (a) => s(a)?.mean_gap_percent ?? null,
      cell: (a) => f.pct(s(a)?.mean_gap_percent),
    },
    {
      key: 'maxGap',
      header: t('col.maxGap'),
      align: 'right',
      value: (a) => s(a)?.max_gap_percent ?? null,
      cell: (a) => f.pct(s(a)?.max_gap_percent),
    },
    {
      key: 'medTime',
      header: t('col.medianTime'),
      align: 'right',
      value: (a) => s(a)?.median_wall_time_s ?? null,
      cell: (a) => f.dur(s(a)?.median_wall_time_s),
    },
    {
      key: 'maxTime',
      header: t('col.maxTime'),
      align: 'right',
      value: (a) => s(a)?.max_wall_time_s ?? null,
      cell: (a) => f.dur(s(a)?.max_wall_time_s),
    },
    {
      key: 'totTime',
      header: t('col.totalTime'),
      align: 'right',
      value: (a) => s(a)?.total_wall_time_s ?? null,
      cell: (a) => f.dur(s(a)?.total_wall_time_s),
    },
    {
      key: 'mem',
      header: t('col.medianMemory'),
      align: 'right',
      value: (a) => s(a)?.median_working_memory_bytes ?? null,
      cell: (a) => f.bytes(s(a)?.median_working_memory_bytes),
    },
    {
      key: 'ops',
      header: t('col.meanOperations'),
      align: 'right',
      value: (a) => s(a)?.mean_operations ?? null,
      cell: (a) =>
        s(a)?.mean_operations == null
          ? f.na
          : `${f.num(s(a)?.mean_operations, 0)} ${s(a)?.operations_unit ?? ''}`,
    },
  ];
  return (
    <WidgetCard id="W-30" kind="table" title={t('w30.title')} data={tableData(columns, run.algorithms)}>
      <DataTable
        columns={columns}
        rows={run.algorithms}
        rowKey={(a) => a}
        sortLabel={t('common.sortBy')}
        empty={t('common.noData')}
      />
    </WidgetCard>
  );
}

/** W-33 — outcome per algorithm: optimal / feasible but not optimal / infeasible. */
export function W21Outcome({ run }: P) {
  const { t, f, noData } = useLabels();
  const series = [
    { key: 'optimal', label: t('status.optimal'), color: STATUS.good },
    { key: 'feasibleNotOptimal', label: t('status.feasible'), color: STATUS.warning },
    { key: 'infeasible', label: t('status.infeasible'), color: STATUS.critical },
  ];
  const o = Object.fromEntries(run.algorithms.map((a) => [a, outcome(run, a)]));
  return (
    <WidgetCard
      id="W-33"
      title={t('w33.title')}
      data={{
        columns: [t('col.algorithm'), ...series.map((s) => s.label)],
        rows: run.algorithms.map((a) => [a, o[a].optimal, o[a].feasibleNotOptimal, o[a].infeasible]),
      }}
    >
      <BarChart
        categories={algoCategories(run)}
        series={series}
        value={(a, k) => o[a]?.[k as keyof (typeof o)[string]] ?? 0}
        mode="stacked"
        axisLabel={t('axis.instances')}
        format={(v) => f.int(v)}
        ariaLabel={t('w33.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-34 — gap distribution per algorithm. */
export function W22GapDistribution({ run }: P) {
  const { t, f, noData, statLabels } = useLabels();
  return (
    <WidgetCard
      id="W-34"
      title={t('w34.title')}
      data={{
        columns: [t('col.instance'), ...run.algorithms],
        rows: run.instances.map((i) => [
          i.id,
          ...run.algorithms.map((a) => i.results[a]?.gap_percent ?? null),
        ]),
      }}
    >
      <BoxPlot
        groups={run.algorithms.map((a) => ({
          key: a,
          ...algoGroupLabel(a),
          color: algoColor(a),
          values: finite(rows(run, a).map((r) => r.res.gap_percent)),
        }))}
        axisLabel={t('axis.gap')}
        format={(v) => f.num(v, 2)}
        ariaLabel={t('w34.title')}
        noData={noData}
        statLabels={statLabels}
      />
    </WidgetCard>
  );
}

/** W-35 — wall-time distribution per algorithm. */
export function W23TimeDistribution({ run }: P) {
  const { t, f, noData, statLabels } = useLabels();
  return (
    <WidgetCard
      id="W-35"
      title={t('w35.title')}
      logToggle
      data={{
        columns: [t('col.instance'), ...run.algorithms.map((a) => `${a} (s)`)],
        rows: run.instances.map((i) => [i.id, ...run.algorithms.map((a) => wallTime(i.results[a]))]),
      }}
    >
      {({ log }) => (
        <BoxPlot
          groups={run.algorithms.map((a) => ({
            key: a,
            ...algoGroupLabel(a),
            color: algoColor(a),
            values: finite(rows(run, a).map((r) => wallTime(r.res))),
          }))}
          log={log}
          axisLabel={t('axis.time')}
          format={f.dur}
          ariaLabel={t('w35.title')}
          noData={noData}
          statLabels={statLabels}
        />
      )}
    </WidgetCard>
  );
}

/** Mean gap and mean time per family and algorithm: the shared inputs of W-37 and W-38. */
function useFamilyStats(run: Run) {
  const { familyCategories } = useLabels();
  const stats = Object.fromEntries(run.algorithms.map((a) => [a, familyStats(run, a)]));
  const get = (fam: string, a: string) => stats[a]?.find((s) => s.family === fam);
  return { cats: familyCategories(run), get };
}

/** W-37 — mean gap per family and algorithm. */
export function W34MeanGapPerFamily({ run }: P) {
  const { t, f, noData } = useLabels();
  const { cats, get } = useFamilyStats(run);
  return (
    <WidgetCard
      id="W-37"
      title={t('w37.title')}
      data={{
        columns: [t('col.family'), t('col.algorithm'), t('axis.meanGap')],
        rows: cats.flatMap((c) => run.algorithms.map((a) => [c.key, a, get(c.key, a)?.meanGap ?? null])),
      }}
    >
      <BarChart
        categories={cats}
        series={algoSeries(run.algorithms)}
        value={(fam, a) => get(fam, a)?.meanGap ?? null}
        axisLabel={t('axis.meanGap')}
        format={(v) => f.num(v, 2)}
        ariaLabel={t('w37.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-38 — mean wall time per family and algorithm. */
export function W35MeanTimePerFamily({ run }: P) {
  const { t, f, noData } = useLabels();
  const { cats, get } = useFamilyStats(run);
  return (
    <WidgetCard
      id="W-38"
      title={t('w38.title')}
      logToggle
      data={{
        columns: [t('col.family'), t('col.algorithm'), `${t('axis.meanTime')} (s)`],
        rows: cats.flatMap((c) => run.algorithms.map((a) => [c.key, a, get(c.key, a)?.meanTime ?? null])),
      }}
    >
      {({ log }) => (
        <BarChart
          categories={cats}
          series={algoSeries(run.algorithms)}
          value={(fam, a) => get(fam, a)?.meanTime ?? null}
          log={log}
          axisLabel={t('axis.meanTime')}
          format={f.dur}
          ariaLabel={t('w38.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-36 — scaling: median time against instance size. */
export function W25Scaling({ run }: P) {
  const { t, f, noData } = useLabels();
  const bins = sizeBins(run);
  const series = run.algorithms.map((a) => ({
    key: a,
    ...algoChipLabel(a),
    color: algoColor(a),
    shape: algoShape(a),
    points: timeBySize(run, a, bins).map((p) => ({
      x: p.bin.mid,
      y: p.median,
      tip: [
        a,
        `${t('axis.items')}: ${p.bin.label}`,
        `${t('axis.medianTime')}: ${f.dur(p.median)}`,
        `${t('axis.instances')}: ${p.count}`,
      ],
    })),
  }));
  return (
    <WidgetCard
      id="W-36"
      title={t('w36.title')}
      logToggle
      data={{
        columns: [t('axis.items'), ...run.algorithms.map((a) => `${a} (s)`)],
        rows: bins.map((b, i) => [b.label, ...series.map((s) => s.points[i]?.y ?? null)]),
      }}
    >
      {({ log }) => (
        <LineChart
          series={series}
          xLabel={t('axis.items')}
          yLabel={t('axis.medianTime')}
          yLog={log}
          xTicks={bins.map((b) => ({ value: b.mid, label: b.label }))}
          xFormat={(v) => f.int(v)}
          yFormat={f.dur}
          ariaLabel={t('w36.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-39 — median working memory per algorithm. */
export function W37MedianMemory({ run }: P) {
  const { t, f, noData } = useLabels();
  const s = (a: string) => run.summary.algorithms[a];
  return (
    <WidgetCard
      id="W-39"
      title={t('w39.title')}
      logToggle
      data={{
        columns: [t('col.algorithm'), t('col.medianMemory')],
        rows: run.algorithms.map((a) => [a, s(a)?.median_working_memory_bytes ?? null]),
      }}
    >
      {({ log }) => (
        <BarChart
          categories={algoCategories(run)}
          series={[{ key: 'm', label: t('col.medianMemory'), color: algoColor('') }]}
          value={(a) => s(a)?.median_working_memory_bytes ?? null}
          horizontal
          log={log}
          showValues
          axisLabel={t('col.medianMemory')}
          format={f.bytes}
          ariaLabel={t('w39.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-40 — operation counts per algorithm. */
export function W38Operations({ run }: P) {
  const { t, f } = useLabels();
  const s = (a: string) => run.summary.algorithms[a];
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
    {
      key: 'mean',
      header: t('col.meanOperations'),
      align: 'right',
      value: (a) => s(a)?.mean_operations ?? null,
      cell: (a) => f.num(s(a)?.mean_operations, 0),
    },
    {
      key: 'max',
      header: t('col.maxOperations'),
      align: 'right',
      value: (a) => s(a)?.max_operations ?? null,
      cell: (a) => f.int(s(a)?.max_operations),
    },
    {
      key: 'unit',
      header: t('col.unit'),
      value: (a) => s(a)?.operations_unit ?? null,
      cell: (a) => <span className="text-muted-foreground">{s(a)?.operations_unit ?? f.na}</span>,
    },
  ];
  return (
    <WidgetCard
      id="W-40"
      kind="plain"
      title={t('w40.title')}
      data={{
        columns: [t('col.algorithm'), t('col.meanOperations'), t('col.maxOperations'), t('col.unit')],
        rows: run.algorithms.map((a) => [
          a,
          s(a)?.mean_operations ?? null,
          s(a)?.max_operations ?? null,
          s(a)?.operations_unit ?? null,
        ]),
      }}
    >
      <DataTable
        columns={columns}
        rows={run.algorithms}
        rowKey={(a) => a}
        sortLabel={t('common.sortBy')}
        empty={t('common.noData')}
      />
    </WidgetCard>
  );
}

/** Keys of the per-algorithm settings blocks of `parameters`: every algorithm block has `repeats`. */
/** W-41 — the settings each algorithm ran with (the seed and the instance settings are in W-21). */
export function W23AlgorithmsConfig({ run }: P) {
  const { t } = useLabels();
  const block = (id: string) => {
    const v = run.parameters[id];
    return v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  };
  const items = run.algorithms.map((id) => {
    const info = run.algorithm_info.find((a) => a.id === id);
    return {
      id,
      label: info?.label ?? algoLabel(run, id),
      reference: info?.reference ?? id === run.reference_algorithm,
      settings: Object.entries(flatten(block(id))),
    };
  });
  return (
    <WidgetCard id="W-41" kind="plain" title={t('w41.title')}>
      <AlgorithmsConfig mode="read_only" items={items} />
    </WidgetCard>
  );
}

/** W-31 — quality vs time, one point per algorithm (headline chart). */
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
      id="W-31"
      title={t('w31.title')}
      subtitle={t('w31.subtitle')}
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
          ariaLabel={t('w31.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-32 — ranking by median time. */
export function W13Ranking({ run }: P) {
  const { t, f, noData } = useLabels();
  const ranked = run.summary.ranking_by_median_time.filter((a) => run.algorithms.includes(a));
  const order = [...ranked, ...run.algorithms.filter((a) => !ranked.includes(a))];
  const med = (a: string) => run.summary.algorithms[a]?.median_wall_time_s ?? null;
  return (
    <WidgetCard
      id="W-32"
      title={t('w32.title')}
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
          ariaLabel={t('w32.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

export function AlgorithmsView() {
  const { t } = useLabels();
  const { active, activeFull } = useRuns();
  if (!active || !activeFull) return <EmptyState />;
  const { run } = active;
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.algorithms.intro')} hint={t('page.algorithms.hint')} selection />
      <W10RunSummary run={activeFull.run} />
      <W20SummaryTable run={run} />
      <Grid>
        <W12QualityVsTime run={run} />
        <W13Ranking run={run} />
      </Grid>
      <Grid>
        <W21Outcome run={run} />
        <W22GapDistribution run={run} />
      </Grid>
      <Grid>
        <W23TimeDistribution run={run} />
        <W25Scaling run={run} />
      </Grid>
      <Grid>
        <W34MeanGapPerFamily run={run} />
        <W35MeanTimePerFamily run={run} />
      </Grid>
      <Grid>
        <W37MedianMemory run={run} />
        <W38Operations run={run} />
      </Grid>
      <W23AlgorithmsConfig run={run} />
    </div>
  );
}
