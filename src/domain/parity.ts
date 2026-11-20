import { flatten, show } from '@/data/normalize';
import type { Run } from '@/data/schema';
import { rows, wallTime } from './selectors';
import { median } from './stats';

export interface ParamDiff {
  key: string;
  a: string;
  b: string;
  equal: boolean;
}

export type MismatchKind = 'value' | 'items';

export interface Mismatch {
  instanceId: number;
  algo: string;
  kind: MismatchKind;
  valueA: number | null;
  valueB: number | null;
  itemsA: number[];
  itemsB: number[];
}

export interface AlgoParity {
  algo: string;
  total: number;
  /** Same value and same item set. */
  identical: number;
  /** Same value, different item set (several optimal solutions, e.g. ILP ties). */
  sameValueDifferentItems: number;
  differentValue: number;
}

export interface SpeedRatio {
  algo: string;
  medianA: number | null;
  medianB: number | null;
  /** medianA / medianB: above 1 means run A is slower. */
  ratio: number | null;
}

export interface Parity {
  algorithms: string[];
  onlyInA: string[];
  onlyInB: string[];
  parameters: ParamDiff[];
  parametersEqual: boolean;
  instanceCountA: number;
  instanceCountB: number;
  /** Ids of instances whose weights, values or capacity differ (or that exist in one run only). */
  differingInstances: number[];
  instancesEqual: boolean;
  perAlgo: AlgoParity[];
  mismatches: Mismatch[];
  speed: SpeedRatio[];
}

const sameSet = (a: number[], b: number[]): boolean => {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((v, i) => v === sb[i]);
};

const sameArray = (a: number[], b: number[]): boolean =>
  a.length === b.length && a.every((v, i) => v === b[i]);

/** Parameters that legitimately differ between the two projects are not part of the comparison. */
const IGNORED_PARAMS = new Set(['timing.trace_memory']);

/** Compare two runs (A = MATLAB, B = Python by convention). */
export function compareRuns(a: Run, b: Run): Parity {
  const algorithms = a.algorithms.filter((x) => b.algorithms.includes(x));

  const fa = flatten(a.parameters);
  const fb = flatten(b.parameters);
  const keys = [...new Set([...Object.keys(fa), ...Object.keys(fb)])]
    .filter((k) => !IGNORED_PARAMS.has(k))
    .sort();
  const parameters = keys.map((key) => {
    const va = show(fa[key]);
    const vb = show(fb[key]);
    return { key, a: va, b: vb, equal: va === vb };
  });

  const byIdB = new Map(b.instances.map((i) => [i.id, i]));
  const byIdA = new Map(a.instances.map((i) => [i.id, i]));
  const differingInstances: number[] = [];
  for (const ia of a.instances) {
    const ib = byIdB.get(ia.id);
    if (
      !ib ||
      ia.capacity !== ib.capacity ||
      !sameArray(ia.weights, ib.weights) ||
      !sameArray(ia.values, ib.values)
    ) {
      differingInstances.push(ia.id);
    }
  }
  for (const ib of b.instances) if (!byIdA.has(ib.id)) differingInstances.push(ib.id);

  const mismatches: Mismatch[] = [];
  const perAlgo = algorithms.map((algo) => {
    const p: AlgoParity = { algo, total: 0, identical: 0, sameValueDifferentItems: 0, differentValue: 0 };
    for (const ia of a.instances) {
      const ra = ia.results[algo];
      const rb = byIdB.get(ia.id)?.results[algo];
      if (!ra || !rb) continue;
      p.total += 1;
      const base = {
        instanceId: ia.id,
        algo,
        valueA: ra.value,
        valueB: rb.value,
        itemsA: ra.items,
        itemsB: rb.items,
      };
      if (ra.value !== rb.value) {
        p.differentValue += 1;
        mismatches.push({ ...base, kind: 'value' });
      } else if (!sameSet(ra.items, rb.items)) {
        p.sameValueDifferentItems += 1;
        mismatches.push({ ...base, kind: 'items' });
      } else {
        p.identical += 1;
      }
    }
    return p;
  });

  const speed = algorithms.map((algo) => {
    const medianA = median(rows(a, algo).map((r) => wallTime(r.res)));
    const medianB = median(rows(b, algo).map((r) => wallTime(r.res)));
    return {
      algo,
      medianA,
      medianB,
      ratio: medianA !== null && medianB !== null && medianB > 0 ? medianA / medianB : null,
    };
  });

  return {
    algorithms,
    onlyInA: a.algorithms.filter((x) => !b.algorithms.includes(x)),
    onlyInB: b.algorithms.filter((x) => !a.algorithms.includes(x)),
    parameters,
    parametersEqual: parameters.every((p) => p.equal),
    instanceCountA: a.instances.length,
    instanceCountB: b.instances.length,
    differingInstances,
    instancesEqual: differingInstances.length === 0,
    perAlgo,
    mismatches,
    speed,
  };
}
