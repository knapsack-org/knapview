import { describe, expect, it } from 'vitest';
import {
  consistency,
  exactAlgos,
  families,
  familyStats,
  headToHead,
  outcome,
  quboAlgos,
  rows,
  sizeBins,
  slowestAlgo,
  timeBySize,
  timeRatio,
  trivialInstances,
} from '@/domain/selectors';
import { countBy, max } from '@/domain/stats';
import { detailNum } from '@/data/normalize';
import { loadFixture } from '../helpers';

/* Acceptance values of the specification, section 10. */
for (const slot of ['matlab', 'python'] as const) {
  describe(`acceptance values — ${slot} run`, () => {
    const { run } = loadFixture(slot);

    it('has 100 instances in three families (34 / 33 / 33)', () => {
      expect(run.instances).toHaveLength(100);
      expect(families(run)).toEqual(['uncorrelated', 'weakly_correlated', 'strongly_correlated']);
      const counts = countBy(run.instances, (i) => i.family);
      expect(counts.get('uncorrelated')).toBe(34);
      expect(counts.get('weakly_correlated')).toBe(33);
      expect(counts.get('strongly_correlated')).toBe(33);
    });

    it('exact methods are optimal on every instance', () => {
      expect(exactAlgos(run)).toEqual(['bnb', 'dp', 'ilp']);
      for (const a of ['dp', 'bnb', 'ilp']) {
        expect(outcome(run, a)).toEqual({ optimal: 100, feasibleNotOptimal: 0, infeasible: 0 });
        expect(run.summary.algorithms[a].num_proven_optimal).toBe(100);
      }
    });

    it('QUBO variants: 44 optimal, all feasible, mean gap 1.02 %, max gap 4.80 %', () => {
      expect(quboAlgos(run)).toEqual(['qubo', 'qubo_chz']);
      for (const a of ['qubo', 'qubo_chz']) {
        expect(outcome(run, a)).toEqual({ optimal: 44, feasibleNotOptimal: 56, infeasible: 0 });
        expect(run.summary.algorithms[a].mean_gap_percent).toBeCloseTo(1.0216, 4);
        expect(run.summary.algorithms[a].max_gap_percent).toBeCloseTo(4.8, 6);
        const strong = familyStats(run, a).find((s) => s.family === 'strongly_correlated');
        expect(strong?.count).toBe(33);
        expect(strong?.optimal).toBe(7);
      }
    });

    it('qubo and qubo_chz tie on every instance', () => {
      expect(headToHead(run, 'qubo', 'qubo_chz')).toEqual({ aWins: 0, ties: 100, bWins: 0, n: 100 });
    });

    it('branch and bound explores at most 284 157 nodes', () => {
      expect(max(rows(run, 'bnb').map((r) => detailNum(r.res.details, 'nodes')))).toBe(284157);
    });

    it('has no trivial instance and a summary consistent with its instances', () => {
      expect(trivialInstances(run)).toHaveLength(0);
      expect(consistency(run)).toEqual([]);
    });
  });
}

describe('rankings', () => {
  it('MATLAB: ilp, dp, bnb, qubo_chz, qubo', () => {
    expect(loadFixture('matlab').run.summary.ranking_by_median_time).toEqual([
      'ilp',
      'dp',
      'bnb',
      'qubo_chz',
      'qubo',
    ]);
  });
  it('Python: dp, bnb, ilp, qubo, qubo_chz', () => {
    expect(loadFixture('python').run.summary.ranking_by_median_time).toEqual([
      'dp',
      'bnb',
      'ilp',
      'qubo',
      'qubo_chz',
    ]);
  });
});

describe('derived values', () => {
  const { run } = loadFixture('python');

  it('size classes cover every instance exactly once', () => {
    const bins = sizeBins(run);
    expect(bins.length).toBeGreaterThan(1);
    expect(bins.length).toBeLessThan(9);
    const total = timeBySize(run, 'dp', bins).reduce((n, b) => n + b.count, 0);
    expect(total).toBe(100);
  });

  it('time ratio against the reference is 1 for the reference itself (N-5)', () => {
    expect(timeRatio(run.instances[0], 'dp', 'dp')).toBe(1);
    expect(timeRatio(run.instances[0], 'qubo', 'dp')).toBeGreaterThan(1);
  });

  it('finds the slowest algorithm of an instance', () => {
    expect(['qubo', 'qubo_chz']).toContain(slowestAlgo(run.instances[0], run.algorithms));
  });

  it('reports a summary figure that disagrees with the instances (FR-10)', () => {
    const edited = structuredClone(run);
    edited.summary.algorithms.qubo.num_optimal = 45;
    expect(consistency(edited)).toEqual([{ algo: 'qubo', field: 'num_optimal', summary: 45, computed: 44 }]);
  });
});
