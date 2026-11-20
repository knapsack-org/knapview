import { describe, expect, it } from 'vitest';
import { parseRun } from '@/data/load';
import { algoShort } from '@/domain/colors';
import { fixtureObject, fixtureText, loadFixture } from '../helpers';

const reparse = (obj: unknown) => parseRun(JSON.stringify(obj), 'edited.json');

describe('parseRun — reference runs', () => {
  it('loads the MATLAB run into the matlab slot', () => {
    const loaded = loadFixture('matlab');
    expect(loaded.slot).toBe('matlab');
    expect(loaded.run.schema_version).toBe(3);
    expect(loaded.run.instances).toHaveLength(100);
    expect(loaded.run.algorithms).toEqual(['bnb', 'dp', 'ilp', 'qubo', 'qubo_chz']); // alphabetical (schema 3)
  });

  it('loads the Python run into the python slot', () => {
    const loaded = loadFixture('python');
    expect(loaded.slot).toBe('python');
    expect(loaded.run.environment.interpreter).toBe('Python');
    expect(loaded.run.instances).toHaveLength(100);
  });

  it('keeps each algorithm entry and the instance config', () => {
    const { run } = loadFixture('matlab');
    const bnb = run.algorithm_info.find((a) => a.id === 'bnb');
    expect(bnb?.exact).toBe(true);
    expect(bnb?.config.max_nodes).toBe(5000000);
    expect(run.instance_config).toMatchObject({ seed: 2026, count: 100, min_items: 10, max_items: 48 });
  });

  it('keeps the schema 3 fields: description, short_label, reference, skipped_algorithms', () => {
    const { run } = loadFixture('python');
    const dp = run.algorithm_info.find((a) => a.id === 'dp');
    expect(dp).toMatchObject({ label: 'Dynamic Programming 0-1', short_label: 'DP', reference: true });
    expect(dp?.description).toMatch(/^Exact table/);
    expect(run.skipped_algorithms).toEqual([]);
  });

  it("names algorithm chips with the run's short_label", () => {
    const obj = fixtureObject('python') as { algorithms: { id: string; short_label: string }[] };
    obj.algorithms.find((a) => a.id === 'bnb')!.short_label = 'B&B';
    expect(reparse(obj).ok).toBe(true);
    expect(algoShort('bnb')).toBe('B&B');
    loadFixture('python'); // restore the fixture's short names for the other tests
    expect(algoShort('bnb')).toBe('BnB');
  });

  it('keeps null numeric fields as null (N-4)', () => {
    // GLPK reports no node count in the Octave run
    expect(loadFixture('matlab').run.summary.algorithms.ilp.mean_operations).toBeNull();
  });
});

describe('parseRun — schema_version (N-10)', () => {
  it.each([[undefined], [1], [2], ['3']])('rejects schema_version %j', (version) => {
    const obj = fixtureObject('python');
    if (version === undefined) delete obj.schema_version;
    else obj.schema_version = version;
    const result = reparse(obj);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues[0].code).toBe('schema_version');
      expect(result.issues[0].path).toBe('schema_version');
    }
  });

  it('rejects a version 1 algorithm list (ids only)', () => {
    const obj = fixtureObject('python');
    obj.algorithms = ['dp', 'bnb'];
    expect(reparse(obj).ok).toBe(false);
  });

  it('rejects a file without instance_config', () => {
    const obj = fixtureObject('python');
    delete obj.instance_config;
    expect(reparse(obj).ok).toBe(false);
  });
});

describe('parseRun — validation errors (N-1, N-9)', () => {
  it('reports invalid JSON', () => {
    const result = parseRun('{ not json', 'broken.json');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].code).toBe('json');
  });

  it('rejects a JSON value that is not an object', () => {
    const result = parseRun('[1, 2]', 'array.json');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].code).toBe('not_object');
  });

  it('rejects an unknown project', () => {
    const result = reparse({ ...fixtureObject('matlab'), project: 'something-else' });
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.issues[0]).toEqual({ path: 'project', code: 'project', detail: result.issues[0].detail });
  });

  it('gives the JSON path of a wrongly typed field', () => {
    const obj = fixtureObject('matlab') as { instances: Record<string, unknown>[] };
    obj.instances[3].capacity = 'large';
    const result = reparse(obj);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.map((i) => i.path)).toContain('instances.3.capacity');
  });

  it('reports a listed algorithm that has no results', () => {
    const obj = fixtureObject('matlab') as { instances: { results: Record<string, unknown> }[] };
    delete obj.instances[0].results.bnb;
    const result = reparse(obj);
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.issues[0]).toEqual({
        path: 'instances.0.results.bnb',
        code: 'missing_algorithm',
        detail: 'bnb',
      });
  });
});

describe('parseRun — normalisation (N-3, N-6)', () => {
  it('turns scalar and missing array fields into arrays', () => {
    const obj = fixtureObject('matlab') as {
      instances: { results: Record<string, { items: unknown }>; optimal_items: unknown }[];
    };
    obj.instances[0].results.dp.items = 7; // jsonencode writes a one-element array as a scalar
    obj.instances[0].results.bnb.items = null;
    obj.instances[0].optimal_items = 7;
    const result = reparse(obj);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const first = result.loaded.run.instances[0];
      expect(first.results.dp.items).toEqual([7]);
      expect(first.results.bnb.items).toEqual([]);
      expect(first.optimal_items).toEqual([7]);
    }
  });

  it('accepts fields that exist in one project only', () => {
    const matlab = loadFixture('matlab').run.instances[0].results.dp.cost;
    const python = loadFixture('python').run.instances[0].results.dp.cost;
    expect(matlab.traced_peak_memory_bytes).toBeNull(); // absent in the MATLAB output
    expect('traced_peak_memory_bytes' in python).toBe(true);
  });

  it('is deterministic: parsing the same text twice gives equal runs', () => {
    const text = fixtureText('python');
    const a = parseRun(text, 'a.json');
    const b = parseRun(text, 'a.json');
    expect(a).toEqual(b);
  });
});
