import { describe, expect, it } from 'vitest';
import { ApiError, makeApi } from '@/api/client';
import { createSseParser, readSse, SseHttpError, type SseEvent } from '@/api/sse';

const collect = (chunks: string[]): SseEvent[] => {
  const events: SseEvent[] = [];
  const parse = createSseParser((e) => events.push(e));
  chunks.forEach(parse);
  return events;
};

describe('SSE parser', () => {
  it('reads event, id and data, ignores heartbeat comments', () => {
    expect(collect([': heartbeat\n\nid: 3\nevent: run\ndata: {"a":1}\n\n'])).toEqual([
      { event: 'run', id: '3', data: '{"a":1}' },
    ]);
  });

  it('joins data lines and keeps the last id for later events', () => {
    expect(collect(['id: 7\ndata: a\ndata: b\n\ndata: c\n\n'])).toEqual([
      { event: 'message', id: '7', data: 'a\nb' },
      { event: 'message', id: '7', data: 'c' },
    ]);
  });

  it('handles events split across chunks and CRLF split between chunks', () => {
    expect(collect(['event: en', 'd\r', '\ndata: {}\r\n', '\r\n'])).toEqual([{ event: 'end', data: '{}' }]);
  });

  it('drops an event without data', () => {
    expect(collect(['event: run\n\n'])).toEqual([]);
  });
});

/** A fetch whose successive calls answer with the given SSE bodies (or HTTP statuses). */
function fakeFetch(answers: (string | number)[]) {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  const impl = (async (url: string, init?: RequestInit) => {
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const answer = answers.shift() ?? 500;
    if (typeof answer === 'number')
      return new Response('{"title":"x","status":' + answer + ',"type":"about:blank"}', { status: answer });
    return new Response(answer, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe('readSse', () => {
  it('reconnects with Last-Event-ID after the stream drops, stops at the end event', async () => {
    const { impl, calls } = fakeFetch([
      'id: 1\nevent: run\ndata: 1\n\n',
      503,
      'id: 2\nevent: run\ndata: 2\n\nevent: end\ndata: {}\n\n',
    ]);
    const seen: string[] = [];
    await readSse('http://x/events', {
      headers: () => ({ Authorization: 'Bearer t' }),
      onEvent: (e) => seen.push(e.event),
      endEvent: 'end',
      retryMs: 0,
      fetchImpl: impl,
    });
    expect(seen).toEqual(['run', 'run', 'end']);
    expect(calls).toHaveLength(3);
    expect(calls[0].headers['Last-Event-ID']).toBeUndefined();
    expect(calls[2].headers['Last-Event-ID']).toBe('1');
    expect(calls[2].headers.Authorization).toBe('Bearer t');
  });

  it('reconnects when no byte arrives within the heartbeat timeout', async () => {
    let n = 0;
    const impl = (async (_url: string, init?: RequestInit) => {
      n += 1;
      if (n === 1) {
        // a stream that never sends anything until aborted
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            init?.signal?.addEventListener('abort', () => controller.error(new Error('aborted')));
          },
        });
        return new Response(body, { status: 200 });
      }
      return new Response('event: end\ndata: {}\n\n', { status: 200 });
    }) as unknown as typeof fetch;
    await readSse('http://x/events', {
      headers: () => ({}),
      onEvent: () => undefined,
      endEvent: 'end',
      retryMs: 0,
      heartbeatTimeoutMs: 20,
      fetchImpl: impl,
    });
    expect(n).toBe(2);
  });

  it('gives up on a 4xx', async () => {
    const { impl } = fakeFetch([401]);
    await expect(
      readSse('http://x/events', {
        headers: () => ({}),
        onEvent: () => undefined,
        retryMs: 0,
        fetchImpl: impl,
      }),
    ).rejects.toBeInstanceOf(SseHttpError);
  });
});

describe('API client', () => {
  it('sends the bearer token and turns problem+json into ApiError', async () => {
    const calls: [string, RequestInit | undefined][] = [];
    const impl = (async (url: string, init?: RequestInit) => {
      calls.push([url, init]);
      return new Response(
        JSON.stringify({
          type: 'urn:knapsack:problem:queue-full',
          title: 'Queue full',
          status: 409,
          detail: '5 runs are queued',
        }),
        { status: 409 },
      );
    }) as unknown as typeof fetch;
    const api = makeApi(() => 'tok', 'http://localhost:8095/api/v1/', impl);
    const error = await api.createRun({ seed: 1 }).catch((e: unknown) => e);
    expect(calls[0][0]).toBe('http://localhost:8095/api/v1/runs');
    expect((calls[0][1]?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).problem?.type).toBe('urn:knapsack:problem:queue-full');
    expect((error as ApiError).message).toBe('5 runs are queued');
  });

  it('accepts an empty 202 (cancel)', async () => {
    const impl = (async () => new Response(null, { status: 202 })) as unknown as typeof fetch;
    await expect(makeApi(() => null, 'http://h/api/v1', impl).cancelRun('R')).resolves.toBeUndefined();
  });

  it('deletes a run with DELETE /runs/{id} and an empty 204 (ADR 0027)', async () => {
    const calls: [string, RequestInit | undefined][] = [];
    const impl = (async (url: string, init?: RequestInit) => {
      calls.push([url, init]);
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;
    await expect(makeApi(() => 't', 'http://h/api/v1', impl).deleteRun('01KB9M4T')).resolves.toBeUndefined();
    expect(calls).toEqual([['http://h/api/v1/runs/01KB9M4T', expect.objectContaining({ method: 'DELETE' })]]);
  });
});

describe('ApiError', () => {
  it('names the field errors of a 400', () => {
    const e = new ApiError(400, {
      type: 'urn:knapsack:problem:invalid-request',
      title: 'Bad Request',
      status: 400,
      detail: 'The run request is not valid.',
      errors: [{ path: 'instances.count', message: 'Too big' }],
    });
    expect(e.message).toBe('The run request is not valid. (instances.count: Too big)');
  });
});

describe('watch: polling fallback (plan §8)', () => {
  it('polls GET /runs/{id} with If-None-Match after 3 failed SSE connections, until a terminal status', async () => {
    const seen: { url: string; inm?: string }[] = [];
    const answers = [
      () =>
        new Response(JSON.stringify({ runId: 'R', version: 1, status: 'running' }), {
          status: 200,
          headers: { ETag: '"1"' },
        }),
      () => new Response(null, { status: 304 }),
      () =>
        new Response(JSON.stringify({ runId: 'R', version: 2, status: 'succeeded' }), {
          status: 200,
          headers: { ETag: '"2"' },
        }),
    ];
    const impl = (async (url: string, init?: RequestInit) => {
      const h = (init?.headers ?? {}) as Record<string, string>;
      seen.push({ url, inm: h['If-None-Match'] });
      if (url.endsWith('/events')) return new Response('', { status: 503 });
      return answers.shift()!();
    }) as unknown as typeof fetch;
    const runs: string[] = [];
    await makeApi(() => 't', 'http://h/api/v1', impl, { pollMs: 0, retryMs: 0 }).watch('R', (r) =>
      runs.push(r.status),
    );
    expect(seen.filter((s) => s.url.endsWith('/events'))).toHaveLength(3);
    expect(seen.filter((s) => s.url.endsWith('/runs/R')).map((s) => s.inm)).toEqual([
      undefined,
      '"1"',
      '"1"',
    ]);
    expect(runs).toEqual(['running', 'succeeded']);
  });

  it('keeps polling through a network error', async () => {
    let calls = 0;
    const impl = (async (url: string) => {
      if (url.endsWith('/events')) return new Response('', { status: 503 });
      if (++calls === 1) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify({ runId: 'R', version: 2, status: 'succeeded' }), { status: 200 });
    }) as unknown as typeof fetch;
    const runs: string[] = [];
    await makeApi(() => 't', 'http://h/api/v1', impl, { pollMs: 0, retryMs: 0 }).watch('R', (r) =>
      runs.push(r.status),
    );
    expect(runs).toEqual(['succeeded']);
  });

  it('does not poll after a 401 on the stream', async () => {
    const impl = (async () => new Response('', { status: 401 })) as unknown as typeof fetch;
    await expect(
      makeApi(() => null, 'http://h/api/v1', impl, { retryMs: 0 }).watch('R', () => undefined),
    ).rejects.toBeInstanceOf(SseHttpError);
  });
});

describe('API client for a guest (ADR 0028)', () => {
  it('reads runs, run metadata and files through the public routes without a token; signed in, the own routes', async () => {
    const calls: { url: string; auth?: string }[] = [];
    const impl = (async (url: string, init?: RequestInit) => {
      calls.push({ url, auth: (init?.headers as Record<string, string>)?.Authorization });
      return new Response('{"items":[],"nextCursor":null}', { status: 200 });
    }) as typeof fetch;
    let token: string | null = null;
    const api = makeApi(() => token, 'http://localhost:8095/api/v1', impl);
    await api.listRuns(5);
    await api.getRun('R1');
    await api.file('R1', 'python.json.gz');
    token = 'tok';
    await api.listRuns(5);
    await api.me();
    expect(calls).toEqual([
      { url: 'http://localhost:8095/api/v1/public/runs?limit=5', auth: undefined },
      { url: 'http://localhost:8095/api/v1/public/runs/R1', auth: undefined },
      { url: 'http://localhost:8095/api/v1/public/runs/R1/files/python.json.gz', auth: undefined },
      { url: 'http://localhost:8095/api/v1/runs?limit=5', auth: 'Bearer tok' },
      { url: 'http://localhost:8095/api/v1/me', auth: 'Bearer tok' },
    ]);
  });
});
