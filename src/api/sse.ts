/** Server-sent events over `fetch` (plan P5): EventSource cannot send the Authorization header. */

export interface SseEvent {
  event: string;
  data: string;
  id?: string;
}

/** Incremental parser of an SSE stream (WHATWG rules: `event`, `data`, `id`, comments, CRLF / LF / CR line ends). */
export function createSseParser(onEvent: (e: SseEvent) => void): (chunk: string) => void {
  let buffer = '';
  let event = '';
  let data: string[] = [];
  let id: string | undefined;
  const line = (text: string) => {
    if (text === '') {
      if (data.length > 0)
        onEvent({ event: event || 'message', data: data.join('\n'), ...(id !== undefined ? { id } : {}) });
      event = '';
      data = [];
      return;
    }
    if (text.startsWith(':')) return; // comment (heartbeat)
    const colon = text.indexOf(':');
    const field = colon < 0 ? text : text.slice(0, colon);
    let value = colon < 0 ? '' : text.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') event = value;
    else if (field === 'data') data.push(value);
    else if (field === 'id' && !value.includes('\0')) id = value;
  };
  return (chunk) => {
    buffer += chunk;
    // A trailing CR may be the first half of a CRLF: keep it until the next chunk.
    const parts = buffer.split(/\r\n|\n|\r(?!$)/);
    buffer = parts.pop() ?? '';
    parts.forEach(line);
  };
}

export class SseHttpError extends Error {
  constructor(readonly status: number) {
    super(`SSE request failed with HTTP ${status}`);
  }
}

export interface ReadSseOptions {
  /** Called before every (re)connection: the token may have been renewed. */
  headers: () => Record<string, string>;
  onEvent: (e: SseEvent) => void;
  /** Stop reading after this event name (the stream's last event). */
  endEvent?: string;
  signal?: AbortSignal;
  /** No byte for this long (the server sends a comment every 15 s) = dead connection: reconnect. */
  heartbeatTimeoutMs?: number;
  retryMs?: number;
  /** Give up (reject with SseUnavailableError) after this many connections in a row that brought no byte. */
  maxFailures?: number;
  fetchImpl?: typeof fetch;
}

export class SseUnavailableError extends Error {
  constructor() {
    super('SSE stream unavailable');
  }
}

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });

/**
 * Read an SSE stream until `endEvent` or `signal` aborts. Reconnects with `Last-Event-ID` after a network error,
 * a 5xx or a heartbeat timeout; a 4xx (401, 404) is final and rejects with SseHttpError, `maxFailures` empty
 * connections in a row reject with SseUnavailableError.
 */
export async function readSse(url: string, opts: ReadSseOptions): Promise<void> {
  const { heartbeatTimeoutMs = 45_000, retryMs = 1_000, fetchImpl = fetch, maxFailures = Infinity } = opts;
  let lastId: string | undefined;
  let failures = 0;
  let ended = false;
  while (!ended && !opts.signal?.aborted) {
    const attempt = new AbortController();
    const abort = () => attempt.abort();
    opts.signal?.addEventListener('abort', abort);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(abort, heartbeatTimeoutMs);
    };
    try {
      arm();
      const res = await fetchImpl(url, {
        headers: {
          Accept: 'text/event-stream',
          ...opts.headers(),
          ...(lastId !== undefined ? { 'Last-Event-ID': lastId } : {}),
        },
        signal: attempt.signal,
        cache: 'no-store',
      });
      if (!res.ok || !res.body) {
        if (res.status >= 400 && res.status < 500) throw new SseHttpError(res.status);
        throw new Error(`HTTP ${res.status}`);
      }
      const parse = createSseParser((e) => {
        if (e.id !== undefined) lastId = e.id;
        opts.onEvent(e);
        if (e.event === opts.endEvent) ended = true;
      });
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      while (!ended) {
        const { done, value } = await reader.read();
        if (done) break;
        failures = 0;
        arm();
        parse(value);
      }
      if (ended) await reader.cancel().catch(() => undefined);
    } catch (e) {
      if (e instanceof SseHttpError) throw e;
      // network error, 5xx or heartbeat timeout: retry below
    } finally {
      clearTimeout(timer);
      opts.signal?.removeEventListener('abort', abort);
    }
    if (!ended && ++failures >= maxFailures) throw new SseUnavailableError();
    if (!ended) await sleep(retryMs, opts.signal);
  }
}
