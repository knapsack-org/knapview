import { describe, expect, it } from 'vitest';
import { parseRun } from '@/data/load';
import { algoColor, algoShort } from '@/domain/colors';
import { algoLabel } from '@/domain/selectors';
import { fixtureText } from '../helpers';

// The fixture written back with the ids and names of before 2026-12-07 (ADR 0038), as in the stored showcase runs.
const OLD = { qubo_octave: 'qubo', qubo_matlab: 'qubo_b', qubo_a10: 'qc' } as const;
function oldFile(): string {
  let text = fixtureText('matlab');
  for (const [now, old] of Object.entries(OLD)) text = text.replaceAll(`"${now}"`, `"${old}"`);
  return text
    .replaceAll('QUBO Octave', 'QUBO A')
    .replaceAll('QUBO MATLAB', 'QUBO B')
    .replaceAll('QUBO A10', 'QC');
}

describe('former algorithm ids', () => {
  it('a run file with qubo, qubo_b, qc loads under the new ids and names', () => {
    expect(oldFile()).toContain('"qc"');
    const result = parseRun(oldFile(), 'old.json');
    if (!result.ok) throw new Error(JSON.stringify(result.issues));
    const { run } = result.loaded;
    for (const [now, old] of Object.entries(OLD)) {
      expect(run.algorithms).toContain(now);
      expect(run.algorithms).not.toContain(old);
      expect(run.instances[0].results[now]).toBeDefined();
      expect(run.summary.ranking_by_median_time).toContain(now);
      expect(run.parameters[now]).toBeDefined();
    }
    expect(algoLabel(run, 'qubo_a10')).toBe('QUBO A10 + Tabu Search');
    expect(run.algorithm_info.find((a) => a.id === 'qubo_matlab')?.short_label).toBe('QUBO MATLAB');
  });

  it('chips of a former id (run lists) use the new name and colour', () => {
    expect(algoShort('qc')).toBe('QUBO A10');
    expect(algoColor('qubo')).toBe(algoColor('qubo_octave'));
    expect(algoShort('qaoa_a10')).toBe('QAOA A10');
    expect(algoColor('qaoa')).not.toBe(algoColor('qaoa_a10'));
  });
});
