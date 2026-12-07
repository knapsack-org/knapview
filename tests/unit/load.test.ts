import { describe, expect, it } from 'vitest';
import { joinInstances, parseRun, type InstanceSetFile } from '@/data/load';
import { algoShort } from '@/domain/colors';
import { fixtureObject, fixtureText, loadFixture } from '../helpers';

const reparse = (obj: unknown) => parseRun(JSON.stringify(obj), 'edited.json');

describe('parseRun — reference runs', () => {
  it('loads the MATLAB run into the matlab slot', () => {
    const loaded = loadFixture('matlab');
    expect(loaded.slot).toBe('matlab');
    expect(loaded.run.schema_version).toBe(4);
    expect(loaded.run.instances).toHaveLength(100);
    expect(loaded.run.algorithms).toEqual([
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
    ]); // alphabetical (schema 3)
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
  it.each([[undefined], [1], [2], [3], ['4']])('rejects schema_version %j', (version) => {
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

describe('schema 4: server block and instance set (plan §4)', () => {
  const HASH = 'a'.repeat(64);
  const server = {
    run_id: '01JD0000000000000000000000',
    request: { seed: 2026 },
    code: { benchmark_sha: 'abc1234', server_version: '0.1.0', image_digest: null },
    vm: null,
    processes: 4,
    phases_s: { queued: 0, instances: 1, boot: null, execution: 60, output: 2 },
  };
  /** A server file: instances without weights/values, plus the instance set they come from. */
  const split = () => {
    const obj = fixtureObject('python') as { instances: Record<string, unknown>[] } & Record<string, unknown>;
    const set: InstanceSetFile = {
      format: 'knapsack-instances',
      format_version: 1,
      hash: HASH,
      instances: obj.instances.map((i) => ({
        id: i.id as number,
        weights: i.weights as number[],
        values: i.values as number[],
      })),
    };
    obj.instances = obj.instances.map(({ weights: _w, values: _v, ...rest }) => rest);
    return { obj: { ...obj, server, instance_set: { hash: HASH, file: 'instances.json.gz' } }, set };
  };

  it('accepts the server block', () => {
    const result = reparse({ ...fixtureObject('matlab'), server, instance_set: { hash: HASH } });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.loaded.run.server?.processes).toBe(4);
      expect(result.loaded.run.instance_set?.hash).toBe(HASH);
    }
  });

  it('accepts a null benchmark_sha (decisions D9)', () => {
    const nullSha = { ...server, code: { ...server.code, benchmark_sha: null } };
    expect(reparse({ ...fixtureObject('matlab'), server: nullSha }).ok).toBe(true);
  });

  it('asks for the instance set when instance_set.file is set and the instances are bare', () => {
    const result = reparse(split().obj);
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.issues[0]).toMatchObject({ path: 'instance_set.file', code: 'instance_set' });
  });

  it('rejects bare instances without instance_set.file', () => {
    const { obj } = split();
    const result = reparse({ ...obj, instance_set: undefined });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].path).toBe('instances.0.weights');
  });

  it('joinInstances puts weights and values back and drops the file reference', () => {
    const { obj, set } = split();
    const joined = joinInstances(obj, set);
    expect(joined.instance_set).toEqual({ hash: HASH });
    const result = reparse(joined);
    expect(result.ok).toBe(true);
    if (result.ok)
      expect(result.loaded.run.instances[5].weights).toEqual(loadFixture('python').run.instances[5].weights);
  });

  it('joinInstances refuses another instance set or a missing instance', () => {
    const { obj, set } = split();
    expect(() => joinInstances(obj, { ...set, hash: 'b'.repeat(64) })).toThrow();
    expect(() => joinInstances(obj, { ...set, instances: set.instances.slice(1) })).toThrow(/instance 1/);
  });
});
