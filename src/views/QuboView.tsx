import { useState } from 'react';
import { BarChart } from '@/charts/BarChart';
import { BoxPlot } from '@/charts/BoxPlot';
import { ScatterChart } from '@/charts/ScatterChart';
import { AlgoChip, ChipText, EmptyState, Grid, Notice, PageTitle, Select } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { DataTable, tableData, type Column } from '@/components/DataTable';
import { WidgetCard } from '@/components/WidgetCard';
import { detailBool, detailNum } from '@/data/normalize';
import type { Run } from '@/data/schema';
import { FEASIBILITY, TIME_BREAKDOWN, algoColor, algoShort, familyColor, familyShape } from '@/domain/colors';
import {
  algoLabel,
  exactAlgos,
  familyStats,
  headToHead,
  quboAlgos,
  rows,
  timeRatio,
  wallTime,
} from '@/domain/selectors';
import { finite, median } from '@/domain/stats';
import { instanceHref, useNavigate } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { algoCategories, algoGroupLabel, algoLegendItem, algoSeries, useLabels } from './common';

interface Pair {
  run: Run;
  a: string;
  b: string;
}

interface Many {
  run: Run;
  ids: string[];
}

/** W-80 — head-to-head on the gap. */
export function W60HeadToHead({ run, a, b }: Pair) {
  const { t, f } = useLabels();
  const h = headToHead(run, a, b);
  const s = (id: string) => run.summary.algorithms[id];
  const wins: Record<string, number> = { [a]: h.aWins, [b]: h.bWins };
  const allSame = h.n > 0 && h.ties === h.n;
  const verdict = allSame
    ? t('w80.allSame', { n: f.int(h.n) })
    : h.aWins === h.bWins
      ? t('w80.even', { w: f.int(h.aWins), n: f.int(h.n) })
      : t('w80.ahead', { w: f.int(Math.max(h.aWins, h.bWins)), n: f.int(h.n) });
  const row = (label: string, value: string) => (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-foreground text-right font-semibold tabular-nums">{value}</dd>
    </>
  );
  const side = (id: string) => (
    <div className="border-border flex min-w-0 flex-1 flex-col gap-2.5 rounded-lg border p-4">
      <div>
        <AlgoChip id={id} />
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
        {row(t('w80.smallerOn'), t('w80.instances', { n: f.int(wins[id]) }))}
        {row(t('col.meanGap'), f.pct(s(id)?.mean_gap_percent))}
        {row(t('col.optimal'), `${f.int(s(id)?.num_optimal)} / ${f.int(run.instances.length)}`)}
        {row(t('col.medianTime'), f.dur(s(id)?.median_wall_time_s))}
      </dl>
    </div>
  );
  return (
    <WidgetCard id="W-80" kind="plain" title={<ChipText template={t('w80.title')} algos={{ a, b }} />}>
      {h.n > 0 && (
        <div className="mb-4">
          <p className="text-foreground flex items-center gap-3 text-xl font-semibold">
            {allSame && (
              <span className="text-info">
                <Icon name="equal" size={22} />
              </span>
            )}
            <span>
              <ChipText template={verdict} algos={{ name: h.aWins > h.bWins ? a : b }} />
            </span>
          </p>
          {!allSame && (
            <p className="text-muted-foreground mt-1 text-sm">{t('w80.ties', { n: f.int(h.ties) })}</p>
          )}
        </div>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch">
        {side(a)}
        <div className="text-muted-foreground self-center text-sm font-semibold">{t('w80.vs')}</div>
        {side(b)}
      </div>
    </WidgetCard>
  );
}

/** W-81 — gap of one variant against the other, instance by instance. */
export function W61GapVsGap({ run, a, b }: Pair) {
  const { t, f, family, noData, familyLegend } = useLabels();
  const go = useNavigate();
  return (
    <WidgetCard
      id="W-81"
      title={t('w81.title')}
      subtitle={<ChipText template={t('w81.subtitle')} algos={{ a, b }} />}
      data={{
        columns: [t('col.instance'), t('col.family'), `${t('col.gapOf')} ${a}`, `${t('col.gapOf')} ${b}`],
        rows: run.instances.map((i) => [
          i.id,
          i.family,
          i.results[a]?.gap_percent ?? null,
          i.results[b]?.gap_percent ?? null,
        ]),
      }}
    >
      <ScatterChart
        points={run.instances.map((i) => ({
          key: String(i.id),
          x: i.results[a]?.gap_percent ?? null,
          y: i.results[b]?.gap_percent ?? null,
          color: familyColor(i.family),
          shape: familyShape(i.family),
          tip: [
            `${t('col.instance')} ${i.id}`,
            family(i.family),
            `${algoShort(a)}: ${f.pct(i.results[a]?.gap_percent)}`,
            `${algoShort(b)}: ${f.pct(i.results[b]?.gap_percent)}`,
          ],
          onClick: () => go(instanceHref(i.id)),
        }))}
        xLabel={`${t('col.gapOf')} ${algoShort(a)} (%)`}
        yLabel={`${t('col.gapOf')} ${algoShort(b)} (%)`}
        xFormat={(v) => f.num(v, 1)}
        yFormat={(v) => f.num(v, 1)}
        diagonal
        zero
        legend={familyLegend(run)}
        ariaLabel={t('w81.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-82 — mean gap per family. */
export function W62GapByFamily({ run, ids }: Many) {
  const { t, f, noData, familyCategories } = useLabels();
  const stats = Object.fromEntries(ids.map((id) => [id, familyStats(run, id)]));
  const get = (fam: string, id: string) => stats[id]?.find((s) => s.family === fam)?.meanGap ?? null;
  const cats = familyCategories(run);
  return (
    <WidgetCard
      id="W-82"
      title={t('w82.title')}
      data={{
        columns: [t('col.family'), ...ids],
        rows: cats.map((c) => [c.key, ...ids.map((id) => get(c.key, id))]),
      }}
    >
      <BarChart
        categories={cats}
        series={algoSeries(ids)}
        value={get}
        showValues
        axisLabel={t('axis.meanGap')}
        format={(v) => f.num(v, 2)}
        ariaLabel={t('w82.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-83 — size of the QUBO model: binary variables and slack bits against the number of items. */
export function W63ModelSize({ run, ids }: Many) {
  const { t, f, noData } = useLabels();
  const points = ids.flatMap((id) =>
    rows(run, id).flatMap((r) =>
      (['variables', 'slack_bits'] as const).map((key) => ({
        key: `${id}|${key}|${r.inst.id}`,
        x: r.inst.n,
        y: detailNum(r.res.details, key),
        color: algoColor(id),
        hollow: key === 'slack_bits',
        tip: [
          `${t('col.instance')} ${r.inst.id} · ${algoShort(id)}`,
          `${t('axis.items')}: ${r.inst.n}`,
          `${t(key === 'variables' ? 'w83.variables' : 'w83.slackBits')}: ${f.int(detailNum(r.res.details, key))}`,
        ],
      })),
    ),
  );
  return (
    <WidgetCard
      id="W-83"
      title={t('w83.title')}
      subtitle={t('w83.subtitle')}
      data={{
        columns: [
          t('col.instance'),
          t('axis.items'),
          ...ids.flatMap((id) => [`${id} ${t('w83.variables')}`, `${id} ${t('w83.slackBits')}`]),
        ],
        rows: run.instances.map((i) => [
          i.id,
          i.n,
          ...ids.flatMap((id) => [
            detailNum(i.results[id]?.details ?? {}, 'variables'),
            detailNum(i.results[id]?.details ?? {}, 'slack_bits'),
          ]),
        ]),
      }}
    >
      <ScatterChart
        points={points}
        xLabel={t('axis.items')}
        yLabel={t('w83.bits')}
        xFormat={(v) => f.int(v)}
        yFormat={(v) => f.int(v)}
        zero
        legend={ids.flatMap((id) => [
          algoLegendItem(id, `{chip} · ${t('w83.variables')}`, { shape: 'circle' }),
          algoLegendItem(id, `{chip} · ${t('w83.slackBits')}`, { shape: 'circle', hollow: true }),
        ])}
        ariaLabel={t('w83.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-84 — where the time goes: build, solve, decode (medians). */
export function W64TimeBreakdown({ run, ids }: Many) {
  const { t, f, noData } = useLabels();
  const phases = [
    { key: 'build_time_s', label: t('w84.build'), color: TIME_BREAKDOWN[0] },
    { key: 'solve_time_s', label: t('w84.solve'), color: TIME_BREAKDOWN[1] },
    { key: 'decode_time_s', label: t('w84.decode'), color: TIME_BREAKDOWN[2] },
  ];
  const med = (id: string, key: string) => median(rows(run, id).map((r) => detailNum(r.res.details, key)));
  return (
    <WidgetCard
      id="W-84"
      title={t('w84.title')}
      data={{
        columns: [t('col.algorithm'), ...phases.map((p) => `${p.label} (s)`)],
        rows: ids.map((id) => [id, ...phases.map((p) => med(id, p.key))]),
      }}
    >
      <BarChart
        categories={algoCategories(run, ids)}
        series={phases}
        value={med}
        mode="stacked"
        horizontal
        axisLabel={t('axis.medianTime')}
        format={f.dur}
        ariaLabel={t('w84.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** Box plots of one per-instance count of each variant (W-85, W-86). */
const countGroups = (run: Run, ids: string[], of: (r: ReturnType<typeof rows>[number]) => number | null) =>
  ids.map((id) => ({
    key: id,
    ...algoGroupLabel(id),
    color: algoColor(id),
    values: finite(rows(run, id).map(of)),
  }));

/** W-85 — tabu iterations per instance. */
export function W75TabuIterations({ run, ids }: Many) {
  const { t, f, noData, statLabels } = useLabels();
  return (
    <WidgetCard
      id="W-85"
      title={t('w85.title')}
      logToggle
      data={{
        columns: [t('col.instance'), ...ids.map((id) => `${id} ${t('w85.title')}`)],
        rows: run.instances.map((i) => [
          i.id,
          ...ids.map((id) => detailNum(i.results[id]?.details ?? {}, 'iterations')),
        ]),
      }}
    >
      {({ log }) => (
        <BoxPlot
          groups={countGroups(run, ids, (r) => detailNum(r.res.details, 'iterations'))}
          log={log}
          axisLabel={t('w85.title')}
          format={(v) => f.int(v)}
          height={260}
          ariaLabel={t('w85.title')}
          noData={noData}
          statLabels={statLabels}
        />
      )}
    </WidgetCard>
  );
}

/** W-86 — operations (move evaluations) per instance. */
export function W76Operations({ run, ids }: Many) {
  const { t, f, noData, statLabels } = useLabels();
  return (
    <WidgetCard
      id="W-86"
      title={t('w86.title')}
      logToggle
      data={{
        columns: [t('col.instance'), ...ids.map((id) => `${id} ${t('col.operations')}`)],
        rows: run.instances.map((i) => [i.id, ...ids.map((id) => i.results[id]?.cost.operations ?? null)]),
      }}
    >
      {({ log }) => (
        <BoxPlot
          groups={countGroups(run, ids, (r) => r.res.cost.operations)}
          log={log}
          axisLabel={t('col.operations')}
          format={(v) => f.int(v)}
          height={260}
          ariaLabel={t('w86.title')}
          noData={noData}
          statLabels={statLabels}
        />
      )}
    </WidgetCard>
  );
}

function feasibility(run: Run, id: string) {
  const out = { direct: 0, repaired: 0, infeasible: 0 };
  for (const r of rows(run, id)) {
    if (!r.res.feasible) out.infeasible += 1;
    else if (
      detailBool(r.res.details, 'feasible_before_repair') === false ||
      detailBool(r.res.details, 'repaired') === true
    )
      out.repaired += 1;
    else out.direct += 1;
  }
  return out;
}

/** W-87 — feasibility of the raw QUBO solution. */
export function W66Feasibility({ run, ids }: Many) {
  const { t, f, noData } = useLabels();
  const series = [
    { key: 'direct', label: t('w87.direct'), color: FEASIBILITY[0] },
    { key: 'repaired', label: t('w87.repaired'), color: FEASIBILITY[1] },
    { key: 'infeasible', label: t('status.infeasible'), color: FEASIBILITY[2] },
  ];
  const data = Object.fromEntries(ids.map((id) => [id, feasibility(run, id)]));
  return (
    <WidgetCard
      id="W-87"
      title={t('w87.title')}
      data={{
        columns: [t('col.algorithm'), ...series.map((s) => s.label)],
        rows: ids.map((id) => [id, data[id].direct, data[id].repaired, data[id].infeasible]),
      }}
    >
      <BarChart
        categories={algoCategories(run, ids)}
        series={series}
        value={(id, k) => data[id]?.[k as keyof (typeof data)[string]] ?? 0}
        mode="stacked"
        horizontal
        axisLabel={t('axis.instances')}
        format={(v) => f.int(v)}
        ariaLabel={t('w87.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-88 — memory of the QUBO model against the working memory of the reference algorithm. */
export function W67Memory({ run, ids }: Many) {
  const { t, f, noData } = useLabels();
  const ref = run.reference_algorithm;
  const refMem = (id: number) =>
    run.instances.find((i) => i.id === id)?.results[ref]?.cost.working_memory_bytes ?? null;
  return (
    <WidgetCard
      id="W-88"
      title={<ChipText template={t('w88.title')} algos={{ ref }} />}
      subtitle={t('w88.subtitle')}
      logToggle
      data={{
        columns: [t('col.instance'), `${ref} (B)`, ...ids.map((id) => `${id} (B)`)],
        rows: run.instances.map((i) => [
          i.id,
          refMem(i.id),
          ...ids.map((id) => detailNum(i.results[id]?.details ?? {}, 'model_memory_bytes')),
        ]),
      }}
    >
      {({ log }) => (
        <ScatterChart
          points={ids.flatMap((id) =>
            rows(run, id).map((r) => ({
              key: `${id}|${r.inst.id}`,
              x: refMem(r.inst.id),
              y: detailNum(r.res.details, 'model_memory_bytes'),
              color: algoColor(id),
              tip: [
                `${t('col.instance')} ${r.inst.id} · ${algoShort(id)}`,
                `${ref}: ${f.bytes(refMem(r.inst.id))}`,
                `${t('w88.model')}: ${f.bytes(detailNum(r.res.details, 'model_memory_bytes'))}`,
              ],
            })),
          )}
          xLabel={t('w88.refMemory', { ref: algoShort(ref) })}
          yLabel={t('w88.model')}
          xLog={log}
          yLog={log}
          xFormat={f.bytes}
          yFormat={f.bytes}
          diagonal
          legend={ids.length > 1 ? ids.map((id) => algoLegendItem(id, '', { shape: 'circle' })) : undefined}
          ariaLabel={t('w88.title', { ref: algoShort(ref) })}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

interface VsExact {
  variant: string;
  exact: string;
  meanGap: number | null;
  optimal: number | null;
  variantTime: number | null;
  exactTime: number | null;
  ratio: number | null;
}

/** W-89 — each QUBO variant against each exact method. */
export function W68VsExact({ run, ids }: Many) {
  const { t, f } = useLabels();
  const data: VsExact[] = ids.flatMap((variant) =>
    exactAlgos(run).map((exact) => ({
      variant,
      exact,
      meanGap: run.summary.algorithms[variant]?.mean_gap_percent ?? null,
      optimal: run.summary.algorithms[variant]?.num_optimal ?? null,
      variantTime: median(rows(run, variant).map((r) => wallTime(r.res))),
      exactTime: median(rows(run, exact).map((r) => wallTime(r.res))),
      ratio: median(run.instances.map((i) => timeRatio(i, variant, exact))),
    })),
  );
  const columns: Column<VsExact>[] = [
    {
      key: 'variant',
      header: t('w89.variant'),
      value: (r) => r.variant,
      cell: (r) => <AlgoChip id={r.variant} />,
    },
    { key: 'exact', header: t('w89.exact'), value: (r) => r.exact, cell: (r) => <AlgoChip id={r.exact} /> },
    {
      key: 'gap',
      header: t('col.meanGap'),
      align: 'right',
      value: (r) => r.meanGap,
      cell: (r) => f.pct(r.meanGap),
    },
    {
      key: 'opt',
      header: t('col.optimal'),
      align: 'right',
      value: (r) => r.optimal,
      cell: (r) => f.int(r.optimal),
    },
    {
      key: 'vt',
      header: t('w89.variantTime'),
      align: 'right',
      value: (r) => r.variantTime,
      cell: (r) => f.dur(r.variantTime),
    },
    {
      key: 'et',
      header: t('w89.exactTime'),
      align: 'right',
      value: (r) => r.exactTime,
      cell: (r) => f.dur(r.exactTime),
    },
    {
      key: 'ratio',
      header: t('w89.ratio'),
      align: 'right',
      value: (r) => r.ratio,
      cell: (r) => f.ratio(r.ratio),
    },
  ];
  return (
    <WidgetCard
      id="W-89"
      kind="table"
      title={t('w89.title')}
      subtitle={t('w89.subtitle')}
      data={tableData(columns, data)}
    >
      <DataTable
        columns={columns}
        rows={data}
        rowKey={(r) => `${r.variant}|${r.exact}`}
        sortLabel={t('common.sortBy')}
        empty={t('common.noData')}
      />
    </WidgetCard>
  );
}

function Loaded({ run }: { run: Run }) {
  const { t } = useLabels();
  const variants = quboAlgos(run);
  // QUBO A and B first when the file has them; isQuboLike also matches ising and qc.
  const defaults = [...['qubo', 'qubo_b'].filter((v) => variants.includes(v)), ...variants];
  const [a, setA] = useState(defaults[0] ?? '');
  const [b, setB] = useState(defaults.find((v) => v !== defaults[0]) ?? '');

  if (variants.length === 0) {
    return (
      <div className="space-y-6">
        <PageTitle intro={t('page.qubo.intro')} hint={t('page.qubo.hint')} selection />
        <Notice tone="warning">{t('page.qubo.none')}</Notice>
      </div>
    );
  }
  const pair = b && b !== a;
  const ids = pair ? [a, b] : [a];
  const options = variants.map((v) => ({ value: v, label: `${algoShort(v)} — ${algoLabel(run, v)}` }));
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.qubo.intro')} hint={t('page.qubo.hint')} selection>
        <div className="flex flex-wrap gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Select label={t('page.qubo.variantA')} value={a} options={options} onChange={setA} />
            <AlgoChip id={a} />
          </div>
          {variants.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <Select label={t('page.qubo.variantB')} value={b} options={options} onChange={setB} />
              <AlgoChip id={b} />
            </div>
          )}
        </div>
      </PageTitle>
      {pair ? (
        <>
          <W60HeadToHead run={run} a={a} b={b} />
          <Grid>
            <W61GapVsGap run={run} a={a} b={b} />
            <W62GapByFamily run={run} ids={ids} />
          </Grid>
        </>
      ) : (
        <>
          <Notice>{t('page.qubo.single')}</Notice>
          <W62GapByFamily run={run} ids={ids} />
        </>
      )}
      <Grid>
        <W63ModelSize run={run} ids={ids} />
        <W67Memory run={run} ids={ids} />
      </Grid>
      <Grid>
        <W64TimeBreakdown run={run} ids={ids} />
        <W66Feasibility run={run} ids={ids} />
      </Grid>
      <Grid>
        <W75TabuIterations run={run} ids={ids} />
        <W76Operations run={run} ids={ids} />
      </Grid>
      <W68VsExact run={run} ids={ids} />
    </div>
  );
}

export function QuboView() {
  const { active } = useRuns();
  if (!active) return <EmptyState />;
  return <Loaded key={`${active.slot}-${active.run.created}`} run={active.run} />;
}
