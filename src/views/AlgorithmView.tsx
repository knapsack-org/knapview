import { Fragment } from 'react';
import { Histogram } from '@/charts/Histogram';
import { ScatterChart } from '@/charts/ScatterChart';
import {
  AlgoChip,
  Badge,
  Bar,
  EmptyState,
  FamilyChip,
  Grid,
  Notice,
  PageTitle,
  Select,
} from '@/components/bits';
import { DataTable, tableData, type Column } from '@/components/DataTable';
import { WidgetCard } from '@/components/WidgetCard';
import { detailBool, detailNum, show } from '@/data/normalize';
import type { FamilySummary, Run } from '@/data/schema';
import { algoColor, algoShort, familyColor, familyShape } from '@/domain/colors';
import { algoDescription, algoLabel, isQuboLike, rows, wallTime, type Row } from '@/domain/selectors';
import { countBy, finite, max, mean, min } from '@/domain/stats';
import { Link, ROUTES, algorithmHref, instanceHref, useNavigate, useQueryParam } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { useLabels } from './common';

interface P {
  run: Run;
  algo: string;
}

/** W-50 — identity: the optimal count as headline, the other key figures as a fact list. */
export function W30Identity({ run, algo }: P) {
  const { t, f } = useLabels();
  const go = useNavigate();
  const s = run.summary.algorithms[algo];
  const n = run.instances.length;
  const fact = (label: string, value: string, extra?: string) => (
    <div className="border-border flex items-baseline justify-between gap-4 border-b py-3 text-sm last:border-b-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">
        <span className="text-foreground text-lg font-semibold tabular-nums">{value}</span>
        {extra && <span className="text-muted-foreground"> · {extra}</span>}
      </dd>
    </div>
  );
  return (
    <WidgetCard
      id="W-50"
      kind="plain"
      title={
        <>
          <AlgoChip id={algo} /> {algoLabel(run, algo)}{' '}
          <Badge>{s?.exact ? t('w50.exact') : t('w50.heuristic')}</Badge>
        </>
      }
    >
      {algoDescription(run, algo) && (
        <p className="text-muted-foreground mb-4 max-w-prose text-sm">{algoDescription(run, algo)}</p>
      )}
      <div className="mb-4">
        <Select
          label={t('col.algorithm')}
          value={algo}
          options={run.algorithms.map((a) => ({ value: a, label: `${algoShort(a)} — ${algoLabel(run, a)}` }))}
          onChange={(a) => go(algorithmHref(a))}
        />
      </div>
      <div className="grid items-start gap-6 md:grid-cols-2 md:gap-8">
        <div className="flex flex-col gap-2.5">
          <div className="text-muted-foreground text-sm">{t('w50.optimalFound')}</div>
          <div className="text-foreground text-4xl font-semibold tabular-nums">
            {f.int(s?.num_optimal)}{' '}
            <span className="text-muted-foreground text-xl font-medium">
              {t('w50.ofInstances', { n: f.int(n) })}
            </span>
          </div>
          <Bar value={n > 0 ? (s?.num_optimal ?? 0) / n : 0} color={algoColor(algo)} />
          <div className="text-muted-foreground text-sm">
            {t('col.proven')}: {f.int(s?.num_proven_optimal)}
          </div>
        </div>
        <dl>
          {fact(t('col.meanGap'), f.pct(s?.mean_gap_percent), `${t('w50.max')} ${f.pct(s?.max_gap_percent)}`)}
          {fact(
            t('col.medianTime'),
            f.dur(s?.median_wall_time_s),
            `${t('w50.max')} ${f.dur(s?.max_wall_time_s)}`,
          )}
          {fact(t('col.medianMemory'), f.bytes(s?.median_working_memory_bytes))}
        </dl>
      </div>
    </WidgetCard>
  );
}

/** W-51 — histogram of the gaps (replaced by a statement when every gap is zero). */
export function W31GapHistogram({ run, algo }: P) {
  const { t, f, noData } = useLabels();
  const rs = rows(run, algo);
  const gaps = finite(rs.map((r) => r.res.gap_percent));
  const allZero = gaps.length > 0 && gaps.every((g) => g === 0);
  return (
    <WidgetCard
      id="W-51"
      kind={allZero ? 'plain' : 'chart'}
      title={t('w51.title')}
      data={{
        columns: [t('col.instance'), t('axis.gap')],
        rows: rs.map((r) => [r.inst.id, r.res.gap_percent]),
      }}
    >
      {allZero ? (
        <Notice tone="good">{t('w51.allOptimal', { n: gaps.length })}</Notice>
      ) : (
        <Histogram
          values={gaps}
          color={algoColor(algo)}
          xLabel={t('axis.gap')}
          yLabel={t('axis.instances')}
          format={(v) => f.num(v, 2)}
          ariaLabel={t('w51.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-52 — time against size, by family. */
export function W32TimeVsSize({ run, algo }: P) {
  const { t, f, family, noData, familyLegend } = useLabels();
  const go = useNavigate();
  const rs = rows(run, algo);
  return (
    <WidgetCard
      id="W-52"
      title={t('w52.title')}
      logToggle
      data={{
        columns: [t('col.instance'), t('col.family'), t('axis.items'), `${t('axis.time')} (s)`],
        rows: rs.map((r) => [r.inst.id, r.inst.family, r.inst.n, wallTime(r.res)]),
      }}
    >
      {({ log }) => (
        <ScatterChart
          points={rs.map((r) => ({
            key: String(r.inst.id),
            x: r.inst.n,
            y: wallTime(r.res),
            color: familyColor(r.inst.family),
            shape: familyShape(r.inst.family),
            tip: [
              `${t('col.instance')} ${r.inst.id}`,
              family(r.inst.family),
              `${t('axis.items')}: ${r.inst.n}`,
              `${t('axis.time')}: ${f.dur(wallTime(r.res))}`,
            ],
            onClick: () => go(instanceHref(r.inst.id)),
          }))}
          xLabel={t('axis.items')}
          yLabel={t('axis.time')}
          yLog={log}
          xFormat={(v) => f.int(v)}
          yFormat={f.dur}
          legend={familyLegend(run)}
          ariaLabel={t('w52.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-53 — per-family figures from the run summary. */
export function W33FamilyTable({ run, algo }: P) {
  const { t, f } = useLabels();
  const data = run.summary.algorithms[algo]?.by_family ?? [];
  const columns: Column<FamilySummary>[] = [
    {
      key: 'family',
      header: t('col.family'),
      value: (r) => r.family,
      cell: (r) => <FamilyChip id={r.family} />,
    },
    {
      key: 'count',
      header: t('axis.instances'),
      align: 'right',
      value: (r) => r.count,
      cell: (r) => f.int(r.count),
    },
    {
      key: 'opt',
      header: t('col.optimal'),
      align: 'right',
      value: (r) => r.num_optimal,
      cell: (r) => f.int(r.num_optimal),
    },
    {
      key: 'gap',
      header: t('col.meanGap'),
      align: 'right',
      value: (r) => r.mean_gap_percent,
      cell: (r) => f.pct(r.mean_gap_percent),
    },
    {
      key: 'time',
      header: t('col.meanTime'),
      align: 'right',
      value: (r) => r.mean_wall_time_s,
      cell: (r) => f.dur(r.mean_wall_time_s),
    },
    {
      key: 'maxTime',
      header: t('col.maxTime'),
      align: 'right',
      value: (r) => r.max_wall_time_s,
      cell: (r) => f.dur(r.max_wall_time_s),
    },
    {
      key: 'mem',
      header: t('col.meanMemory'),
      align: 'right',
      value: (r) => r.mean_working_memory_bytes,
      cell: (r) => f.bytes(r.mean_working_memory_bytes),
    },
  ];
  return (
    <WidgetCard id="W-53" kind="table" title={t('w53.title')} data={tableData(columns, data)}>
      <DataTable
        roomy
        columns={columns}
        rows={data}
        rowKey={(r) => r.family}
        sortLabel={t('common.sortBy')}
        empty={t('common.noData')}
      />
    </WidgetCard>
  );
}

interface DetailStat {
  key: string;
  count: number;
  min: number | null;
  mean: number | null;
  max: number | null;
}

/** Numeric `details` keys of an algorithm, whatever they are (N-2, open question 3). */
function detailStats(rs: Row[]): DetailStat[] {
  const keys = new Set<string>();
  for (const r of rs)
    for (const [k, v] of Object.entries(r.res.details)) if (typeof v === 'number') keys.add(k);
  return [...keys].sort().map((key) => {
    const values = rs.map((r) => detailNum(r.res.details, key));
    return { key, count: finite(values).length, min: min(values), mean: mean(values), max: max(values) };
  });
}

/** W-54 — what is specific to the algorithm, driven by the keys found in `details`. */
export function W34Specifics({ run, algo }: P) {
  const { t, f, family, noData, familyLegend } = useLabels();
  const go = useNavigate();
  const rs = rows(run, algo);
  const has = (key: string) => rs.some((r) => key in r.res.details);
  const stats = detailStats(rs);
  const timeKey = (k: string) => k.endsWith('_time_s');
  const columns: Column<DetailStat>[] = [
    {
      key: 'key',
      header: t('col.field'),
      value: (r) => r.key,
      // Field names are long: they may break after an underscore.
      cell: (r) => (
        <span className="font-mono whitespace-normal">
          {r.key.split(/(?<=_)/).map((part, i) => (
            <Fragment key={i}>
              {part}
              <wbr />
            </Fragment>
          ))}
        </span>
      ),
    },
    { key: 'count', header: t('axis.instances'), align: 'right', value: (r) => r.count },
    {
      key: 'min',
      header: t('stat.min'),
      align: 'right',
      value: (r) => r.min,
      cell: (r) => (timeKey(r.key) ? f.dur(r.min) : f.num(r.min, 3)),
    },
    {
      key: 'mean',
      header: t('stat.mean'),
      align: 'right',
      value: (r) => r.mean,
      cell: (r) => (timeKey(r.key) ? f.dur(r.mean) : f.num(r.mean, 3)),
    },
    {
      key: 'max',
      header: t('stat.max'),
      align: 'right',
      value: (r) => r.max,
      cell: (r) => (timeKey(r.key) ? f.dur(r.max) : f.num(r.max, 3)),
    },
  ];

  const scatter = (xOf: (r: Row) => number, yKey: string, xLabel: string, yLabel: string, yLog: boolean) => (
    <ScatterChart
      points={rs.map((r) => ({
        key: String(r.inst.id),
        x: xOf(r),
        y: detailNum(r.res.details, yKey),
        color: familyColor(r.inst.family),
        shape: familyShape(r.inst.family),
        tip: [
          `${t('col.instance')} ${r.inst.id}`,
          family(r.inst.family),
          `${xLabel}: ${f.int(xOf(r))}`,
          `${yLabel}: ${f.int(detailNum(r.res.details, yKey))}`,
        ],
        onClick: () => go(instanceHref(r.inst.id)),
      }))}
      xLabel={xLabel}
      yLabel={yLabel}
      yLog={yLog}
      xFormat={(v) => f.int(v)}
      yFormat={(v) => f.int(v)}
      legend={familyLegend(run)}
      height={280}
      ariaLabel={`${t('w54.title')} — ${yLabel}`}
      noData={noData}
    />
  );

  const limitReached = rs.filter((r) => detailBool(r.res.details, 'node_limit_reached') === true).length;
  const statuses = [...countBy(rs, (r) => show(r.res.details.status))].sort((a, b) => b[1] - a[1]);
  const solvers = [...new Set(rs.map((r) => show(r.res.details.solver)).filter(Boolean))];
  const hasChart = has('table_cells') || has('nodes');

  return (
    <WidgetCard
      id="W-54"
      kind={hasChart ? 'chart' : 'table'}
      title={t('w54.title')}
      logToggle={has('nodes')}
      data={tableData(columns, stats)}
    >
      {({ log }) => (
        <div className="space-y-3">
          {has('table_cells') &&
            scatter(
              (r) => r.inst.n * r.inst.capacity,
              'table_cells',
              t('w54.nTimesCapacity'),
              t('w54.tableCells'),
              false,
            )}
          {has('nodes') && (
            <>
              {scatter((r) => r.inst.n, 'nodes', t('axis.items'), t('w54.nodes'), log)}
              <Notice tone={limitReached > 0 ? 'warning' : 'good'}>
                {limitReached > 0 ? t('w54.limitReached', { n: limitReached }) : t('w54.limitNotReached')}
              </Notice>
            </>
          )}
          {(has('solver') || has('status')) && (
            <Notice>
              {t('w54.solver')}: {solvers.join(', ') || f.na} · {t('w54.status')}:{' '}
              {statuses.map(([code, count]) => `${code || f.na} × ${count}`).join(', ')}
            </Notice>
          )}
          {isQuboLike(run, algo) && (
            <Notice>
              {t('w54.quboHint')}{' '}
              <Link href={ROUTES.compareAlgorithms} className="underline">
                {t('page.qubo.title')}
              </Link>
            </Notice>
          )}
          <DataTable
            roomy
            columns={columns}
            rows={stats}
            rowKey={(r) => r.key}
            sortLabel={t('common.sortBy')}
            empty={t('w54.noDetails')}
          />
        </div>
      )}
    </WidgetCard>
  );
}

/** W-55 — hardest instances: largest gap first, then longest time. */
export function W35Hardest({ run, algo }: P) {
  const { t, f } = useLabels();
  const hardest = [...rows(run, algo)]
    .sort(
      (a, b) =>
        (b.res.gap_percent ?? 0) - (a.res.gap_percent ?? 0) ||
        (wallTime(b.res) ?? 0) - (wallTime(a.res) ?? 0),
    )
    .slice(0, 10);
  const columns: Column<Row>[] = [
    {
      key: 'id',
      header: t('col.instance'),
      align: 'right',
      value: (r) => r.inst.id,
      cell: (r) => (
        <Link
          href={instanceHref(r.inst.id)}
          className="decoration-muted-foreground underline underline-offset-2"
        >
          {r.inst.id}
        </Link>
      ),
    },
    {
      key: 'family',
      header: t('col.family'),
      value: (r) => r.inst.family,
      cell: (r) => <FamilyChip id={r.inst.family} />,
    },
    { key: 'n', header: t('axis.items'), align: 'right', value: (r) => r.inst.n },
    {
      key: 'opt',
      header: t('col.optimum'),
      align: 'right',
      value: (r) => r.inst.optimum,
      cell: (r) => f.int(r.inst.optimum),
    },
    {
      key: 'value',
      header: t('col.value'),
      align: 'right',
      value: (r) => r.res.value,
      cell: (r) => f.int(r.res.value),
    },
    {
      key: 'gap',
      header: t('axis.gap'),
      align: 'right',
      value: (r) => r.res.gap_percent,
      cell: (r) => f.pct(r.res.gap_percent),
    },
    {
      key: 'time',
      header: t('axis.time'),
      align: 'right',
      value: (r) => wallTime(r.res),
      cell: (r) => f.dur(wallTime(r.res)),
    },
  ];
  return (
    <WidgetCard id="W-55" kind="table" title={t('w55.title')} data={tableData(columns, hardest)}>
      <DataTable
        roomy
        columns={columns}
        rows={hardest}
        rowKey={(r) => String(r.inst.id)}
        sortLabel={t('common.sortBy')}
        empty={t('common.noData')}
      />
    </WidgetCard>
  );
}

export function AlgorithmView() {
  const { t } = useLabels();
  const { active, activeFull } = useRuns();
  const wanted = useQueryParam('id');
  if (!active) return <EmptyState />;
  const { run } = active;
  const algo = wanted && run.algorithms.includes(wanted) ? wanted : run.algorithms[0];
  return (
    <div className="space-y-6">
      <PageTitle selection />
      {wanted && wanted !== algo && (
        <Notice tone="warning">
          {t(
            activeFull?.run.algorithms.includes(wanted) ? 'page.algorithm.hidden' : 'page.algorithm.unknown',
            { id: wanted },
          )}
        </Notice>
      )}
      <W30Identity run={run} algo={algo} />
      <Grid>
        <W31GapHistogram run={run} algo={algo} />
        <W32TimeVsSize run={run} algo={algo} />
      </Grid>
      <Grid>
        <W34Specifics run={run} algo={algo} />
        <div className="space-y-6">
          <W33FamilyTable run={run} algo={algo} />
          <W35Hardest run={run} algo={algo} />
        </div>
      </Grid>
    </div>
  );
}
