import { registerShortLabels } from '@/domain/colors';
import { renameFormerIds } from '@/domain/formerIds';
import { KNOWN_PROJECTS, slotFromProject, type Slot } from './normalize';
import { RunSchema, SUPPORTED_SCHEMA_VERSION, type Run } from './schema';

export type IssueCode =
  | 'json'
  | 'not_object'
  | 'project'
  | 'schema_version'
  | 'type'
  | 'missing_algorithm'
  | 'empty'
  | 'instance_set';

/** N-9: every validation problem carries the JSON path it was found at. */
export interface LoadIssue {
  path: string;
  code: IssueCode;
  detail: string;
}

export interface LoadedRun {
  slot: Slot;
  fileName: string;
  run: Run;
}

export type LoadResult =
  { ok: true; loaded: LoadedRun } | { ok: false; fileName: string; issues: LoadIssue[] };

const MAX_ISSUES = 25;

/** Parse, validate and normalise the text of a run file. Never throws. */
export function parseRun(text: string, fileName: string): LoadResult {
  const fail = (issues: LoadIssue[]): LoadResult => ({
    ok: false,
    fileName,
    issues: issues.slice(0, MAX_ISSUES),
  });

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return fail([{ path: '', code: 'json', detail: e instanceof Error ? e.message : String(e) }]);
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return fail([{ path: '', code: 'not_object', detail: '' }]);
  }
  const obj = raw as Record<string, unknown>;

  // N-1
  const slot = slotFromProject(obj.project);
  if (!slot) {
    return fail([
      { path: 'project', code: 'project', detail: `${String(obj.project)} ∉ {${KNOWN_PROJECTS.join(', ')}}` },
    ]);
  }

  // N-10: only the current schema version is read (older files: re-run the benchmark).
  if (obj.schema_version !== SUPPORTED_SCHEMA_VERSION) {
    return fail([
      {
        path: 'schema_version',
        code: 'schema_version',
        detail: `${JSON.stringify(obj.schema_version ?? null)} ≠ ${SUPPORTED_SCHEMA_VERSION}`,
      },
    ]);
  }

  renameFormerIds(obj);

  // Schema 4: instances without weights/values need their instance set joined first (joinInstances); others embed them.
  const fileRef = (obj.instance_set as { file?: unknown } | undefined)?.file;
  const bare = (Array.isArray(obj.instances) ? (obj.instances as Record<string, unknown>[]) : []).findIndex(
    (i) => i?.weights === undefined || i?.values === undefined,
  );
  if (bare >= 0) {
    return fail([
      fileRef !== undefined
        ? { path: 'instance_set.file', code: 'instance_set', detail: String(fileRef) }
        : { path: `instances.${bare}.weights`, code: 'type', detail: 'weights and values are required' },
    ]);
  }

  const parsed = RunSchema.safeParse(obj);
  if (!parsed.success) {
    return fail(
      parsed.error.issues.map((i) => ({ path: i.path.join('.'), code: 'type' as const, detail: i.message })),
    );
  }
  const run = parsed.data;

  // Semantic checks: every listed algorithm must have a summary and a result in every instance.
  const issues: LoadIssue[] = [];
  if (run.algorithms.length === 0) issues.push({ path: 'algorithms', code: 'empty', detail: '' });
  if (run.instances.length === 0) issues.push({ path: 'instances', code: 'empty', detail: '' });
  for (const a of run.algorithms) {
    if (!run.summary.algorithms[a])
      issues.push({ path: `summary.algorithms.${a}`, code: 'missing_algorithm', detail: a });
  }
  run.instances.forEach((inst, k) => {
    for (const a of run.algorithms) {
      if (!inst.results[a])
        issues.push({ path: `instances.${k}.results.${a}`, code: 'missing_algorithm', detail: a });
    }
  });
  if (issues.length > 0) return fail(issues);

  registerShortLabels(run.algorithm_info);

  return {
    ok: true,
    loaded: { slot, fileName, run },
  };
}

/** Instance set file (`format: "knapsack-instances"`), as written next to a server run (`instances.json.gz`). */
export interface InstanceSetFile {
  format: 'knapsack-instances';
  format_version: 1;
  hash?: string;
  instances: { id: number; weights: number[]; values: number[] }[];
}

/**
 * Schema 4: put the weights and values of `set` back into a run file whose `instance_set.file` names it.
 * The result embeds them and drops `file`, so it is a self-contained v4 file (load it, download it). Throws on a mismatch.
 */
export function joinInstances(run: Record<string, unknown>, set: InstanceSetFile): Record<string, unknown> {
  const ref = run.instance_set as { hash?: string; file?: string } | undefined;
  if (set.format !== 'knapsack-instances') throw new Error(`not an instance set: ${String(set.format)}`);
  if (ref?.hash && set.hash && ref.hash !== set.hash)
    throw new Error(`instance set ${set.hash} ≠ ${ref.hash}`);
  const byId = new Map(set.instances.map((i) => [i.id, i]));
  const instances = (run.instances as Record<string, unknown>[]).map((inst) => {
    const src = byId.get(inst.id as number);
    if (!src) throw new Error(`instance ${String(inst.id)} missing from the instance set`);
    return { ...inst, weights: src.weights, values: src.values };
  });
  const { file: _file, ...instanceSet } = ref ?? {};
  return { ...run, instances, ...(ref ? { instance_set: instanceSet } : {}) };
}
