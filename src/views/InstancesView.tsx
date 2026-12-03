import { useMemo, useState, type ReactNode } from 'react';
import { BarChart } from '@/charts/BarChart';
import { Heatmap } from '@/charts/Heatmap';
import { ScatterChart } from '@/charts/ScatterChart';
import { AlgoChip, EmptyState, FamilyChip, Grid, PageTitle, Select } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { DataTable, tableData, type Column } from '@/components/DataTable';
import { WidgetCard } from '@/components/WidgetCard';
import type { Instance, Run } from '@/data/schema';
import { algoColor, algoShort, familyColor, familyShape } from '@/domain/colors';
import { families, slowestAlgo, sumWeights, trivialInstances, wallTime } from '@/domain/selectors';
import { countBy } from '@/domain/stats';
import { Link, instanceHref, useNavigate } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { algoChipLabel, useLabels } from './common';

interface P {
  run: Run;
}

export type Outcome = 'all' | 'nonOptimal' | 'allOptimal';

export interface InstanceFilter {
  family: string;
  nMin: number;
  nMax: number;
  outcome: Outcome;
  search: string;
}

type Facet = 'family' | 'n' | 'outcome' | 'search';

const someNonOptimal = (run: Run, i: Instance) =>
  run.algorithms.some((a) => i.results[a]?.is_optimal === false);

/** Instances passing every filter, or every filter but `except` (what that facet's choices count, W-62). */
export function filterInstances(run: Run, filter: InstanceFilter, except?: Facet): Instance[] {
  const search = filter.search.trim();
  const pass: Record<Facet, (i: Instance) => boolean> = {
    family: (i) => filter.family === 'all' || i.family === filter.family,
    n: (i) => i.n >= filter.nMin && i.n <= filter.nMax,
    outcome: (i) => filter.outcome === 'all' || someNonOptimal(run, i) === (filter.outcome === 'nonOptimal'),
    search: (i) => !search || String(i.id).includes(search),
  };
  const facets = (Object.keys(pass) as Facet[]).filter((k) => k !== except);
  return run.instances.filter((i) => facets.every((k) => pass[k](i)));
}

const input =
  'h-9 w-16 rounded-md border border-input bg-background px-2 text-sm text-foreground tabular-nums';
const facetTitle = 'mb-1 text-sm font-semibold text-foreground';

/** One choice of a facet: a toggle button with the number of instances it would leave. */
function Choice({
  pressed,
  n,
  onClick,
  children,
}: {
  pressed: boolean;
  n: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`hover:border-input flex min-h-9 w-full items-center justify-between gap-2 rounded-md border px-2.5 text-left text-sm ${
        pressed ? 'border-foreground bg-muted font-medium' : 'border-transparent'
      } ${n === 0 && !pressed ? 'text-muted-foreground' : 'text-foreground'}`}
    >
      <span className="min-w-0">{children}</span>
      <span className="text-muted-foreground text-[13px] font-normal tabular-nums">{n}</span>
    </button>
  );
}

/** Sizes in about 10 bands: every instance (light) and those passing the other filters (dark); the chosen range is boxed. */
function SizeHistogram({
  run,
  matching,
  filter,
  label,
}: {
  run: Run;
  matching: Instance[];
  filter: InstanceFilter;
  label: string;
}) {
  const ns = run.instances.map((i) => i.n);
  const lo = Math.min(...ns);
  const span = Math.max(...ns) - lo + 1;
  const width = Math.max(1, Math.ceil(span / 10));
  const bins = Array.from({ length: Math.ceil(span / width) }, (_, k) => {
    const from = lo + k * width;
    const to = from + width - 1;
    const inBin = (i: Instance) => i.n >= from && i.n <= to;
    return {
      total: run.instances.filter(inBin).length,
      match: matching.filter(inBin).length,
      inRange: to >= filter.nMin && from <= filter.nMax,
    };
  });
  const H = 72;
  const top = Math.max(1, ...bins.map((b) => b.total));
  const h = (v: number) => (v / top) * (H - 8);
  const sel = bins.flatMap((b, k) => (b.inRange ? [k] : []));
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${bins.length * 28} ${H + 8}`}
      preserveAspectRatio="none"
      className="h-20 w-full"
    >
      {bins.map((b, k) => (
        <g key={k}>
          <rect
            x={k * 28 + 2}
            y={H - h(b.total)}
            width={24}
            height={h(b.total)}
            rx={2}
            className={b.inRange ? 'fill-input' : 'fill-muted'}
          />
          <rect
            x={k * 28 + 2}
            y={H - h(b.match)}
            width={24}
            height={h(b.match)}
            className={b.inRange ? 'fill-muted-foreground' : 'fill-muted-foreground/30'}
          />
        </g>
      ))}
      {sel.length > 0 && (
        <rect
          x={sel[0] * 28 + 0.75}
          y={2}
          width={sel.length * 28 - 1.5}
          height={H + 4}
          rx={4}
          fill="none"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
          className="stroke-foreground"
        />
      )}
    </svg>
  );
}

interface Tag {
  key: string;
  name: string;
  node: ReactNode;
  clear: Partial<InstanceFilter>;
}

/** W-62 — facets with counts (family, size with histogram, outcome) and id search; active filters as removable tags. */
function W40Filters({
  run,
  filter,
  initial,
  onChange,
  shown,
}: {
  run: Run;
  filter: InstanceFilter;
  initial: InstanceFilter;
  onChange: (f: InstanceFilter) => void;
  shown: number;
}) {
  const { t, family } = useLabels();
  const set = (patch: Partial<InstanceFilter>) => onChange({ ...filter, ...patch });
  const byFamily = filterInstances(run, filter, 'family');
  const byOutcome = filterInstances(run, filter, 'outcome');
  const nonOpt = byOutcome.filter((i) => someNonOptimal(run, i)).length;
  const outcomeLabel: Record<Outcome, string> = {
    all: t('w62.all'),
    nonOptimal: t('w62.someNonOptimal'),
    allOptimal: t('w62.allOptimal'),
  };
  const range = t('w62.range', { from: filter.nMin, to: filter.nMax });
  const search = filter.search.trim();
  const tags: Tag[] = [];
  if (filter.family !== 'all')
    tags.push({
      key: 'family',
      name: family(filter.family),
      node: <FamilyChip id={filter.family} />,
      clear: { family: 'all' },
    });
  if (filter.nMin !== initial.nMin || filter.nMax !== initial.nMax)
    tags.push({ key: 'n', name: range, node: range, clear: { nMin: initial.nMin, nMax: initial.nMax } });
  if (filter.outcome !== 'all')
    tags.push({
      key: 'outcome',
      name: outcomeLabel[filter.outcome],
      node: outcomeLabel[filter.outcome],
      clear: { outcome: 'all' },
    });
  if (search)
    tags.push({
      key: 'search',
      name: `${t('w62.search')} ${search}`,
      node: `${t('w62.search')}: ${search}`,
      clear: { search: '' },
    });
  return (
    <WidgetCard id="W-62" kind="plain" title={t('w62.title')}>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-[14rem_minmax(0,1fr)_16rem] xl:gap-8">
        <div role="group" aria-labelledby="w62-family" className="flex flex-col gap-1">
          <p id="w62-family" className={facetTitle}>
            {t('col.family')}
          </p>
          <Choice
            pressed={filter.family === 'all'}
            n={byFamily.length}
            onClick={() => set({ family: 'all' })}
          >
            {t('w62.all')}
          </Choice>
          {families(run).map((fam) => (
            <Choice
              key={fam}
              pressed={filter.family === fam}
              n={byFamily.filter((i) => i.family === fam).length}
              onClick={() => set({ family: fam })}
            >
              <FamilyChip id={fam} /> {family(fam)}
            </Choice>
          ))}
        </div>
        <div role="group" aria-labelledby="w62-n" className="flex min-w-0 flex-col gap-2">
          <p id="w62-n" className={facetTitle}>
            {t('axis.items')}
          </p>
          <SizeHistogram
            run={run}
            matching={filterInstances(run, filter, 'n')}
            filter={filter}
            label={t('w62.histogram', { min: initial.nMin, max: initial.nMax })}
          />
          <div className="text-muted-foreground flex justify-between text-xs tabular-nums" aria-hidden="true">
            <span>{initial.nMin}</span>
            <span>{initial.nMax}</span>
          </div>
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <input
              type="number"
              aria-label={t('w62.nMin')}
              className={input}
              value={filter.nMin}
              onChange={(e) => set({ nMin: Number(e.target.value) || 0 })}
            />
            <span aria-hidden="true">–</span>
            <input
              type="number"
              aria-label={t('w62.nMax')}
              className={input}
              value={filter.nMax}
              onChange={(e) => set({ nMax: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div role="group" aria-labelledby="w62-outcome" className="flex flex-col gap-1">
            <p id="w62-outcome" className={facetTitle}>
              {t('w62.outcome')}
            </p>
            <Choice
              pressed={filter.outcome === 'all'}
              n={byOutcome.length}
              onClick={() => set({ outcome: 'all' })}
            >
              {outcomeLabel.all}
            </Choice>
            <Choice
              pressed={filter.outcome === 'nonOptimal'}
              n={nonOpt}
              onClick={() => set({ outcome: 'nonOptimal' })}
            >
              {outcomeLabel.nonOptimal}
            </Choice>
            <Choice
              pressed={filter.outcome === 'allOptimal'}
              n={byOutcome.length - nonOpt}
              onClick={() => set({ outcome: 'allOptimal' })}
            >
              {outcomeLabel.allOptimal}
            </Choice>
          </div>
          <label className="relative flex items-center">
            <span className="text-muted-foreground pointer-events-none absolute left-2.5">
              <Icon name="search" size={16} />
            </span>
            <input
              type="search"
              aria-label={t('w62.search')}
              placeholder={t('w62.search')}
              className="border-input bg-background text-foreground h-9 w-full rounded-md border pr-2 pl-8 text-sm"
              value={filter.search}
              onChange={(e) => set({ search: e.target.value })}
            />
          </label>
        </div>
      </div>
      <div className="border-border mt-5 flex flex-wrap items-center gap-2 border-t pt-3">
        <span className="text-muted-foreground mr-1 text-sm">
          {tags.length > 0 ? t('w62.active') : t('w62.noFilter')}
        </span>
        {tags.map((tag) => (
          <span
            key={tag.key}
            className="border-input bg-background text-foreground inline-flex h-7 items-center gap-1 rounded-full border pr-0.5 pl-2.5 text-[13px]"
          >
            {tag.node}
            <button
              type="button"
              aria-label={t('w62.remove', { name: tag.name })}
              onClick={() => set(tag.clear)}
              className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-6 items-center justify-center rounded-full"
            >
              <Icon name="close" size={14} />
            </button>
          </span>
        ))}
        {tags.length > 1 && (
          <button
            type="button"
            onClick={() => onChange(initial)}
            className="text-foreground hover:bg-muted ml-1 h-7 rounded-md px-2 text-sm"
          >
            {t('w62.clearAll')}
          </button>
        )}
        <span className="text-muted-foreground ml-auto text-sm tabular-nums">
          {t('w62.shown', { shown, total: run.instances.length })}
        </span>
      </div>
    </WidgetCard>
  );
}

/** W-63 — instance table. */
function W41Table({ run, instances }: { run: Run; instances: Instance[] }) {
  const { t, f } = useLabels();
  const columns: Column<Instance>[] = [
    {
      key: 'id',
      header: t('col.instance'),
      align: 'right',
      value: (i) => i.id,
      cell: (i) => (
        <Link href={instanceHref(i.id)} className="decoration-muted-foreground underline underline-offset-2">
          {i.id}
        </Link>
      ),
    },
    {
      key: 'family',
      header: t('col.family'),
      value: (i) => i.family,
      cell: (i) => <FamilyChip id={i.family} />,
    },
    { key: 'n', header: t('axis.items'), align: 'right', value: (i) => i.n },
    {
      key: 'capacity',
      header: t('axis.capacity'),
      align: 'right',
      value: (i) => i.capacity,
      cell: (i) => f.int(i.capacity),
    },
    {
      key: 'optimum',
      header: t('col.optimum'),
      align: 'right',
      value: (i) => i.optimum,
      cell: (i) => f.int(i.optimum),
    },
    ...run.algorithms.map((a): Column<Instance> => ({
      key: `gap-${a}`,
      header: `${t('col.gapOf')} ${a}`,
      headerNode: (
        <>
          <span className="sr-only">{t('col.gapOf')} </span>
          <AlgoChip id={a} />
        </>
      ),
      align: 'right',
      value: (i) => i.results[a]?.gap_percent ?? null,
      cell: (i) => f.pct(i.results[a]?.gap_percent),
    })),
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
    <WidgetCard id="W-63" kind="table" title={t('w63.title')} data={tableData(columns, instances)}>
      <p className="text-muted-foreground mb-2 text-sm">{t('w63.gaps')}</p>
      <DataTable
        roomy
        columns={columns}
        rows={instances}
        rowKey={(i) => String(i.id)}
        maxHeight={460}
        sortLabel={t('common.sortBy')}
        empty={t('w63.empty')}
        pageSize={25}
        pageLabels={{
          nav: t('w63.page.nav'),
          range: (from, to, total) =>
            t('w10.page.range', { from: f.int(from), to: f.int(to), n: f.int(total) }),
          prev: t('w10.page.prev'),
          next: t('w10.page.next'),
          page: (n) => t('w10.page.n', { n }),
        }}
      />
    </WidgetCard>
  );
}

/** W-64 — instance × algorithm matrix of gap or time. */
function W42Matrix({ run, instances }: { run: Run; instances: Instance[] }) {
  const { t, f, noData } = useLabels();
  const go = useNavigate();
  const [metric, setMetric] = useState<'gap' | 'time'>('gap');
  // One lookup per cell: searching the instances for each of them grows with the square of their number.
  const byId = useMemo(() => new Map(instances.map((i) => [String(i.id), i])), [instances]);
  const valueOf = (a: string, id: string): number | null => {
    const res = byId.get(id)?.results[a];
    return metric === 'gap' ? (res?.gap_percent ?? null) : wallTime(res);
  };
  const format = metric === 'gap' ? (v: number) => f.pct(v) : f.dur;
  return (
    <WidgetCard
      id="W-64"
      title={t('w64.title')}
      subtitle={t('w64.subtitle')}
      data={{
        columns: [t('col.instance'), ...run.algorithms],
        rows: instances.map((i) => [i.id, ...run.algorithms.map((a) => valueOf(a, String(i.id)))]),
      }}
    >
      <div className="mb-2">
        <Select
          label={t('w64.metric')}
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
        tipLines={(a, id, v) => [
          `${t('col.instance')} ${id} · ${algoShort(a)}`,
          `${metric === 'gap' ? t('axis.gap') : t('axis.time')}: ${v === null ? f.na : format(v)}`,
        ]}
        onColumnClick={(id) => go(instanceHref(Number(id)))}
        ariaLabel={t('w64.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-60 — number of instances per family. */
export function W14Families({ run }: P) {
  const { t, f, noData, familyCategories } = useLabels();
  const counts = countBy(run.instances, (i) => i.family);
  const cats = familyCategories(run);
  return (
    <WidgetCard
      id="W-60"
      title={t('w60.title')}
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
        ariaLabel={t('w60.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** W-61 — hardness check: total weight against capacity. */
export function W16Hardness({ run }: P) {
  const { t, f, family, noData, familyLegend } = useLabels();
  const go = useNavigate();
  const trivial = trivialInstances(run).length;
  return (
    <WidgetCard
      id="W-61"
      title={t('w61.title')}
      subtitle={trivial === 0 ? t('w61.noneTrivial') : t('w61.trivial', { n: trivial })}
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
        ariaLabel={t('w61.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

function Loaded({ run }: { run: Run }) {
  const bounds = useMemo(() => {
    const ns = run.instances.map((i) => i.n);
    return { min: Math.min(...ns), max: Math.max(...ns) };
  }, [run]);
  const initial: InstanceFilter = {
    family: 'all',
    nMin: bounds.min,
    nMax: bounds.max,
    outcome: 'all',
    search: '',
  };
  const [filter, setFilter] = useState<InstanceFilter>(initial);
  const instances = useMemo(() => filterInstances(run, filter), [run, filter]);
  return (
    <div className="space-y-6">
      <PageTitle selection />
      <W40Filters run={run} filter={filter} initial={initial} onChange={setFilter} shown={instances.length} />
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

/** Instances, Correlation: the families (W-60) and the weight/capacity check (W-61). */
export function CorrelationView() {
  const { active } = useRuns();
  if (!active) return <EmptyState />;
  return (
    <div className="space-y-6">
      <Grid>
        <W14Families run={active.run} />
        <W16Hardness run={active.run} />
      </Grid>
    </div>
  );
}
