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
export const USE_CASE_IDS = ['cargo_loading', 'cutting_stock'] as const;
export type UseCaseId = (typeof USE_CASE_IDS)[number];
/** The use cases W-11 offers (user, 2026-11-27: cutting stock hidden for now). Hidden ones stay valid in requests and run files. */
export const VISIBLE_USE_CASE_IDS: readonly UseCaseId[] = ['cargo_loading'];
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
// Same values as the contracts (change them there first). Units are in the `uc.<id>.desc` texts: cargo 1 item = 125
// containers, 1 unit = 12.5 t; cutting 1 cm / 2 €; capacity = capacity_ratio × total weight.
export const CARGO_SHIPS = [
  { id: 'feeder', maxItems: 8, capacity_ratio: 0.7 },
  { id: 'panamax', maxItems: 40, capacity_ratio: 0.75 },
  { id: 'ulcv', maxItems: 194, capacity_ratio: 0.5 },
] as const;
/** The first ship that holds `maxItems`; above them all, the biggest. */
export const cargoShip = (maxItems: number) =>
  CARGO_SHIPS.find((s) => maxItems <= s.maxItems) ?? CARGO_SHIPS[2];
/** The rules of use case `id` for a run of up to `maxItems` items (cargo loading: the ship sets the capacity ratio). */
export const rulesFor = (id: UseCaseId, maxItems: number): UseCase['rules'] =>
  id === 'cargo_loading'
    ? { ...USE_CASES[id].rules, capacity_ratio: { value: cargoShip(maxItems).capacity_ratio } }
    : USE_CASES[id].rules;
export const USE_CASES: Record<UseCaseId, UseCase> = {
  cargo_loading: {
    rules: {
      count: { min: 10, max: 50 },
      items: { min: 2, max: 194 },
      max_coefficient: { value: 305 },
    },
    families: ['uncorrelated'],
    preset: {
      count: 20,
      min_items: 2,
      max_items: 40,
      max_coefficient: 305,
      capacity_ratio: 0.75,
      correlation: { families: ['uncorrelated'], weak_noise_ratio: 0.1, strong_offset_ratio: 0.1 },
    },
  },
  cutting_stock: {
    rules: {
      count: { min: 20, max: 100 },
      items: { min: 6, max: 30 },
      max_coefficient: { value: 200 },
      capacity_ratio: { value: 0.4 },
      strong_offset_ratio: { min: 0.05, max: 0.25 },
    },
    families: ['strongly_correlated'],
    preset: {
      count: 50,
      min_items: 6,
      max_items: 30,
      max_coefficient: 200,
      capacity_ratio: 0.4,
      correlation: { families: ['strongly_correlated'], weak_noise_ratio: 0.1, strong_offset_ratio: 0.1 },
    },
  },
};

const isUseCaseId = (v: unknown): v is UseCaseId => USE_CASE_IDS.includes(v as UseCaseId);
/** The use case a run was requested with (`server.request.use_case`); none for uploads, CLI files and old runs. */
export const runUseCase = (run: { server?: { request?: Record<string, unknown> } }): UseCaseId | null => {
  const id = run.server?.request?.use_case;
  return isUseCaseId(id) ? id : null;
};

/** Worker computers a run can ask for (ADR 0029). Same ids as the contracts `COMPUTERS` (change them there first). */
export const COMPUTERS = [
  { id: 'c7g.xlarge-spot', label: 'c7g.xlarge · spot · 4 vCPU' },
  { id: 'c7g.xlarge-on-demand', label: 'c7g.xlarge · on-demand · 4 vCPU' },
  { id: 'c7g.2xlarge-spot', label: 'c7g.2xlarge · spot · 8 vCPU' },
  { id: 'c7g.4xlarge-spot', label: 'c7g.4xlarge · spot · 16 vCPU' },
] as const;
export type ComputerId = (typeof COMPUTERS)[number]['id'];
/** What the server launches when a run names no computer. */
export const DEFAULT_COMPUTER: ComputerId = 'c7g.xlarge-spot';

/** Body of `POST /api/v1/runs` (contracts `RunRequestInput`): every field optional. */
export interface RunRequestInput {
  /** ADR 0026: the instance settings must follow its rules (the server rejects, never clamps). */
  use_case?: UseCaseId;
  environments?: Environment[];
  /** ADR 0029: absent (or absent for an environment) = `DEFAULT_COMPUTER`. */
  computers?: Partial<Record<Environment, ComputerId>>;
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
  computers?: Partial<Record<Environment, ComputerId>>;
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
  /** Absent on runs from before uploads: a simulation (ADR 0022); `showcase` = read-only run for everyone (ADR 0028). */
  source?: 'simulation' | 'upload' | 'showcase';
  /** Uploads only: the name of the uploaded file. */
  fileName?: string;
  /** `request.use_case` (ADR 0026); absent for uploads and runs without one. */
  useCase?: UseCaseId;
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
  /** ADR 0028: the account type cannot run or upload (signed in without a group). */
  accountNotAllowed: 'urn:knapsack:problem:account-not-allowed',
  /** ADR 0028: the request asks more than the account type allows. */
  configNotAllowed: 'urn:knapsack:problem:config-not-allowed',
  /** ADR 0028: the run costs more credits than are left this week. */
  creditsExhausted: 'urn:knapsack:problem:credits-exhausted',
} as const;

/**
 * Account types (ADR 0028, contracts `accounts.ts`): Cognito groups, plus `viewer` (signed in without a group, reads
 * only). A guest (signed out) has no account; Knapview calls it `guest`.
 */
export type AccountLevel = 'administrator' | 'premium' | 'pro' | 'viewer';
export interface AccountRules {
  /** Per week (Monday 00:00 UTC); null = unlimited. */
  weeklyCredits: number | null;
  maxInstances: number;
  maxItems: number;
  maxCoefficient: number;
  blockedAlgorithms: string[];
  environments: Environment[];
}
/** `GET /api/v1/me`. */
export interface MeResponse {
  type: AccountLevel;
  /** Null for a viewer. */
  rules: AccountRules | null;
  /** Null = unlimited (or a viewer). */
  credits: { weekly: number; used: number; remaining: number; resetsAt: string } | null;
}
/** Credits a run costs: 1 per instance per environment (contracts `runCost`). */
export const runCost = (count: number, environments: number): number => count * environments;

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
