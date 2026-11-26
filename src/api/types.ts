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

/** Run use cases (ADR 0026), copied from contracts `use-cases.ts`; labels and descriptions are i18n `uc.<id>.*`. */
export const USE_CASE_IDS = [
  'cargo_loading',
  'capital_budgeting',
  'cloud_packing',
  'portfolio',
  'ad_slots',
] as const;
export type UseCaseId = (typeof USE_CASE_IDS)[number];
/** A setting a use case bounds (`min` to `max`, both included) or fixes (`value`). */
export type UseCaseRule = { min: number; max: number } | { value: number };
/** `items` bounds both `min_items` and `max_items`; the ratios are the `correlation` ones. */
export type UseCaseRuleKey =
  'count' | 'items' | 'max_coefficient' | 'capacity_ratio' | 'weak_noise_ratio' | 'strong_offset_ratio';
export interface UseCase {
  rules: Partial<Record<UseCaseRuleKey, UseCaseRule>>;
  /** Fixed families, in this rotation order; absent = free. */
  families?: Family[];
  /** Filled in when the use case is picked; passes `rules`. */
  preset: RequestInstances & { correlation: Correlation };
}
// shortcut: the design placeholders of 2026-11-26 (open question 15); change them in the contracts first.
export const USE_CASES: Record<UseCaseId, UseCase> = {
  cargo_loading: {
    rules: {
      count: { min: 20, max: 50 },
      items: { min: 50, max: 120 },
      max_coefficient: { value: 1000 },
      capacity_ratio: { value: 0.5 },
      strong_offset_ratio: { min: 0.05, max: 0.2 },
    },
    families: ['strongly_correlated'],
    preset: {
      count: 30,
      min_items: 60,
      max_items: 100,
      max_coefficient: 1000,
      capacity_ratio: 0.5,
      correlation: { families: ['strongly_correlated'], weak_noise_ratio: 0.1, strong_offset_ratio: 0.1 },
    },
  },
  capital_budgeting: {
    rules: {
      count: { min: 10, max: 30 },
      items: { min: 10, max: 30 },
      max_coefficient: { min: 100, max: 500 },
      capacity_ratio: { min: 0.2, max: 0.4 },
      weak_noise_ratio: { min: 0.1, max: 0.3 },
    },
    families: ['weakly_correlated'],
    preset: {
      count: 20,
      min_items: 10,
      max_items: 30,
      max_coefficient: 300,
      capacity_ratio: 0.3,
      correlation: { families: ['weakly_correlated'], weak_noise_ratio: 0.2, strong_offset_ratio: 0.1 },
    },
  },
  cloud_packing: {
    rules: {
      count: { min: 50, max: 100 },
      items: { min: 100, max: 200 },
      max_coefficient: { value: 100 },
      capacity_ratio: { min: 0.6, max: 0.8 },
    },
    families: ['uncorrelated'],
    preset: {
      count: 80,
      min_items: 100,
      max_items: 200,
      max_coefficient: 100,
      capacity_ratio: 0.7,
      correlation: { families: ['uncorrelated'], weak_noise_ratio: 0.1, strong_offset_ratio: 0.1 },
    },
  },
  portfolio: {
    rules: {
      count: { min: 30, max: 60 },
      items: { min: 20, max: 60 },
      max_coefficient: { value: 1000 },
      capacity_ratio: { value: 0.25 },
    },
    families: ['weakly_correlated', 'strongly_correlated'],
    preset: {
      count: 40,
      min_items: 20,
      max_items: 60,
      max_coefficient: 1000,
      capacity_ratio: 0.25,
      correlation: {
        families: ['weakly_correlated', 'strongly_correlated'],
        weak_noise_ratio: 0.1,
        strong_offset_ratio: 0.1,
      },
    },
  },
  ad_slots: {
    rules: {
      count: { min: 20, max: 80 },
      items: { min: 80, max: 200 },
      max_coefficient: { min: 50, max: 200 },
      capacity_ratio: { min: 0.1, max: 0.3 },
    },
    families: ['uncorrelated', 'weakly_correlated'],
    preset: {
      count: 50,
      min_items: 80,
      max_items: 160,
      max_coefficient: 120,
      capacity_ratio: 0.2,
      correlation: {
        families: ['uncorrelated', 'weakly_correlated'],
        weak_noise_ratio: 0.1,
        strong_offset_ratio: 0.1,
      },
    },
  },
};

const isUseCaseId = (v: unknown): v is UseCaseId => USE_CASE_IDS.includes(v as UseCaseId);
/** The use case a run was requested with (`server.request.use_case`); none for uploads, CLI files and old runs. */
export const runUseCase = (run: { server?: { request?: Record<string, unknown> } }): UseCaseId | null => {
  const id = run.server?.request?.use_case;
  return isUseCaseId(id) ? id : null;
};

/** Body of `POST /api/v1/runs` (contracts `RunRequestInput`): every field optional. */
export interface RunRequestInput {
  /** ADR 0026: the instance settings must follow its rules (the server rejects, never clamps). */
  use_case?: UseCaseId;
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
  use_case?: UseCaseId;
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
