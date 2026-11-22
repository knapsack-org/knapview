'use client';

import { useState } from 'react';
import { BarChart } from '@/charts/BarChart';
import { ScatterChart } from '@/charts/ScatterChart';
import {
  AlgoChip,
  DefTable,
  FamilyChip,
  EmptyState,
  Grid,
  Notice,
  PageTitle,
  Select,
} from '@/components/bits';
import { Icon } from '@/components/Icon';
import { DataTable, tableData, type Column } from '@/components/DataTable';
import { WidgetCard } from '@/components/WidgetCard';
import { show } from '@/data/normalize';
import type { Instance, Run } from '@/data/schema';
import { INSTANCE, OPTIMUM as OPTIMUM_COLOR, algoColor, algoInk, algoShort } from '@/domain/colors';
import { algoLabel, instanceById, isQuboLike, sumWeights, timeRatio, wallTime } from '@/domain/selectors';
import { Link, instanceHref, useNavigate, useQueryParam } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { algoCategories, useLabels } from './common';

interface P {
  run: Run;
  inst: Instance;
}

const OPTIMUM = '__optimum__';

/** W-70 — header with previous / next navigation. */
export function W50Header({ run, inst }: P) {
  const { t, f, family } = useLabels();
  const go = useNavigate();
  const index = run.instances.findIndex((i) => i.id === inst.id);
  const prev = run.instances[index - 1];
  const next = run.instances[index + 1];
  const link =
    'inline-flex min-h-9 items-center gap-1 rounded-md border border-border bg-background px-3 text-sm text-foreground hover:border-input';
  const fact = 'flex flex-col gap-0.5 sm:border-l sm:border-border sm:px-6';
  const label = 'text-sm text-muted-foreground';
  const big = 'text-xl font-semibold text-foreground tabular-nums';
  const aside = 'text-sm font-normal text-muted-foreground';
  return (
    <WidgetCard id="W-70" kind="plain" title={`${t('col.instance')} ${inst.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <dl className="grid grid-cols-2 gap-4 sm:flex sm:flex-wrap sm:items-center sm:gap-x-0">
          <div className="flex flex-col gap-0.5 sm:pr-6">
            <dt className={label}>{t('col.family')}</dt>
            <dd className="text-foreground text-sm">
              <FamilyChip id={inst.family} /> {family(inst.family)}
            </dd>
          </div>
          <div className={fact}>
            <dt className={label}>{t('axis.items')}</dt>
            <dd className={big}>{f.int(inst.n)}</dd>
          </div>
          <div className={fact}>
            <dt className={label}>{t('axis.capacity')}</dt>
            <dd className={big}>
              {f.int(inst.capacity)}{' '}
              <span className={aside}>{t('w70.ofSum', { n: f.int(sumWeights(inst)) })}</span>
            </dd>
          </div>
          <div className={fact}>
            <dt className={label}>{t('col.optimum')}</dt>
            <dd className={big}>
              {f.int(inst.optimum)}{' '}
              <span className={aside}>{t('w70.items', { n: f.int(inst.optimal_items.length) })}</span>
            </dd>
          </div>
        </dl>
        <nav aria-label={t('w70.nav')} className="flex flex-wrap items-center gap-2">
          <Select
            label={t('col.instance')}
            value={String(inst.id)}
            options={run.instances.map((i) => ({ value: String(i.id), label: `${i.id} · n = ${i.n}` }))}
            onChange={(id) => go(instanceHref(Number(id)))}
          />
          {prev ? (
            <Link
              href={instanceHref(prev.id)}
              className={link}
              aria-label={`${t('w70.previous')} (${prev.id})`}
            >
              <Icon name="prev" size={16} />
              {prev.id}
            </Link>
          ) : null}
          {next ? (
            <Link href={instanceHref(next.id)} className={link} aria-label={`${t('w70.next')} (${next.id})`}>
              {next.id}
              <Icon name="next" size={16} />
            </Link>
          ) : null}
        </nav>
      </div>
    </WidgetCard>
  );
}

/** W-71 — items as weight / value points; the selection of one solution is highlighted. */
export function W51Items({ run, inst }: P) {
  const { t, f, noData } = useLabels();
  const [selected, setSelected] = useState<string>(OPTIMUM);
  const chosen = new Set(selected === OPTIMUM ? inst.optimal_items : (inst.results[selected]?.items ?? []));
  const isAlgo = selected !== OPTIMUM;
  const name = isAlgo ? algoShort(selected) : t('col.optimum');
  // The instance's items are grey; a chosen item takes its solution's colour: the optimum (a
  // darker grey) or the selected algorithm's colour.
  const chosenColor = isAlgo ? algoColor(selected) : OPTIMUM_COLOR;
  /** Legend text with the algorithm as a chip in place of {name}. */
  const legendItem = (key: 'w71.chosen' | 'w71.notChosen', hollow: boolean) => ({
    label: isAlgo ? t(key).replace('{name}', '{chip}') : t(key, { name }),
    color: hollow ? INSTANCE : chosenColor,
    shape: 'circle' as const,
    hollow,
    ...(isAlgo ? { chip: { text: name, color: algoInk(selected) } } : {}),
  });
  return (
    <WidgetCard
      id="W-71"
      title={t('w71.title')}
      subtitle={t('w71.subtitle')}
      data={{
        columns: [t('col.item'), t('axis.weight'), t('axis.value'), isAlgo ? selected : name],
        rows: inst.weights.map((w, k) => [k + 1, w, inst.values[k] ?? null, chosen.has(k + 1)]),
      }}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Select
          label={t('w71.solution')}
          value={selected}
          options={[
            { value: OPTIMUM, label: t('col.optimum') },
            ...run.algorithms.map((a) => ({ value: a, label: algoShort(a) })),
          ]}
          onChange={setSelected}
        />
        {isAlgo && <AlgoChip id={selected} />}
      </div>
      <ScatterChart
        points={inst.weights.map((w, k) => ({
          key: String(k + 1),
          x: w,
          y: inst.values[k] ?? null,
          color: chosen.has(k + 1) ? chosenColor : INSTANCE,
          hollow: !chosen.has(k + 1),
          tip: [
            `${t('col.item')} ${k + 1}`,
            `${t('axis.weight')}: ${f.int(w)}`,
            `${t('axis.value')}: ${f.int(inst.values[k])}`,
            `${t('col.ratio')}: ${f.num(w > 0 ? (inst.values[k] ?? 0) / w : null, 2)}`,
            chosen.has(k + 1) ? t('w71.chosen', { name }) : t('w71.notChosen', { name }),
          ],
        }))}
        xLabel={t('axis.weight')}
        yLabel={t('axis.value')}
        xFormat={(v) => f.int(v)}
        yFormat={(v) => f.int(v)}
        zero
        legend={[legendItem('w71.chosen', false), legendItem('w71.notChosen', true)]}
        ariaLabel={t('w71.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

interface ItemRow {
  item: number;
  weight: number;
  value: number | null;
}

/** W-72 — selection matrix: which solution takes which item. */
export function W52SelectionMatrix({ run, inst }: P) {
  const { t, f } = useLabels();
  const items: ItemRow[] = inst.weights.map((weight, k) => ({
    item: k + 1,
    weight,
    value: inst.values[k] ?? null,
  }));
  const optimum = new Set(inst.optimal_items);
  const sets = Object.fromEntries(run.algorithms.map((a) => [a, new Set(inst.results[a]?.items ?? [])]));
  const mark = (on: boolean) =>
    on ? (
      <span aria-label={t('common.yes')}>●</span>
    ) : (
      <span className="text-muted-foreground" aria-label={t('common.no')}>
        ·
      </span>
    );
  const columns: Column<ItemRow>[] = [
    { key: 'item', header: t('col.item'), align: 'right', value: (r) => r.item },
    {
      key: 'weight',
      header: t('axis.weight'),
      align: 'right',
      value: (r) => r.weight,
      cell: (r) => f.int(r.weight),
    },
    {
      key: 'value',
      header: t('axis.value'),
      align: 'right',
      value: (r) => r.value,
      cell: (r) => f.int(r.value),
    },
    {
      key: 'ratio',
      header: t('col.ratio'),
      align: 'right',
      value: (r) => (r.weight > 0 && r.value !== null ? r.value / r.weight : null),
      cell: (r) => f.num(r.weight > 0 && r.value !== null ? r.value / r.weight : null, 2),
    },
    {
      key: 'optimum',
      header: t('col.optimum'),
      value: (r) => optimum.has(r.item),
      cell: (r) => mark(optimum.has(r.item)),
    },
    ...run.algorithms.map((a): Column<ItemRow> => ({
      key: a,
      header: a,
      headerNode: <AlgoChip id={a} />,
      value: (r) => sets[a].has(r.item),
      cell: (r) => mark(sets[a].has(r.item)),
    })),
  ];
  return (
    <WidgetCard id="W-72" kind="table" title={t('w72.title')} data={tableData(columns, items)}>
      <DataTable
        columns={columns}
        rows={items}
        rowKey={(r) => String(r.item)}
        maxHeight={420}
        sortLabel={t('common.sortBy')}
        empty={t('common.noData')}
      />
    </WidgetCard>
  );
}

/** W-73 — share of the capacity used by each solution. */
export function W53Capacity({ run, inst }: P) {
  const { t, f, noData } = useLabels();
  const used = (a: string): number | null => {
    const w = inst.results[a]?.weight;
    return typeof w === 'number' && inst.capacity > 0 ? (100 * w) / inst.capacity : null;
  };
  return (
    <WidgetCard
      id="W-73"
      title={t('w73.title')}
      data={{
        columns: [t('col.algorithm'), t('axis.weight'), t('axis.capacity'), t('w73.used')],
        rows: run.algorithms.map((a) => [a, inst.results[a]?.weight ?? null, inst.capacity, used(a)]),
      }}
    >
      <BarChart
        categories={algoCategories(run)}
        series={[{ key: 'used', label: t('w73.used'), color: algoColor('') }]}
        value={(a) => used(a)}
        horizontal
        showValues
        axisLabel={t('w73.used')}
        format={(v) => f.pct(v, 1)}
        ariaLabel={t('w73.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-74 — results of every algorithm on this instance. */
export function W54Results({ run, inst }: P) {
  const { t, f, yesNo } = useLabels();
  const r = (a: string) => inst.results[a];
  const columns: Column<string>[] = [
    { key: 'id', header: t('col.algorithm'), value: (a) => a, cell: (a) => <AlgoChip id={a} /> },
    {
      key: 'value',
      header: t('col.value'),
      align: 'right',
      value: (a) => r(a)?.value ?? null,
      cell: (a) => f.int(r(a)?.value),
    },
    {
      key: 'gap',
      header: t('axis.gap'),
      align: 'right',
      value: (a) => r(a)?.gap_percent ?? null,
      cell: (a) => f.pct(r(a)?.gap_percent),
    },
    {
      key: 'weight',
      header: t('axis.weight'),
      align: 'right',
      value: (a) => r(a)?.weight ?? null,
      cell: (a) => f.int(r(a)?.weight),
    },
    {
      key: 'feasible',
      header: t('col.feasible'),
      value: (a) => r(a)?.feasible ?? null,
      cell: (a) => yesNo(r(a)?.feasible),
    },
    {
      key: 'optimal',
      header: t('col.optimal'),
      value: (a) => r(a)?.is_optimal ?? null,
      cell: (a) => yesNo(r(a)?.is_optimal),
    },
    {
      key: 'proven',
      header: t('col.proven'),
      value: (a) => r(a)?.proven_optimal ?? null,
      cell: (a) => yesNo(r(a)?.proven_optimal),
    },
    {
      key: 'time',
      header: t('axis.time'),
      align: 'right',
      value: (a) => wallTime(r(a)),
      cell: (a) => f.dur(wallTime(r(a))),
    },
    {
      key: 'ratio',
      header: t('col.timeVsRef', { ref: run.reference_algorithm }),
      align: 'right',
      value: (a) => timeRatio(inst, a, run.reference_algorithm),
      cell: (a) => f.ratio(timeRatio(inst, a, run.reference_algorithm)),
    },
    {
      key: 'memory',
      header: t('col.memory'),
      align: 'right',
      value: (a) => r(a)?.cost.working_memory_bytes ?? null,
      cell: (a) => f.bytes(r(a)?.cost.working_memory_bytes),
    },
    {
      key: 'ops',
      header: t('col.operations'),
      align: 'right',
      value: (a) => r(a)?.cost.operations ?? null,
      cell: (a) =>
        r(a)?.cost.operations == null
          ? f.na
          : `${f.int(r(a)?.cost.operations)} ${r(a)?.cost.operations_unit ?? ''}`,
    },
  ];
  return (
    <WidgetCard id="W-74" kind="table" title={t('w74.title')} data={tableData(columns, run.algorithms)}>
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

/** W-75 — wall time per algorithm. */
export function W55Time({ run, inst }: P) {
  const { t, f, noData } = useLabels();
  return (
    <WidgetCard
      id="W-75"
      title={t('w75.title')}
      logToggle
      data={{
        columns: [t('col.algorithm'), `${t('axis.time')} (s)`],
        rows: run.algorithms.map((a) => [a, wallTime(inst.results[a])]),
      }}
    >
      {({ log }) => (
        <BarChart
          categories={algoCategories(run)}
          series={[{ key: 'time', label: t('axis.time'), color: algoColor('') }]}
          value={(a) => wallTime(inst.results[a])}
          horizontal
          log={log}
          showValues
          axisLabel={t('axis.time')}
          format={f.dur}
          ariaLabel={t('w75.title')}
          noData={noData}
        />
      )}
    </WidgetCard>
  );
}

/** W-76 — QUBO trace and other algorithm details; every key of `details` is shown, known or not. */
export function W56Details({ run, inst }: P) {
  const { t, f } = useLabels();
  const format = (key: string, v: unknown) =>
    typeof v === 'number' ? (key.endsWith('_time_s') ? f.dur(v) : f.num(v, 4)) : show(v);
  const withDetails = run.algorithms.filter((a) => Object.keys(inst.results[a]?.details ?? {}).length > 0);
  const qubo = withDetails.filter((a) => isQuboLike(run, a));
  const others = withDetails.filter((a) => !qubo.includes(a));
  const block = (a: string) => (
    <div key={a}>
      <h3 className="text-foreground mb-1 text-sm font-semibold">
        <AlgoChip id={a} /> {algoLabel(run, a)}
      </h3>
      <DefTable value={inst.results[a]?.details ?? {}} format={format} />
    </div>
  );
  return (
    <WidgetCard
      id="W-76"
      kind="plain"
      title={t('w76.title')}
      data={{
        columns: [t('col.algorithm'), t('col.field'), t('col.value')],
        rows: withDetails.flatMap((a) =>
          Object.entries(inst.results[a]?.details ?? {}).map(([k, v]) => [a, k, show(v)]),
        ),
      }}
    >
      {withDetails.length === 0 && <Notice>{t('w54.noDetails')}</Notice>}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">{qubo.map(block)}</div>
      {others.length > 0 && (
        <details className="mt-3">
          <summary className="text-muted-foreground cursor-pointer text-sm">{t('w76.others')}</summary>
          <div className="mt-2 grid grid-cols-1 gap-6 md:grid-cols-3">{others.map(block)}</div>
        </details>
      )}
    </WidgetCard>
  );
}

export function InstanceView() {
  const { t } = useLabels();
  const { active } = useRuns();
  const wanted = useQueryParam('id');
  if (!active) return <EmptyState />;
  const { run } = active;
  const found = wanted !== null ? instanceById(run, Number(wanted)) : undefined;
  const inst = found ?? run.instances[0];
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.instance.intro')} hint={t('page.instance.hint')} selection />
      {wanted !== null && !found && (
        <Notice tone="warning">{t('page.instance.unknown', { id: wanted })}</Notice>
      )}
      {/* The key resets the per-instance choices (selected solution) when the instance changes. */}
      <div key={inst.id} className="space-y-6">
        <W50Header run={run} inst={inst} />
        <W54Results run={run} inst={inst} />
        <Grid>
          <W51Items run={run} inst={inst} />
          <W52SelectionMatrix run={run} inst={inst} />
        </Grid>
        <Grid>
          <W53Capacity run={run} inst={inst} />
          <W55Time run={run} inst={inst} />
        </Grid>
        <W56Details run={run} inst={inst} />
      </div>
    </div>
  );
}
