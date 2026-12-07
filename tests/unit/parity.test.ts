import { describe, expect, it } from 'vitest';
import { compareRuns } from '@/domain/parity';
import { loadFixture } from '../helpers';

describe('compareRuns — MATLAB vs Python reference runs', () => {
  const a = loadFixture('matlab').run;
  const b = loadFixture('python').run;
  const parity = compareRuns(a, b);

  it('same algorithms, parameters and instances', () => {
    expect(parity.algorithms).toEqual([
      'bnb',
      'dp',
      'fptas',
      'ga',
      'greedy',
      'ilp',
      'ising',
      'qubo_a10',
      'qubo_octave',
      'qubo_matlab',
      'sa',
    ]);
    expect(parity.onlyInA).toEqual([]);
    expect(parity.onlyInB).toEqual([]);
    expect(parity.parametersEqual).toBe(true);
    expect(parity.instancesEqual).toBe(true);
  });

  it('every algorithm but ilp gives identical values and item sets', () => {
    for (const algo of parity.algorithms.filter((x) => x !== 'ilp')) {
      expect(parity.perAlgo.find((p) => p.algo === algo)).toEqual({
        algo,
        total: 100,
        identical: 100,
        sameValueDifferentItems: 0,
        differentValue: 0,
      });
    }
  });

  it('ilp gives identical values with a different item set on 30 instances', () => {
    expect(parity.perAlgo.find((p) => p.algo === 'ilp')).toEqual({
      algo: 'ilp',
      total: 100,
      identical: 70,
      sameValueDifferentItems: 30,
      differentValue: 0,
    });
    expect(parity.mismatches).toHaveLength(30);
    expect(parity.mismatches.every((m) => m.algo === 'ilp' && m.kind === 'items')).toBe(true);
  });

  it('computes a speed ratio for every algorithm', () => {
    expect(parity.speed).toHaveLength(11);
    for (const s of parity.speed) expect(s.ratio).toBeGreaterThan(0);
  });

  it('detects a changed instance and a changed value', () => {
    const edited = structuredClone(b);
    edited.instances[4].capacity += 1;
    const value = edited.instances[9].results.dp.value;
    edited.instances[9].results.dp.value = (value ?? 0) - 1;
    const p = compareRuns(a, edited);
    expect(p.instancesEqual).toBe(false);
    expect(p.differingInstances).toEqual([edited.instances[4].id]);
    expect(p.perAlgo.find((x) => x.algo === 'dp')?.differentValue).toBe(1);
    expect(p.mismatches.some((m) => m.kind === 'value' && m.instanceId === edited.instances[9].id)).toBe(
      true,
    );
  });

  it('detects a changed parameter', () => {
    const edited = structuredClone(b);
    edited.parameters.seed = 1;
    const p = compareRuns(a, edited);
    expect(p.parametersEqual).toBe(false);
    expect(p.parameters.filter((x) => !x.equal).map((x) => x.key)).toEqual(['seed']);
  });
});
