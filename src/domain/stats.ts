import { bin, quantileSorted } from 'd3-array';

export const finite = (values: (number | null | undefined)[]): number[] =>
  values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

export function mean(values: (number | null | undefined)[]): number | null {
  const v = finite(values);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

export function quantile(values: (number | null | undefined)[], p: number): number | null {
  const v = finite(values).sort((a, b) => a - b);
  return v.length ? (quantileSorted(v, p) ?? null) : null;
}

export const median = (values: (number | null | undefined)[]): number | null => quantile(values, 0.5);

export function max(values: (number | null | undefined)[]): number | null {
  const v = finite(values);
  return v.length ? Math.max(...v) : null;
}

export function min(values: (number | null | undefined)[]): number | null {
  const v = finite(values);
  return v.length ? Math.min(...v) : null;
}

export interface BoxStats {
  n: number;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  /** Whisker ends: most extreme values within 1.5 × IQR of the box. */
  low: number;
  high: number;
  outliers: number[];
}

export function boxStats(values: (number | null | undefined)[]): BoxStats | null {
  const v = finite(values).sort((a, b) => a - b);
  if (!v.length) return null;
  const q1 = quantileSorted(v, 0.25) as number;
  const q3 = quantileSorted(v, 0.75) as number;
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  const inside = v.filter((x) => x >= lo && x <= hi);
  return {
    n: v.length,
    min: v[0],
    q1,
    median: quantileSorted(v, 0.5) as number,
    q3,
    max: v[v.length - 1],
    low: inside.length ? inside[0] : v[0],
    high: inside.length ? inside[inside.length - 1] : v[v.length - 1],
    outliers: v.filter((x) => x < lo || x > hi),
  };
}

export interface Bin {
  x0: number;
  x1: number;
  count: number;
}

export function histogram(values: (number | null | undefined)[], thresholds = 12): Bin[] {
  const v = finite(values);
  if (!v.length) return [];
  return bin()
    .thresholds(thresholds)(v)
    .map((b) => ({ x0: b.x0 ?? 0, x1: b.x1 ?? 0, count: b.length }))
    .filter((b) => b.x1 > b.x0 || b.count > 0);
}

export function countBy<T>(items: T[], key: (item: T) => string): Map<string, number> {
  const m = new Map<string, number>();
  for (const it of items) {
    const k = key(it);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}
