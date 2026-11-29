import { z } from 'zod';

/** The only `schema_version` of the benchmark JSON output this viewer reads. */
export const SUPPORTED_SCHEMA_VERSION = 4;

/** N-3: MATLAB/Octave `jsonencode` collapses one-element arrays to a scalar and may write empty values. */
export const toArray = (v: unknown): unknown =>
  v === undefined || v === null ? [] : Array.isArray(v) ? v : [v];

/** N-4: any numeric field may be null (or absent) → number | null. */
const num = z.preprocess((v) => (v === undefined ? null : v), z.number().nullable());
const bool = z.preprocess((v) => (v === 1 ? true : v === 0 ? false : v), z.boolean());
const numArray = z.preprocess(toArray, z.array(z.number()));
const strArray = z.preprocess(toArray, z.array(z.string()));
const str = z.preprocess((v) => (v === undefined ? null : v), z.string().nullable());
const anyRecord = z.preprocess(
  (v) => (v === undefined || v === null ? {} : v),
  z.record(z.string(), z.unknown()),
);

export const CostSchema = z
  .object({
    repeats: num,
    wall_time_s: num,
    wall_time_min_s: num,
    cpu_time_s: num,
    working_memory_bytes: num,
    traced_peak_memory_bytes: num, // N-6: Python only
    process_memory_before_bytes: num,
    process_memory_after_bytes: num,
    process_memory_delta_bytes: num,
    operations: num,
    operations_unit: str,
  })
  .passthrough();

export const ResultSchema = z
  .object({
    algorithm: z.string(),
    exact: bool,
    proven_optimal: bool,
    value: num,
    items: numArray,
    weight: num,
    feasible: bool,
    is_optimal: bool,
    gap_percent: num,
    cost: CostSchema,
    details: anyRecord,
    // N-5: cost_ratio_vs_reference is deliberately not read (its cpu ratio is meaningless).
  })
  .passthrough();

export const InstanceSchema = z
  .object({
    id: z.number(),
    family: z.string(),
    n: z.number(),
    capacity: z.number(),
    weights: numArray,
    values: numArray,
    optimum: z.number(),
    optimal_items: numArray,
    results: z.record(z.string(), ResultSchema),
  })
  .passthrough();

export const FamilySummarySchema = z
  .object({
    family: z.string(),
    count: num,
    num_optimal: num,
    mean_gap_percent: num,
    mean_wall_time_s: num,
    max_wall_time_s: num,
    mean_working_memory_bytes: num,
  })
  .passthrough();

export const AlgoSummarySchema = z
  .object({
    algorithm: z.string(),
    exact: bool,
    num_optimal: num,
    num_proven_optimal: num,
    num_feasible: num,
    mean_gap_percent: num,
    max_gap_percent: num,
    total_wall_time_s: num,
    mean_wall_time_s: num,
    median_wall_time_s: num,
    max_wall_time_s: num,
    mean_cpu_time_s: num,
    mean_working_memory_bytes: num,
    median_working_memory_bytes: num,
    max_working_memory_bytes: num,
    mean_operations: num,
    max_operations: num,
    operations_unit: str,
    median_time_ratio_vs_reference: num,
    median_memory_ratio_vs_reference: num,
    by_family: z.preprocess(toArray, z.array(FamilySummarySchema)),
  })
  .passthrough();

/** One entry of the top-level `algorithms` list. */
export const AlgorithmInfoSchema = z
  .object({
    id: z.string(),
    label: str,
    description: str,
    short_label: str,
    exact: bool,
    reference: bool,
    config: anyRecord,
  })
  .passthrough();

/** Inputs of the instance generator (top-level `instance_config`). */
export const InstanceConfigSchema = z
  .object({
    seed: z.number(),
    count: z.number(),
    min_items: z.number(),
    max_items: z.number(),
    max_coefficient: z.number(),
    /** One of the two capacity rules: a share of the total weight, or the weight of that many average items (ADR 0032). */
    capacity_ratio: z.number().optional(),
    capacity_items: z.number().optional(),
    /** Absent in files written before ADR 0023 (2026-11-26): the defaults (DEFAULT_CORRELATION). */
    correlation: z
      .object({
        families: z.array(z.string()),
        weak_noise_ratio: z.number(),
        strong_offset_ratio: z.number(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

/** v4: knapsack-server run metadata (absent in CLI and uploaded files). */
export const ServerInfoSchema = z
  .object({
    run_id: z.string(),
    request: anyRecord,
    // benchmark_sha may be null (decisions D9).
    code: z.object({ benchmark_sha: str, server_version: z.string(), image_digest: str }).passthrough(),
    vm: z
      .object({ type: z.string(), market: z.string(), vcpus: z.number(), region: z.string() })
      .passthrough()
      .nullable(),
    processes: z.number(),
    phases_s: z.record(z.string(), num),
  })
  .passthrough();

/** v4: the instances are stored once per server run; with `file` set the instances omit weights and values (see joinInstances). */
export const InstanceSetRefSchema = z.object({ hash: z.string(), file: z.string().optional() }).passthrough();

export const RunSchema = z
  .object({
    project: z.string(),
    schema_version: z.literal(SUPPORTED_SCHEMA_VERSION),
    algorithms: z.preprocess(toArray, z.array(AlgorithmInfoSchema)),
    // Algorithms whose loader said they could not run where the benchmark ran.
    skipped_algorithms: z.preprocess(
      toArray,
      z.array(z.object({ id: z.string(), reason: str }).passthrough()),
    ),
    instance_config: InstanceConfigSchema,
    reference_algorithm: z.string(),
    description: str,
    created: z.string(),
    environment: anyRecord,
    parameters: anyRecord,
    summary: z
      .object({
        num_instances: z.number(),
        total_time_seconds: num,
        algorithms: z.record(z.string(), AlgoSummarySchema),
        ranking_by_median_time: strArray,
      })
      .passthrough(),
    instances: z.preprocess(toArray, z.array(InstanceSchema)),
    server: ServerInfoSchema.optional(),
    instance_set: InstanceSetRefSchema.optional(),
  })
  .passthrough()
  // The views work on algorithm ids; the full entries (label, description, short_label, …) stay in `algorithm_info`.
  .transform((run) => ({
    ...run,
    algorithm_info: run.algorithms,
    algorithms: run.algorithms.map((a) => a.id),
  }));

export type AlgorithmInfo = z.infer<typeof AlgorithmInfoSchema>;
export type InstanceConfig = z.infer<typeof InstanceConfigSchema>;
export type Cost = z.infer<typeof CostSchema>;
export type AlgoResult = z.infer<typeof ResultSchema>;
export type Instance = z.infer<typeof InstanceSchema>;
export type FamilySummary = z.infer<typeof FamilySummarySchema>;
export type AlgoSummary = z.infer<typeof AlgoSummarySchema>;
export type Run = z.infer<typeof RunSchema>;
export type ServerInfo = z.infer<typeof ServerInfoSchema>;
