import type { AlgoResult, Instance, Run } from '@/data/schema';
import { max, mean, median } from './stats';

const FAMILY_ORDER = ['uncorrelated', 'weakly_correlated', 'strongly_correlated'];

export const algoLabel = (run: Run, id: string): string => run.summary.algorithms[id]?.algorithm ?? id;

/** The algorithm's own short description (top-level `algorithms[].description`), or null. */
export const algoDescription = (run: Run, id: string): string | null =>
  run.algorithm_info.find((a) => a.id === id)?.description ?? null;

export const wallTime = (r: AlgoResult | undefined): number | null => r?.cost.wall_time_s ?? null;

/** Families present in the run, known ones first in their usual order (NFR-05: nothing hard-coded beyond the order). */
export function families(run: Run): string[] {
  const present = new Set(run.instances.map((i) => i.family));
  const known = FAMILY_ORDER.filter((f) => present.has(f));
  const others = [...present].filter((f) => !FAMILY_ORDER.includes(f)).sort();
  return [...known, ...others];
}

export interface Row {
  inst: Instance;
  res: AlgoResult;
}

export function rows(run: Run, algo: string): Row[] {
  const out: Row[] = [];
  for (const inst of run.instances) {
    const res = inst.results[algo];
    if (res) out.push({ inst, res });
  }
  return out;
}

export interface Outcome {
  optimal: number;
  feasibleNotOptimal: number;
  infeasible: number;
}

export function outcome(run: Run, algo: string): Outcome {
  const o: Outcome = { optimal: 0, feasibleNotOptimal: 0, infeasible: 0 };
  for (const { res } of rows(run, algo)) {
    if (!res.feasible) o.infeasible += 1;
    else if (res.is_optimal) o.optimal += 1;
    else o.feasibleNotOptimal += 1;
  }
  return o;
}

/** An algorithm is "QUBO-type" when its details describe a QUBO model (N-2: detected from the data). */
export function isQuboLike(run: Run, algo: string): boolean {
  const first = run.instances.find((i) => i.results[algo])?.results[algo];
  if (!first) return false;
  return 'variables' in first.details || 'energy' in first.details || /qubo/i.test(algo);
}

export const quboAlgos = (run: Run): string[] => run.algorithms.filter((a) => isQuboLike(run, a));

export const exactAlgos = (run: Run): string[] =>
  run.algorithms.filter((a) => run.summary.algorithms[a]?.exact === true);

export interface FamilyStat {
  family: string;
  count: number;
  optimal: number;
  meanGap: number | null;
  meanTime: number | null;
  maxTime: number | null;
}

export function familyStats(run: Run, algo: string): FamilyStat[] {
  return families(run).map((family) => {
    const rs = rows(run, algo).filter((r) => r.inst.family === family);
    return {
      family,
      count: rs.length,
      optimal: rs.filter((r) => r.res.is_optimal).length,
      meanGap: mean(rs.map((r) => r.res.gap_percent)),
      meanTime: mean(rs.map((r) => wallTime(r.res))),
      maxTime: max(rs.map((r) => wallTime(r.res))),
    };
  });
}

export interface SizeBin {
  lo: number;
  hi: number;
  mid: number;
  label: string;
}

/** Groups of instance sizes `n`: one per distinct size when there are few, otherwise equal-width classes. */
export function sizeBins(run: Run, maxBins = 8): SizeBin[] {
  const sizes = [...new Set(run.instances.map((i) => i.n))].sort((a, b) => a - b);
  if (sizes.length === 0) return [];
  if (sizes.length <= maxBins) return sizes.map((n) => ({ lo: n, hi: n, mid: n, label: String(n) }));
  const lo = sizes[0];
  const hi = sizes[sizes.length - 1];
  const width = Math.ceil((hi - lo + 1) / maxBins);
  const bins: SizeBin[] = [];
  for (let a = lo; a <= hi; a += width) {
    const b = Math.min(a + width - 1, hi);
    bins.push({ lo: a, hi: b, mid: (a + b) / 2, label: a === b ? String(a) : `${a}–${b}` });
  }
  return bins;
}

export function timeBySize(
  run: Run,
  algo: string,
  bins: SizeBin[],
): { bin: SizeBin; median: number | null; count: number }[] {
  const rs = rows(run, algo);
  return bins.map((bin) => {
    const inBin = rs.filter((r) => r.inst.n >= bin.lo && r.inst.n <= bin.hi);
    return { bin, median: median(inBin.map((r) => wallTime(r.res))), count: inBin.length };
  });
}

export const sumWeights = (inst: Instance): number => inst.weights.reduce((a, b) => a + b, 0);

/** Instances where everything fits: not a real knapsack problem. */
export const trivialInstances = (run: Run): Instance[] =>
  run.instances.filter((i) => sumWeights(i) <= i.capacity);

export function slowestAlgo(inst: Instance, algos: string[]): string | null {
  let best: string | null = null;
  let bestTime = -Infinity;
  for (const a of algos) {
    const t = wallTime(inst.results[a]);
    if (t !== null && t > bestTime) {
      bestTime = t;
      best = a;
    }
  }
  return best;
}

/** N-5: time ratios are recomputed from wall time, never read from `cost_ratio_vs_reference`. */
export function timeRatio(inst: Instance, algo: string, reference: string): number | null {
  const a = wallTime(inst.results[algo]);
  const b = wallTime(inst.results[reference]);
  return a !== null && b !== null && b > 0 ? a / b : null;
}

export interface HeadToHead {
  /** Instances where `a` has the smaller gap. */
  aWins: number;
  ties: number;
  bWins: number;
  n: number;
}

export function headToHead(run: Run, a: string, b: string): HeadToHead {
  const h: HeadToHead = { aWins: 0, ties: 0, bWins: 0, n: 0 };
  for (const inst of run.instances) {
    const ga = inst.results[a]?.gap_percent;
    const gb = inst.results[b]?.gap_percent;
    if (typeof ga !== 'number' || typeof gb !== 'number') continue;
    h.n += 1;
    if (Math.abs(ga - gb) < 1e-9) h.ties += 1;
    else if (ga < gb) h.aWins += 1;
    else h.bWins += 1;
  }
  return h;
}

export interface ConsistencyIssue {
  algo: string | null;
  field: string;
  summary: number | null;
  computed: number | null;
}

const close = (a: number | null, b: number | null, rel = 1e-6): boolean => {
  if (a === null || b === null) return a === b;
  return Math.abs(a - b) <= rel * Math.max(1, Math.abs(a), Math.abs(b));
};

/** FR-10 / N-8: recompute the main summary figures from the instances and report differences. */
export function consistency(run: Run): ConsistencyIssue[] {
  const issues: ConsistencyIssue[] = [];
  const check = (algo: string | null, field: string, summary: number | null, computed: number | null) => {
    if (!close(summary, computed)) issues.push({ algo, field, summary, computed });
  };
  check(null, 'num_instances', run.summary.num_instances, run.instances.length);
  for (const a of run.algorithms) {
    const s = run.summary.algorithms[a];
    if (!s) continue;
    const rs = rows(run, a);
    check(a, 'num_optimal', s.num_optimal, rs.filter((r) => r.res.is_optimal).length);
    check(a, 'num_feasible', s.num_feasible, rs.filter((r) => r.res.feasible).length);
    check(a, 'mean_gap_percent', s.mean_gap_percent, mean(rs.map((r) => r.res.gap_percent)));
    check(a, 'max_gap_percent', s.max_gap_percent, max(rs.map((r) => r.res.gap_percent)));
    check(a, 'median_wall_time_s', s.median_wall_time_s, median(rs.map((r) => wallTime(r.res))));
  }
  return issues;
}

export const instanceById = (run: Run, id: number): Instance | undefined =>
  run.instances.find((i) => i.id === id);
