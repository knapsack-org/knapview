'use client';

import { useMemo, useState } from 'react';
import { Heatmap } from '@/charts/Heatmap';
import { AlgoChip, EmptyState, FamilyChip, PageTitle, Select } from '@/components/bits';
import { DataTable, tableData, type Column } from '@/components/DataTable';
import { WidgetCard } from '@/components/WidgetCard';
import type { Instance, Run } from '@/data/schema';
import { algoShort, familyShort } from '@/domain/colors';
import { families, instanceById, slowestAlgo, wallTime } from '@/domain/selectors';
import { Link, instanceHref, useNavigate } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { algoChipLabel, useLabels } from './common';

export interface InstanceFilter {
  family: string;
  nMin: number;
  nMax: number;
  onlyNonOptimal: boolean;
  search: string;
}

export function filterInstances(run: Run, filter: InstanceFilter): Instance[] {
  const search = filter.search.trim();
  return run.instances.filter((i) => {
    if (filter.family !== 'all' && i.family !== filter.family) return false;
    if (i.n < filter.nMin || i.n > filter.nMax) return false;
    if (filter.onlyNonOptimal && run.algorithms.every((a) => i.results[a]?.is_optimal !== false)) return false;
    if (search && !String(i.id).includes(search)) return false;
    return true;
  });
}

const input = 'w-20 rounded-md border border-input bg-background px-2 py-1 text-sm text-foreground';

/** W-40 — filters (one row above the table and the matrix). */
function W40Filters({ run, filter, onChange, shown }: { run: Run; filter: InstanceFilter; onChange: (f: InstanceFilter) => void; shown: number }) {
  const { t, family } = useLabels();
  return (
    <WidgetCard id="W-40" kind="plain" title={t('w40.title')} subtitle={t('w40.shown', { shown, total: run.instances.length })}>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            label={t('col.family')}
            value={filter.family}
            options={[{ value: 'all', label: t('w40.allFamilies') }, ...families(run).map((fam) => ({ value: fam, label: `${familyShort(fam)} — ${family(fam)}` }))]}
            onChange={(v) => onChange({ ...filter, family: v })}
          />
          {filter.family !== 'all' && <FamilyChip id={filter.family} />}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {t('w40.nMin')}
          <input type="number" className={input} value={filter.nMin} onChange={(e) => onChange({ ...filter, nMin: Number(e.target.value) || 0 })} />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {t('w40.nMax')}
          <input type="number" className={input} value={filter.nMax} onChange={(e) => onChange({ ...filter, nMax: Number(e.target.value) || 0 })} />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={filter.onlyNonOptimal} onChange={(e) => onChange({ ...filter, onlyNonOptimal: e.target.checked })} />
          {t('w40.onlyNonOptimal')}
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {t('w40.search')}
          <input type="search" className={input} value={filter.search} onChange={(e) => onChange({ ...filter, search: e.target.value })} />
        </label>
      </div>
    </WidgetCard>
  );
}

/** W-41 — instance table. */
function W41Table({ run, instances }: { run: Run; instances: Instance[] }) {
  const { t, f } = useLabels();
  const columns: Column<Instance>[] = [
    {
      key: 'id',
      header: t('col.instance'),
      align: 'right',
      value: (i) => i.id,
      cell: (i) => (
        <Link href={instanceHref(i.id)} className="underline decoration-muted-foreground underline-offset-2">
          {i.id}
        </Link>
      ),
    },
    { key: 'family', header: t('col.family'), value: (i) => i.family, cell: (i) => <FamilyChip id={i.family} /> },
    { key: 'n', header: t('axis.items'), align: 'right', value: (i) => i.n },
    { key: 'capacity', header: t('axis.capacity'), align: 'right', value: (i) => i.capacity, cell: (i) => f.int(i.capacity) },
    { key: 'optimum', header: t('col.optimum'), align: 'right', value: (i) => i.optimum, cell: (i) => f.int(i.optimum) },
    ...run.algorithms.map(
      (a): Column<Instance> => ({
        key: `gap-${a}`,
        header: `${t('col.gapOf')} ${a}`,
        headerNode: (
          <>
            {t('col.gapOf')} <AlgoChip id={a} />
          </>
        ),
        align: 'right',
        value: (i) => i.results[a]?.gap_percent ?? null,
        cell: (i) => f.pct(i.results[a]?.gap_percent),
      }),
    ),
    {
      key: 'slowest',
      header: t('col.slowest'),
      value: (i) => slowestAlgo(i, run.algorithms),
      cell: (i) => {
        const a = slowestAlgo(i, run.algorithms);
        return a ? (
          <span className="inline-flex items-center gap-1.5">
            <AlgoChip id={a} /> {f.dur(wallTime(i.results[a]))}
          </span>
        ) : (
          f.na
        );
      },
    },
  ];
  return (
    <WidgetCard id="W-41" kind="table" title={t('w41.title')} data={tableData(columns, instances)}>
      <DataTable columns={columns} rows={instances} rowKey={(i) => String(i.id)} maxHeight={460} sortLabel={t('common.sortBy')} empty={t('w41.empty')} />
    </WidgetCard>
  );
}

/** W-42 — instance × algorithm matrix of gap or time. */
function W42Matrix({ run, instances }: { run: Run; instances: Instance[] }) {
  const { t, f, noData } = useLabels();
  const go = useNavigate();
  const [metric, setMetric] = useState<'gap' | 'time'>('gap');
  const valueOf = (a: string, id: string): number | null => {
    const res = instanceById(run, Number(id))?.results[a];
    return metric === 'gap' ? (res?.gap_percent ?? null) : wallTime(res);
  };
  const format = metric === 'gap' ? (v: number) => f.pct(v) : f.dur;
  return (
    <WidgetCard
      id="W-42"
      title={t('w42.title')}
      subtitle={t('w42.subtitle')}
      data={{
        columns: [t('col.instance'), ...run.algorithms],
        rows: instances.map((i) => [i.id, ...run.algorithms.map((a) => valueOf(a, String(i.id)))]),
      }}
    >
      <div className="mb-2">
        <Select
          label={t('w42.metric')}
          value={metric}
          options={[
            { value: 'gap', label: t('axis.gap') },
            { value: 'time', label: t('axis.time') },
          ]}
          onChange={(v) => setMetric(v === 'time' ? 'time' : 'gap')}
        />
      </div>
      <Heatmap
        rows={run.algorithms.map((a) => ({ key: a, ...algoChipLabel(a) }))}
        columns={instances.map((i) => ({ key: String(i.id), label: String(i.id) }))}
        value={valueOf}
        log={metric === 'time'}
        format={format}
        columnAxisLabel={t('col.instance')}
        legendLabel={metric === 'gap' ? t('axis.gap') : t('axis.time')}
        tipLines={(a, id, v) => [`${t('col.instance')} ${id} · ${algoShort(a)}`, `${metric === 'gap' ? t('axis.gap') : t('axis.time')}: ${v === null ? f.na : format(v)}`]}
        onColumnClick={(id) => go(instanceHref(Number(id)))}
        ariaLabel={t('w42.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

function Loaded({ run }: { run: Run }) {
  const { t } = useLabels();
  const bounds = useMemo(() => {
    const ns = run.instances.map((i) => i.n);
    return { min: Math.min(...ns), max: Math.max(...ns) };
  }, [run]);
  const [filter, setFilter] = useState<InstanceFilter>({ family: 'all', nMin: bounds.min, nMax: bounds.max, onlyNonOptimal: false, search: '' });
  const instances = useMemo(() => filterInstances(run, filter), [run, filter]);
  return (
    <div className="space-y-6">
      <PageTitle intro={t('page.instances.intro')} />
      <W40Filters run={run} filter={filter} onChange={setFilter} shown={instances.length} />
      <W42Matrix run={run} instances={instances} />
      <W41Table run={run} instances={instances} />
    </div>
  );
}

export function InstancesView() {
  const { active } = useRuns();
  if (!active) return <EmptyState />;
  // The key resets the filters when the active run changes.
  return <Loaded key={`${active.slot}-${active.run.created}`} run={active.run} />;
}
