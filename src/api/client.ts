import { readSse, type SseEvent } from './sse';
import {
  API_PREFIX,
  SSE_EVENTS,
  type AlgorithmCatalog,
  type CreateRunResponse,
  type ProblemDetails,
  type PublicRun,
  type RunList,
  type RunRequestInput,
} from './types';

/**
 * Base URL of the knapsack-server API, e.g. `http://localhost:8095/api/v1`. Unset in the deploy build (plan P9):
 * then everything server-related renders nothing. Read on each call so tests can stub it.
 */
export const apiBase = (): string => process.env.NEXT_PUBLIC_API_BASE ?? '';
export const serverEnabled = (): boolean => apiBase() !== '';

/** A non-2xx answer; `problem` is the RFC 9457 body when the server sent one. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: ProblemDetails | null,
  ) {
    super(problem?.detail ?? problem?.title ?? `HTTP ${status}`);
  }
}

export interface Api {
  algorithms: () => Promise<AlgorithmCatalog>;
  createRun: (request: RunRequestInput) => Promise<CreateRunResponse>;
  listRuns: (limit?: number, cursor?: string) => Promise<RunList>;
  getRun: (runId: string) => Promise<PublicRun>;
  cancelRun: (runId: string) => Promise<void>;
  /** A result file (`<env>.json.gz`, `instances.json.gz`): the browser undoes the gzip Content-Encoding. */
  file: (runId: string, name: string) => Promise<unknown>;
  /** Live run updates until a terminal status (SSE `run` events). */
  watch: (runId: string, onRun: (run: PublicRun) => void, signal?: AbortSignal) => Promise<void>;
}

export function makeApi(token: () => string | null, base = apiBase(), fetchImpl: typeof fetch = fetch): Api {
  const root = base.replace(/\/+$/, '');
  if (!root.endsWith(API_PREFIX)) console.warn(`NEXT_PUBLIC_API_BASE should end with ${API_PREFIX}`);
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
  return {
    algorithms: () => request('/algorithms'),
    createRun: (body) => request('/runs', { method: 'POST', body: JSON.stringify(body) }),
    listRuns: (limit = 100, cursor) =>
      request(`/runs?limit=${limit}${cursor ? `&cursor=${id(cursor)}` : ''}`),
    getRun: (runId) => request(`/runs/${id(runId)}`),
    cancelRun: (runId) => request(`/runs/${id(runId)}/cancel`, { method: 'POST' }),
    file: (runId, name) => request(`/runs/${id(runId)}/files/${id(name)}`),
    watch: (runId, onRun, signal) =>
      readSse(`${root}/runs/${id(runId)}/events`, {
        headers,
        signal,
        endEvent: SSE_EVENTS.end,
        fetchImpl,
        onEvent: (e: SseEvent) => {
          if (e.event === SSE_EVENTS.run) onRun(JSON.parse(e.data) as PublicRun);
        },
      }),
  };
}
