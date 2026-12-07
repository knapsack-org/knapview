/** Algorithm ids renamed on 2026-12-07 (ADR 0038): stored runs and run lists show them under the new id and name. */
export const FORMER_IDS: Record<string, { id: string; label: string; short: string }> = {
  qubo: { id: 'qubo_octave', label: 'QUBO Octave + Tabu Search', short: 'QUBO Octave' },
  qubo_b: { id: 'qubo_matlab', label: 'QUBO MATLAB + Tabu Search', short: 'QUBO MATLAB' },
  qc: { id: 'qubo_a10', label: 'QUBO A10 + Tabu Search', short: 'QUBO A10' },
};

/** The current id of an algorithm id. */
export const currentId = (id: string): string => FORMER_IDS[id]?.id ?? id;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Rename the keys that are former ids; a value with an `algorithm` label gets the new label. */
function renameKeys(rec: unknown): void {
  if (!isObj(rec)) return;
  for (const [old, now] of Object.entries(FORMER_IDS)) {
    if (!(old in rec) || now.id in rec) continue;
    const v = rec[old];
    if (isObj(v) && typeof v.algorithm === 'string') v.algorithm = now.label;
    rec[now.id] = v;
    delete rec[old];
  }
}

const renameList = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map((x) => (typeof x === 'string' ? currentId(x) : x))
    : typeof v === 'string'
      ? currentId(v)
      : v;

/**
 * Rewrite a parsed run file (before validation) so former ids read as the current ones: ids, labels and short labels
 * of the algorithm entries, the per-algorithm records and the id lists. Descriptions and config stay as written.
 */
export function renameFormerIds(run: Obj): void {
  const entries = Array.isArray(run.algorithms) ? run.algorithms : [run.algorithms];
  for (const a of entries) {
    const now = isObj(a) && typeof a.id === 'string' ? FORMER_IDS[a.id] : undefined;
    if (!now || !isObj(a)) continue;
    a.id = now.id;
    a.label = now.label;
    a.short_label = now.short;
  }
  const skipped = Array.isArray(run.skipped_algorithms) ? run.skipped_algorithms : [run.skipped_algorithms];
  for (const s of skipped) if (isObj(s) && typeof s.id === 'string') s.id = currentId(s.id);
  run.reference_algorithm = renameList(run.reference_algorithm);
  renameKeys(run.parameters);
  if (isObj(run.summary)) {
    renameKeys(run.summary.algorithms);
    run.summary.ranking_by_median_time = renameList(run.summary.ranking_by_median_time);
  }
  const instances = Array.isArray(run.instances) ? run.instances : [run.instances];
  for (const i of instances) if (isObj(i)) renameKeys(i.results);
  if (isObj(run.server) && isObj(run.server.request) && 'algorithms' in run.server.request)
    run.server.request.algorithms = renameList(run.server.request.algorithms);
}
