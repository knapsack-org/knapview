/**
 * knapsack-server API types, hand-copied from `knapsack-server/libs/contracts/src` (main 6ffcc0e) until
 * `pnpm contracts:knapview` generates this file (PLAN §10). Types only: the server validates, Knapview trusts its API.
 */

export const API_PREFIX = '/api/v1';

export const ENVIRONMENTS = ['matlab', 'python'] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

/** Run limits (Q11, decisions D3). */
export const LIMITS = {
  maxInstances: 100,
  maxItems: 200,
  maxRepeats: 5,
  maxCoefficient: 1000,
  maxQueued: 5,
} as const;
export const REFERENCE_ALGORITHM = 'dp';
export const DEFAULT_INSTANCE_CONFIG = {
  count: 100,
  min_items: 10,
  max_items: 48,
  max_coefficient: 100,
  capacity_ratio: 0.5,
} as const;

export interface RequestInstances {
  count: number;
  min_items: number;
  max_items: number;
  max_coefficient: number;
  capacity_ratio: number;
}

/** Instance families, in the generator's default rotation order. */
export const FAMILIES = ['uncorrelated', 'weakly_correlated', 'strongly_correlated'] as const;
export type Family = (typeof FAMILIES)[number];

/** `instances.correlation` (ADR 0023): families rotated in this order, weak noise and strong offset ratios in [0, 1]. */
export interface Correlation {
  families: Family[];
  weak_noise_ratio: number;
  strong_offset_ratio: number;
}
/** Same values as the benchmarks' settings; also what a run file without `correlation` was generated with. */
export const DEFAULT_CORRELATION: Correlation = {
  families: [...FAMILIES],
  weak_noise_ratio: 0.1,
  strong_offset_ratio: 0.1,
};

/** Partial algorithm settings; `repeats` ≤ LIMITS.maxRepeats, the rest is checked against the algorithm's config schema. */
export type RequestAlgorithmConfig = { repeats?: number } & Record<string, unknown>;

/** Body of `POST /api/v1/runs` (contracts `RunRequestInput`): every field optional. */
export interface RunRequestInput {
  environments?: Environment[];
  /** Drawn by the server when absent; the stored `RunRequest.seed` tells which one was used. */
  seed?: number;
  instances?: Partial<RequestInstances> & { correlation?: Partial<Correlation> };
  /** Absent = every catalog algorithm; the reference `dp` is always added by the server. */
  algorithms?: string[];
  algorithm_config?: Record<string, RequestAlgorithmConfig>;
}

/** The request after parsing, defaults filled in (`Run.request`). */
export interface RunRequest {
  environments: Environment[];
  seed: number;
  instances: RequestInstances;
  algorithms?: string[];
  algorithm_config: Record<string, RequestAlgorithmConfig>;
}

export const RUN_STATUSES = [
  'queued',
  'preparing',
  'starting',
  'running',
  'formatting',
  'succeeded',
  'failed',
  'cancelled',
] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];
export const TERMINAL_STATUSES: readonly RunStatus[] = ['succeeded', 'failed', 'cancelled'];
export const isTerminalStatus = (status: RunStatus): boolean => TERMINAL_STATUSES.includes(status);

export const ENV_STATES = ['pending', 'booting', 'running', 'uploading', 'done', 'failed'] as const;
export type EnvState = (typeof ENV_STATES)[number];

export const PHASES = ['queued', 'instances', 'boot', 'execution', 'output'] as const;
export type Phase = (typeof PHASES)[number];

export interface Vm {
  instanceId: string;
  type: string;
  market: 'spot' | 'on-demand';
}

export interface PhaseSpan {
  start: string;
  end: string | null;
}

export interface EnvProgress {
  state: EnvState;
  vm: Vm | null;
  processes: number | null;
  instancesDone: number;
  instancesTotal: number;
  currentAlgorithm: string | null;
  startedAt: string | null;
  etaSeconds: number | null;
}

/** What the API and SSE send (contracts `PublicRun`: `Run` without `createdBy`). */
export interface PublicRun {
  runId: string;
  version: number;
  status: RunStatus;
  request: RunRequest;
  createdAt: string;
  phases: Partial<Record<Phase, PhaseSpan>>;
  envs: Partial<Record<Environment, EnvProgress>>;
  executionArn?: string;
  error?: { code: string; message: string };
  /** S3 keys; files are fetched by name with `GET /runs/{id}/files/{name}`. */
  outputs?: { manifest: string; files: Partial<Record<Environment, string>> };
}

/** One row of `GET /api/v1/runs` (W-10). */
export interface RunListEntry {
  runId: string;
  createdAt: string;
  status: RunStatus;
  environments: Environment[];
  instanceCount: number;
  algorithms: string[];
  phasesSeconds: Partial<Record<Phase, number>>;
  /** Absent on runs from before uploads: a simulation (ADR 0022). */
  source?: 'simulation' | 'upload';
  /** Uploads only: the name of the uploaded file. */
  fileName?: string;
}

export interface RunList {
  items: RunListEntry[];
  nextCursor: string | null;
}

/** `POST /api/v1/runs` → 202. */
export interface CreateRunResponse {
  runId: string;
  status: RunStatus;
}

/** RFC 9457 body of every error response. */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string | null;
  instance?: string;
  correlationId?: string;
  errors?: { path: string; message: string }[];
}

export const PROBLEM_TYPES = {
  invalidRequest: 'urn:knapsack:problem:invalid-request',
  queueFull: 'urn:knapsack:problem:queue-full',
  runsDisabled: 'urn:knapsack:problem:runs-disabled',
  notCancellable: 'urn:knapsack:problem:not-cancellable',
  /** The user already has a simulation queued or running (one at a time). */
  runInProgress: 'urn:knapsack:problem:run-in-progress',
} as const;

/** `GET /api/v1/runs/active`: the caller's queued or running simulation, or null. */
export interface ActiveRunResponse {
  runId: string | null;
}

/** SSE events of `GET /api/v1/runs/{id}/events`: `run` = full PublicRun on each version change, `end` on a terminal status. */
export const SSE_EVENTS = { run: 'run', end: 'end' } as const;

/** Result file names relative to `runs/<runId>/` (contracts `runFileName`, `INSTANCES_FILE_NAME`). */
export const runFileName = (env: Environment) => `${env}.json.gz`;
export const INSTANCES_FILE_NAME = 'instances.json.gz';

/** `algorithms[]` entry of a run file and of the catalog. */
export interface AlgorithmEntry {
  id: string;
  label: string;
  description: string;
  short_label: string;
  exact: boolean;
  reference: boolean;
  config: Record<string, unknown>;
}

/** A JSON Schema fragment as far as the form reads it (`kp_algo_<id>_output.schema.json` → `config`). */
export interface JsonSchema {
  type?: string | string[];
  properties?: Record<string, JsonSchema>;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  exclusiveMaximum?: number;
  enum?: unknown[];
}

/** Content of `kp_algo_<id>_output.schema.json`; the full settings schema is its top-level `config`. */
export interface AlgorithmSchemas {
  $schema?: string;
  entry: JsonSchema;
  config: JsonSchema;
  details: JsonSchema;
}

/** `--describe` output of one benchmark CLI (contracts `DescribeOutput`, decisions D9). */
export interface DescribeOutput {
  project: string;
  environment: Record<string, unknown>;
  algorithms: AlgorithmEntry[];
  algorithm_schemas: Record<string, AlgorithmSchemas>;
}

/** `GET /api/v1/algorithms` (contracts `algorithmCatalogSchema`, plan P6): one describe output per environment. */
export type AlgorithmCatalog = Partial<Record<Environment, DescribeOutput>>;
