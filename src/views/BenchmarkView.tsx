'use client';

import { BarChart } from '@/charts/BarChart';
import { Histogram } from '@/charts/Histogram';
import { ScatterChart } from '@/charts/ScatterChart';
import { AlgoChip, DefTable, EmptyState, Grid, KpiTile, Notice, PageTitle, Tiles } from '@/components/bits';
import { WidgetCard } from '@/components/WidgetCard';
import type { Run } from '@/data/schema';
import { algoColor, algoShape, familyColor, familyShape } from '@/domain/colors';
import { algoLabel, consistency, families, sumWeights, trivialInstances } from '@/domain/selectors';
import { countBy } from '@/domain/stats';
import { instanceHref, useNavigate } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { algoCategories, algoChipLabel, useLabels } from './common';

interface P {
  run: Run;
}

/** W-10 — run summary tiles and summary / instances consistency (FR-10). */
export function W10RunSummary({ run }: P) {
  const { t, f } = useLabels();
  const n = run.instances.length;
  const issues = consistency(run);
  return (
    <WidgetCard id="W-10" kind="plain" title={t('w10.title')}>
      <Tiles>
        <KpiTile label={t('w10.instances')} value={f.int(n)} />
        <KpiTile label={t('w10.totalTime')} value={f.dur(run.summary.total_time_seconds)} />
        <KpiTile label={t('w10.algorithms')} value={f.int(run.algorithms.length)} />
        {run.algorithms.map((a) => (
          <KpiTile
            key={a}
            color={algoColor(a)}
            label={
              <>
                <AlgoChip id={a} /> {t('w10.optimal')}
              </>
            }
            value={`${f.int(run.summary.algorithms[a]?.num_optimal)} / ${f.int(n)}`}
            hint={`${t('w10.meanGap')} ${f.pct(run.summary.algorithms[a]?.mean_gap_percent)}`}
          />
        ))}
      </Tiles>
      <div className="mt-3">
        {issues.length === 0 ? (
          <Notice tone="good">{t('w10.consistent')}</Notice>
        ) : (
          <Notice tone="warning">
            {t('w10.inconsistent', { n: issues.length })}{' '}
            {issues
              .slice(0, 6)
              .map((i) => `${i.algo ? `${i.algo}.` : ''}${i.field}: ${f.num(i.summary, 6)} ≠ ${f.num(i.computed, 6)}`)
              .join(' · ')}
          </Notice>
        )}
      </div>
    </WidgetCard>
  );
}

/** Keys of the per-algorithm settings blocks of `parameters`: every algorithm block has `repeats`. */
const algorithmBlocks = (parameters: Record<string, unknown>): string[] =>
  Object.keys(parameters).filter((k) => {
    const v = parameters[k];
    return v !== null && typeof v === 'object' && !Array.isArray(v) && 'repeats' in v;
  });

/** W-11 — environment and parameters. */
export function W11Environment({ run }: P) {
  const { t } = useLabels();
  return (
    <WidgetCard id="W-11" kind="plain" title={t('w11.title')}>
      <h3 className="mb-1 text-sm font-semibold text-foreground">{t('w11.environment')}</h3>
      <DefTable value={run.environment} />
      <h3 className="mt-4 mb-1 text-sm font-semibold text-foreground">{t('w11.parameters')}</h3>
      <DefTable value={run.parameters} chipKeys={algorithmBlocks(run.parameters)} />
      {run.description && <p className="mt-4 text-sm text-muted-foreground">{run.description}</p>}
    </WidgetCard>
  );
}

/** W-12 — quality vs time, one point per algorithm (headline chart). */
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
      tip: [algoLabel(run, a), `${t('axis.medianTime')}: ${f.dur(s?.median_wall_time_s)}`, `${t('axis.meanGap')}: ${f.pct(s?.mean_gap_percent)}`],
    };
  });
  return (
    <WidgetCard
      id="W-12"
      title={t('w12.title')}
      subtitle={t('w12.subtitle')}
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
          ariaLabel={t('w12.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-13 — ranking by median time. */
export function W13Ranking({ run }: P) {
  const { t, f, noData } = useLabels();
  const ranked = run.summary.ranking_by_median_time.filter((a) => run.algorithms.includes(a));
  const order = [...ranked, ...run.algorithms.filter((a) => !ranked.includes(a))];
  const med = (a: string) => run.summary.algorithms[a]?.median_wall_time_s ?? null;
  return (
    <WidgetCard
      id="W-13"
      title={t('w13.title')}
      logToggle
      data={{ columns: [t('col.rank'), t('col.algorithm'), `${t('axis.medianTime')} (s)`], rows: order.map((a, i) => [i + 1, a, med(a)]) }}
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
          ariaLabel={t('w13.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-14 — number of instances per family. */
export function W14Families({ run }: P) {
  const { t, f, noData, familyCategories } = useLabels();
  const counts = countBy(run.instances, (i) => i.family);
  const cats = familyCategories(run);
  return (
    <WidgetCard
      id="W-14"
      title={t('w14.title')}
      data={{ columns: [t('col.family'), t('axis.instances')], rows: cats.map((c) => [c.key, counts.get(c.key) ?? 0]) }}
    >
      <BarChart
        categories={cats}
        series={[{ key: 'count', label: t('axis.instances'), color: algoColor('') }]}
        value={(fam) => counts.get(fam) ?? 0}
        showValues
        axisLabel={t('axis.instances')}
        format={(v) => f.int(v)}
        height={240}
        ariaLabel={t('w14.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-15 — distribution of the instance sizes. */
export function W15Sizes({ run }: P) {
  const { t, f, noData } = useLabels();
  return (
    <WidgetCard
      id="W-15"
      title={t('w15.title')}
      data={{ columns: [t('col.instance'), t('axis.items')], rows: run.instances.map((i) => [i.id, i.n]) }}
    >
      <Histogram
        values={run.instances.map((i) => i.n)}
        thresholds={10}
        color={algoColor('dp')}
        xLabel={t('axis.items')}
        yLabel={t('axis.instances')}
        format={(v) => f.int(v)}
        height={240}
        ariaLabel={t('w15.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-16 — hardness check: total weight against capacity. */
export function W16Hardness({ run }: P) {
  const { t, f, family, noData, familyLegend } = useLabels();
  const go = useNavigate();
  const trivial = trivialInstances(run).length;
  return (
    <WidgetCard
      id="W-16"
      title={t('w16.title')}
      subtitle={trivial === 0 ? t('w16.noneTrivial') : t('w16.trivial', { n: trivial })}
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
          tip: [`${t('col.instance')} ${i.id}`, family(i.family), `${t('axis.sumWeights')}: ${f.int(sumWeights(i))}`, `${t('axis.capacity')}: ${f.int(i.capacity)}`],
          onClick: () => go(instanceHref(i.id)),
        }))}
        xLabel={t('axis.sumWeights')}
        yLabel={t('axis.capacity')}
        xFormat={(v) => f.int(v)}
        yFormat={(v) => f.int(v)}
        diagonal
        zero
        legend={familyLegend(run)}
        ariaLabel={t('w16.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

export function BenchmarkView() {
  const { t } = useLabels();
  const { active } = useRuns();
  if (!active) return <EmptyState />;
  const { run } = active;
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.benchmark.intro', { families: families(run).length })} />
      <W10RunSummary run={run} />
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
        <W11Environment run={run} />
      </Grid>
    </div>
  );
}
