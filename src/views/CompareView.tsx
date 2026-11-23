'use client';

import { useMemo } from 'react';
import { BarChart } from '@/charts/BarChart';
import { ScatterChart } from '@/charts/ScatterChart';
import { AlgoChip, ChipText, EmptyState, Grid, Notice, PageTitle } from '@/components/bits';
import { EnvironmentsConfig } from '@/components/config';
import { DataTable, tableData, type Column } from '@/components/DataTable';
import { WidgetCard } from '@/components/WidgetCard';
import { flatten, show } from '@/data/normalize';
import type { Run } from '@/data/schema';
import { algoColor, algoShape, algoShort } from '@/domain/colors';
import { compareRuns, type AlgoParity, type Mismatch, type ParamDiff, type Parity } from '@/domain/parity';
import { wallTime } from '@/domain/selectors';
import { useRuns } from '@/state/RunsProvider';
import { algoCategories, algoLegend, useLabels } from './common';

const A = 'MATLAB';
const B = 'Python';
const PROJECT = 'compare-matlab-python';

interface P {
  a: Run;
  b: Run;
  parity: Parity;
}

/** W-90 — are the two runs comparable? */
export function W70Comparability({ parity }: P) {
  const { t } = useLabels();
  const columns: Column<ParamDiff>[] = [
    {
      key: 'key',
      header: t('col.parameter'),
      value: (r) => r.key,
      cell: (r) => <span className="font-mono">{r.key}</span>,
    },
    { key: 'a', header: A, value: (r) => r.a },
    { key: 'b', header: B, value: (r) => r.b },
    {
      key: 'equal',
      header: t('w90.same'),
      value: (r) => r.equal,
      cell: (r) => (r.equal ? `✓ ${t('common.yes')}` : `✕ ${t('common.no')}`),
    },
  ];
  const differing = parity.parameters.filter((p) => !p.equal);
  return (
    <WidgetCard
      id="W-90"
      kind="table"
      exportProject={PROJECT}
      title={t('w90.title')}
      data={tableData(columns, parity.parameters)}
    >
      <div className="mb-3 space-y-2">
        <Notice tone={parity.parametersEqual ? 'good' : 'critical'}>
          {parity.parametersEqual
            ? t('w90.paramsEqual', { n: parity.parameters.length })
            : t('w90.paramsDiffer', { n: differing.length })}
        </Notice>
        <Notice tone={parity.instancesEqual ? 'good' : 'critical'}>
          {parity.instancesEqual
            ? t('w90.instancesEqual', { n: parity.instanceCountA })
            : t('w90.instancesDiffer', {
                n: parity.differingInstances.length,
                ids: parity.differingInstances.slice(0, 12).join(', '),
              })}
        </Notice>
        {(parity.onlyInA.length > 0 || parity.onlyInB.length > 0) && (
          <Notice tone="warning">
            <ChipText template={t('w90.algorithmsDiffer')} algos={{ a: parity.onlyInA, b: parity.onlyInB }} />
          </Notice>
        )}
      </div>
      <details open={!parity.parametersEqual}>
        <summary className="text-muted-foreground cursor-pointer text-sm">{t('w90.showParameters')}</summary>
        <div className="mt-2">
          <DataTable
            columns={columns}
            rows={parity.parameters}
            rowKey={(r) => r.key}
            maxHeight={320}
            sortLabel={t('common.sortBy')}
            empty={t('common.noData')}
          />
        </div>
      </details>
    </WidgetCard>
  );
}

/** W-91 — result parity per algorithm. */
export function W71Parity({ parity }: P) {
  const { t, f } = useLabels();
  const columns: Column<AlgoParity>[] = [
    { key: 'algo', header: t('col.algorithm'), value: (r) => r.algo, cell: (r) => <AlgoChip id={r.algo} /> },
    {
      key: 'total',
      header: t('w91.compared'),
      align: 'right',
      value: (r) => r.total,
      cell: (r) => f.int(r.total),
    },
    {
      key: 'identical',
      header: t('w91.identical'),
      align: 'right',
      value: (r) => r.identical,
      cell: (r) => f.int(r.identical),
    },
    {
      key: 'items',
      header: t('w91.sameValue'),
      align: 'right',
      value: (r) => r.sameValueDifferentItems,
      cell: (r) => f.int(r.sameValueDifferentItems),
    },
    {
      key: 'value',
      header: t('w91.differentValue'),
      align: 'right',
      value: (r) => r.differentValue,
      cell: (r) => f.int(r.differentValue),
    },
  ];
  const valueDiffs = parity.perAlgo.reduce((n, p) => n + p.differentValue, 0);
  return (
    <WidgetCard
      id="W-91"
      kind="table"
      exportProject={PROJECT}
      title={t('w91.title')}
      subtitle={t('w91.subtitle')}
      data={tableData(columns, parity.perAlgo)}
    >
      <div className="mb-3">
        <Notice tone={valueDiffs === 0 ? 'good' : 'critical'}>
          {valueDiffs === 0 ? t('w91.allValuesEqual') : t('w91.valuesDiffer', { n: valueDiffs })}
        </Notice>
      </div>
      <DataTable
        columns={columns}
        rows={parity.perAlgo}
        rowKey={(r) => r.algo}
        sortLabel={t('common.sortBy')}
        empty={t('common.noData')}
      />
    </WidgetCard>
  );
}

/** W-92 — list of the differences. */
export function W72Mismatches({ parity }: P) {
  const { t, f } = useLabels();
  const columns: Column<Mismatch>[] = [
    { key: 'id', header: t('col.instance'), align: 'right', value: (r) => r.instanceId },
    { key: 'algo', header: t('col.algorithm'), value: (r) => r.algo, cell: (r) => <AlgoChip id={r.algo} /> },
    {
      key: 'kind',
      header: t('w92.kind'),
      value: (r) => r.kind,
      cell: (r) => (r.kind === 'value' ? t('w91.differentValue') : t('w91.sameValue')),
    },
    {
      key: 'va',
      header: `${t('col.value')} ${A}`,
      align: 'right',
      value: (r) => r.valueA,
      cell: (r) => f.int(r.valueA),
    },
    {
      key: 'vb',
      header: `${t('col.value')} ${B}`,
      align: 'right',
      value: (r) => r.valueB,
      cell: (r) => f.int(r.valueB),
    },
    { key: 'ia', header: `${t('col.items')} ${A}`, value: (r) => r.itemsA.join(' '), sortable: false },
    { key: 'ib', header: `${t('col.items')} ${B}`, value: (r) => r.itemsB.join(' '), sortable: false },
  ];
  return (
    <WidgetCard
      id="W-92"
      kind="table"
      exportProject={PROJECT}
      title={t('w92.title', { n: parity.mismatches.length })}
      data={tableData(columns, parity.mismatches)}
    >
      <DataTable
        columns={columns}
        rows={parity.mismatches}
        rowKey={(r) => `${r.instanceId}|${r.algo}`}
        maxHeight={360}
        sortLabel={t('common.sortBy')}
        empty={t('w92.none')}
      />
    </WidgetCard>
  );
}

/** W-93 — speed ratio per algorithm (median time of A divided by median time of B). */
export function W73SpeedRatio({ a, parity }: P) {
  const { t, f, noData } = useLabels();
  const ratio = (algo: string) => parity.speed.find((s) => s.algo === algo)?.ratio ?? null;
  return (
    <WidgetCard
      id="W-93"
      exportProject={PROJECT}
      title={t('w93.title', { a: A, b: B })}
      subtitle={t('w93.subtitle', { a: A, b: B })}
      logToggle
      data={{
        columns: [t('col.algorithm'), `${A} (s)`, `${B} (s)`, `${A} / ${B}`],
        rows: parity.speed.map((s) => [s.algo, s.medianA, s.medianB, s.ratio]),
      }}
    >
      {({ log }) => (
        <BarChart
          categories={algoCategories(a, parity.algorithms)}
          series={[{ key: 'ratio', label: `${A} / ${B}`, color: algoColor('') }]}
          value={(algo) => ratio(algo)}
          horizontal
          log={log}
          baseline={1}
          showValues
          axisLabel={t('w93.axis', { a: A, b: B })}
          format={(v) => f.num(v, 2)}
          ariaLabel={t('w93.title', { a: A, b: B })}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-94 — time of each instance in one run against the other. */
export function W74TimeVsTime({ a, b, parity }: P) {
  const { t, f, noData } = useLabels();
  const byId = useMemo(() => new Map(b.instances.map((i) => [i.id, i])), [b]);
  const points = parity.algorithms.flatMap((algo) =>
    a.instances.map((i) => {
      const ta = wallTime(i.results[algo]);
      const tb = wallTime(byId.get(i.id)?.results[algo]);
      return {
        key: `${algo}|${i.id}`,
        x: ta,
        y: tb,
        color: algoColor(algo),
        shape: algoShape(algo),
        tip: [
          `${t('col.instance')} ${i.id} · ${algoShort(algo)}`,
          `${A}: ${f.dur(ta)}`,
          `${B}: ${f.dur(tb)}`,
        ],
      };
    }),
  );
  return (
    <WidgetCard
      id="W-94"
      exportProject={PROJECT}
      title={t('w94.title')}
      subtitle={t('w94.subtitle', { a: A, b: B })}
      logToggle
      data={{
        columns: [t('col.instance'), t('col.algorithm'), `${A} (s)`, `${B} (s)`],
        rows: points.map((p) => [p.key.split('|')[1], p.key.split('|')[0], p.x, p.y]),
      }}
    >
      {({ log }) => (
        <ScatterChart
          points={points}
          xLabel={`${t('axis.time')} — ${A}`}
          yLabel={`${t('axis.time')} — ${B}`}
          xLog={log}
          yLog={log}
          xFormat={f.dur}
          yFormat={f.dur}
          diagonal
          radius={3.5}
          height={380}
          legend={algoLegend(parity.algorithms)}
          ariaLabel={t('w94.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

interface EnvRow {
  key: string;
  a: string;
  b: string;
}

/** W-95 — environments side by side. */
export function W75Environment({ a, b }: P) {
  const { t } = useLabels();
  const fa = flatten(a.environment);
  const fb = flatten(b.environment);
  const base: EnvRow[] = [
    { key: 'project', a: a.project, b: b.project },
    { key: 'created', a: a.created, b: b.created },
    { key: 'schema_version', a: show(a.schema_version), b: show(b.schema_version) },
    {
      key: 'summary.total_time_seconds',
      a: show(a.summary.total_time_seconds),
      b: show(b.summary.total_time_seconds),
    },
  ];
  const data = [
    ...base,
    ...[...new Set([...Object.keys(fa), ...Object.keys(fb)])].map((key) => ({
      key,
      a: show(fa[key]),
      b: show(fb[key]),
    })),
  ];
  const columns: Column<EnvRow>[] = [
    {
      key: 'key',
      header: t('col.field'),
      value: (r) => r.key,
      cell: (r) => <span className="font-mono">{r.key}</span>,
    },
    { key: 'a', header: A, value: (r) => r.a },
    { key: 'b', header: B, value: (r) => r.b },
  ];
  return (
    <WidgetCard
      id="W-95"
      kind="table"
      exportProject={PROJECT}
      title={t('w95.title')}
      data={tableData(columns, data)}
    >
      <EnvironmentsConfig
        mode="read_only"
        envs={(
          [
            ['matlab', a],
            ['python', b],
          ] as const
        ).map(([env, run]) => ({
          env,
          environment: run.environment,
          created: run.created,
          project: run.project,
          schemaVersion: run.schema_version,
          totalSeconds: run.summary.total_time_seconds,
        }))}
      />
    </WidgetCard>
  );
}

export function CompareView() {
  const { t } = useLabels();
  const { shown: runs } = useRuns();
  const a = runs.matlab?.run;
  const b = runs.python?.run;
  const parity = useMemo(() => (a && b ? compareRuns(a, b) : null), [a, b]);
  if (!a || !b || !parity) return <EmptyState message={t('page.compare.needBoth')} />;
  const props = { a, b, parity };
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.compare.intro')} hint={t('page.compare.hint')} selection />
      <Grid>
        <W70Comparability {...props} />
        <W71Parity {...props} />
      </Grid>
      <Grid>
        <W73SpeedRatio {...props} />
        <W74TimeVsTime {...props} />
      </Grid>
      <W72Mismatches {...props} />
      <W75Environment {...props} />
    </div>
  );
}
