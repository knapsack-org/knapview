import { registerShortLabels } from '@/domain/colors';
import { KNOWN_PROJECTS, slotFromProject, type Slot } from './normalize';
import { RunSchema, SUPPORTED_SCHEMA_VERSION, type Run } from './schema';

export type IssueCode =
  'json' | 'not_object' | 'project' | 'schema_version' | 'type' | 'missing_algorithm' | 'empty';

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
