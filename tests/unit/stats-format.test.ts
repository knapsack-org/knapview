import { describe, expect, it } from 'vitest';
import { makeFormat } from '@/domain/format';
import { boxStats, histogram, mean, median, quantile } from '@/domain/stats';
import { flatten, show, slotFromProject } from '@/data/normalize';
import { exportBaseName, toCsv } from '@/export/csv';
import {
  CHIP_BG,
  algoColor,
  algoInk,
  algoShape,
  algoShort,
  familyColor,
  familyInk,
  familyShort,
} from '@/domain/colors';
import { en } from '@/i18n/en';
import { fr } from '@/i18n/fr';
import { translate } from '@/i18n/useT';

describe('stats', () => {
  it('ignores null and non-finite values', () => {
    expect(mean([1, null, 3, undefined, NaN])).toBe(2);
    expect(median([5, null, 1, 3])).toBe(3);
    expect(mean([])).toBeNull();
  });

  it('computes quartiles and outliers', () => {
    const s = boxStats([1, 2, 3, 4, 5, 6, 7, 8, 100]);
    expect(s?.median).toBe(5);
    expect(s?.q1).toBe(3);
    expect(s?.q3).toBe(7);
    expect(s?.outliers).toEqual([100]);
    expect(s?.high).toBe(8);
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(boxStats([])).toBeNull();
  });

  it('bins every value exactly once', () => {
    const bins = histogram([1, 2, 2, 3, 3, 3, 10], 5);
    expect(bins.reduce((n, b) => n + b.count, 0)).toBe(7);
  });
});

describe('format', () => {
  const f = makeFormat('en');
  const g = makeFormat('fr');

  it('uses adaptive duration units (X-3)', () => {
    expect(f.dur(0.0000921)).toBe('92.1 µs');
    expect(f.dur(0.0126)).toBe('12.6 ms');
    expect(f.dur(62.75)).toBe('62.8 s');
    expect(f.dur(0)).toBe('0 s');
  });

  it('shows missing values as n/a and n/d (N-4)', () => {
    expect(f.num(null)).toBe('n/a');
    expect(g.dur(undefined)).toBe('n/d');
    expect(g.pct(NaN)).toBe('n/d');
  });

  it('formats numbers with the locale (X-7)', () => {
    expect(f.pct(1.0216)).toBe('1.02 %');
    expect(g.pct(1.0216)).toBe('1,02 %');
    expect(f.int(284157)).toBe('284,157');
    expect(f.bytes(175104)).toBe('175 kB');
    expect(g.bytes(175104)).toBe('175 ko');
  });
});

describe('normalisation helpers', () => {
  it('maps projects to slots (N-1)', () => {
    expect(slotFromProject('knapsack-benchmark-matlab')).toBe('matlab');
    expect(slotFromProject('knapsack-benchmark-python')).toBe('python');
    expect(slotFromProject('other')).toBeNull();
    expect(slotFromProject(undefined)).toBeNull();
  });

  it('flattens nested parameters', () => {
    expect(flatten({ seed: 1, tabu: { restarts: 20, deep: { x: true } }, list: [1, 2] })).toEqual({
      seed: 1,
      'tabu.restarts': 20,
      'tabu.deep.x': true,
      list: [1, 2],
    });
    expect(show([1, 2])).toBe('1, 2');
    expect(show(null)).toBe('');
  });
});

describe('export helpers', () => {
  it('quotes CSV cells that need it', () => {
    expect(
      toCsv({
        columns: ['a', 'b'],
        rows: [
          [1, 'x,y'],
          [null, 'say "hi"'],
        ],
      }),
    ).toBe('a,b\r\n1,"x,y"\r\n,"say ""hi"""\r\n');
  });

  it('builds file names without illegal characters (X-5)', () => {
    expect(exportBaseName('knapsack-benchmark-python', '2026-11-14T15:08:15', 'W-31')).toBe(
      'knapsack-benchmark-python-2026-11-14T15-08-15-W-31',
    );
  });
});

describe('colours and dictionaries', () => {
  it('gives known algorithms distinct fixed colours and unknown ones a neutral colour (N-2)', () => {
    const known = ['dp', 'bnb', 'ilp', 'qubo_octave', 'qubo_chz', 'fptas', 'ga', 'greedy', 'ising', 'sa'].map(
      algoColor,
    );
    expect(new Set(known).size).toBe(10);
    expect(algoColor('something_new')).toBe(algoColor('another_new'));
    expect(known).not.toContain(algoColor('something_new'));
    expect(familyColor('uncorrelated')).not.toBe(familyColor('strongly_correlated'));
  });

  it('names algorithms by their capitalised initials in chips', () => {
    expect(['dp', 'bnb', 'ilp', 'qubo_octave', 'qubo_chz'].map(algoShort)).toEqual([
      'DP',
      'BnB',
      'ILP',
      'QUBO Octave',
      'QUBO CHZ',
    ]);
    expect(algoShort('simulated_annealing')).toBe('SIMULATED ANNEALING');
    expect(['uncorrelated', 'weakly_correlated', 'strongly_correlated'].map(familyShort)).toEqual([
      'UC',
      'WC',
      'SC',
    ]);
    expect(familyShort('subset_sum')).toBe('SS');
  });

  it('gives every chip text at least 4.5:1 contrast on the shared chip background', () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: string, b: string) =>
      (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    for (const id of [
      'dp',
      'bnb',
      'ilp',
      'qubo_octave',
      'qubo_matlab',
      'qubo_chz',
      'qubo_a10',
      'fptas',
      'ga',
      'greedy',
      'ising',
      'sa',
      'unknown',
    ])
      expect(ratio(algoInk(id), CHIP_BG)).toBeGreaterThanOrEqual(4.5);
    for (const fam of ['uncorrelated', 'weakly_correlated', 'strongly_correlated', 'unknown'])
      expect(ratio(familyInk(fam), CHIP_BG)).toBeGreaterThanOrEqual(4.5);
  });

  it('gives the 11 current algorithms 11 distinct colours and markers (ADR 0023)', () => {
    const ids = [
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
    ];
    expect(new Set(ids.map(algoColor)).size).toBe(11);
    expect(new Set(ids.map(algoShape)).size).toBe(11);
    expect(['qubo_matlab', 'qubo_a10'].map(algoShort)).toEqual(['QUBO MATLAB', 'QUBO A10']);
  });

  it('has a French text for every English key (FR-07)', () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as (keyof typeof en)[]) expect(fr[key].length).toBeGreaterThan(0);
  });

  it('keeps the same placeholders in both languages', () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
    for (const key of Object.keys(en) as (keyof typeof en)[])
      expect(placeholders(fr[key])).toBe(placeholders(en[key]));
  });

  it('substitutes parameters', () => {
    expect(translate('en', 'w62.shown', { shown: 3, total: 100 })).toBe('3 of 100 instances shown');
    expect(translate('fr', 'w62.shown', { shown: 3, total: 100 })).toBe('3 instances affichées sur 100');
  });
});
