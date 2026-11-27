import { readSse, sleep, SseHttpError, type SseEvent } from './sse';
import {
  API_PREFIX,
  SSE_EVENTS,
  isTerminalStatus,
  type ActiveRunResponse,
  type AlgorithmCatalog,
  type CreateRunResponse,
  type MeResponse,
  type ProblemDetails,
  type PublicRun,
  type RunList,
  type RunRequestInput,
} from './types';

/**
 * Base URL of the knapsack-server API, e.g. `http://localhost:8095/api/v1`. Unset in the deploy build (plan P9):
 * then everything server-related renders nothing. Read on each call so tests can stub it.
 */
export const apiBase = (): string => import.meta.env.VITE_API_BASE ?? '';
export const serverEnabled = (): boolean => apiBase() !== '';

/** A non-2xx answer; `problem` is the RFC 9457 body when the server sent one. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: ProblemDetails | null,
  ) {
    // Field errors (400) name the offending path, e.g. "algorithm_config.qubo.repeats: Too big".
    const fields = problem?.errors?.map((e) => `${e.path || '(body)'}: ${e.message}`).join('; ');
    super(`${problem?.detail ?? problem?.title ?? `HTTP ${status}`}${fields ? ` (${fields})` : ''}`);
  }
}

export interface Api {
  /** The caller's account type, rules and weekly credits (ADR 0028). */
  me: () => Promise<MeResponse>;
  algorithms: () => Promise<AlgorithmCatalog>;
  createRun: (request: RunRequestInput) => Promise<CreateRunResponse>;
  /** Signed out (a guest): the showcase runs, from the routes that need no token (ADR 0028); `getRun` and `file` too. */
  listRuns: (limit?: number, cursor?: string) => Promise<RunList>;
  /** Store a run file from this computer on the server as a new run of source `upload` (ADR 0022). */
  uploadRun: (fileName: string, run: unknown) => Promise<CreateRunResponse>;
  /** The user's simulation that is queued or running, if any (one at a time). */
  activeRun: () => Promise<ActiveRunResponse>;
  getRun: (runId: string) => Promise<PublicRun>;
  cancelRun: (runId: string) => Promise<void>;
  /** Delete a finished run and its files for good (ADR 0027): 204; 409 while it is not finished. */
  deleteRun: (runId: string) => Promise<void>;
  /** A result file (`<env>.json.gz`, `instances.json.gz`): the browser undoes the gzip Content-Encoding. */
  file: (runId: string, name: string) => Promise<unknown>;
  /** Live run updates until a terminal status (SSE `run` events). */
  watch: (runId: string, onRun: (run: PublicRun) => void, signal?: AbortSignal) => Promise<void>;
}

export function makeApi(
  token: () => string | null,
  base = apiBase(),
  fetchImpl: typeof fetch = fetch,
  { pollMs = 2_000, retryMs = 1_000 } = {},
): Api {
  const root = base.replace(/\/+$/, '');
  if (!root.endsWith(API_PREFIX)) console.warn(`VITE_API_BASE should end with ${API_PREFIX}`);
  const headers = (): Record<string, string> => {
    const t = token();
    return t ? { Authorization: `Bearer ${t}` } : {};
  };
  const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const res = await fetchImpl(`${root}${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...headers(),
      },
    });
    if (!res.ok) {
      let problem: ProblemDetails | null = null;
      try {
        problem = (await res.json()) as ProblemDetails;
      } catch {
        /* no body */
      }
      throw new ApiError(res.status, problem);
    }
    const text = await res.text(); // 202 of cancel may have no body
    return (text ? JSON.parse(text) : undefined) as T;
  };
  const id = encodeURIComponent;
  // A guest reads the showcase runs through the public routes (no token, cached by CloudFront).
  const runs = () => (token() ? '/runs' : '/public/runs');
  return {
    me: () => request('/me'),
    algorithms: () => request('/algorithms'),
    createRun: (body) => request('/runs', { method: 'POST', body: JSON.stringify(body) }),
    listRuns: (limit = 20, cursor) =>
      request(`${runs()}?limit=${limit}${cursor ? `&cursor=${id(cursor)}` : ''}`),
    uploadRun: (fileName, run) =>
      request('/runs/uploads', { method: 'POST', body: JSON.stringify({ fileName, run }) }),
    activeRun: () => request('/runs/active'),
    getRun: (runId) => request(`${runs()}/${id(runId)}`),
    cancelRun: (runId) => request(`/runs/${id(runId)}/cancel`, { method: 'POST' }),
    deleteRun: (runId) => request(`/runs/${id(runId)}`, { method: 'DELETE' }),
    file: (runId, name) => request(`${runs()}/${id(runId)}/files/${id(name)}`),
    watch: async (runId, onRun, signal) => {
      try {
        await readSse(`${root}/runs/${id(runId)}/events`, {
          headers,
          signal,
          endEvent: SSE_EVENTS.end,
          fetchImpl,
          maxFailures: SSE_MAX_FAILURES,
          retryMs,
          onEvent: (e: SseEvent) => {
            if (e.event === SSE_EVENTS.run) onRun(JSON.parse(e.data) as PublicRun);
          },
        });
      } catch (e) {
        if (signal?.aborted || (e instanceof SseHttpError && (e.status === 401 || e.status === 403))) throw e;
        await poll(`${root}/runs/${id(runId)}`, onRun, signal);
      }
    },
  };

  /** Plan §8 fallback when SSE does not get through: `GET /runs/{id}` with If-None-Match (304 = no change). */
  async function poll(url: string, onRun: (run: PublicRun) => void, signal?: AbortSignal): Promise<void> {
    let etag: string | null = null;
    while (!signal?.aborted) {
      let res: Response;
      try {
        res = await fetchImpl(url, {
          cache: 'no-store',
          signal,
          headers: { Accept: 'application/json', ...headers(), ...(etag ? { 'If-None-Match': etag } : {}) },
        });
      } catch (e) {
        if (signal?.aborted) throw e;
        await sleep(pollMs, signal); // network error: try again, as readSse does
        continue;
      }
      if (res.status !== 304) {
        if (!res.ok)
          throw new ApiError(res.status, (await res.json().catch(() => null)) as ProblemDetails | null);
        etag = res.headers.get('etag');
        const run = (await res.json()) as PublicRun;
        onRun(run);
        if (isTerminalStatus(run.status)) return;
      }
      await sleep(pollMs, signal);
    }
  }
}

/** Consecutive SSE connections that fail before any byte arrives, before falling back to polling. */
const SSE_MAX_FAILURES = 3;
