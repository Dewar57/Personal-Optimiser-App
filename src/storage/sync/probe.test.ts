import { describe, expect, it } from 'vitest';
import { describeProbe, normalizeServerUrl, PROBE_HEADER, probeServer } from './probe.ts';

const healthy = () => new Response(JSON.stringify({ message: 'API is healthy.', code: 200, data: {} }), { status: 200 });

function recordingFetch(answers: ((init: RequestInit | undefined) => Promise<Response>)[]) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const fetchFn = ((input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, init });
    const answer = answers[calls.length - 1];
    if (!answer) throw new Error('unexpected call');
    return answer(init);
  }) as typeof fetch;
  return { fetchFn, calls };
}

/** A fetch that never answers until it is aborted, like an unreachable host. */
const hanging = (init: RequestInit | undefined) =>
  new Promise<Response>((_, reject) => {
    init?.signal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'));
    });
  });

describe('normalizeServerUrl', () => {
  it('adds https, drops trailing slashes and refuses anything but https (or http to localhost)', () => {
    expect(normalizeServerUrl(' pi.tail1.ts.net/ ')).toBe('https://pi.tail1.ts.net');
    expect(normalizeServerUrl('https://pi.tail1.ts.net//')).toBe('https://pi.tail1.ts.net');
    expect(normalizeServerUrl('https://pi.tail1.ts.net/pb/')).toBe('https://pi.tail1.ts.net/pb');
    expect(normalizeServerUrl('http://localhost:8090')).toBe('http://localhost:8090');
    expect(normalizeServerUrl('http://pi.tail1.ts.net')).toBeNull();
    expect(normalizeServerUrl('ftp://pi.tail1.ts.net')).toBeNull();
    expect(normalizeServerUrl('https://user:pw@pi.tail1.ts.net')).toBeNull();
    expect(normalizeServerUrl('   ')).toBeNull();
    expect(normalizeServerUrl('https://')).toBeNull();
  });
});

describe('probeServer', () => {
  it('sends a simple GET, then one with a custom header that needs a preflight', async () => {
    const { fetchFn, calls } = recordingFetch([() => Promise.resolve(healthy()), () => Promise.resolve(healthy())]);
    let t = 0;
    const result = await probeServer(fetchFn, 'https://pi.tail1.ts.net', { nowMs: () => (t += 40) });
    expect(result).toEqual({
      url: 'https://pi.tail1.ts.net/api/health',
      simple: { kind: 'ok', ms: 40 },
      preflight: { kind: 'ok', ms: 40 },
    });
    expect(calls.map((c) => c.url)).toEqual(['https://pi.tail1.ts.net/api/health', 'https://pi.tail1.ts.net/api/health']);
    expect(calls[0]?.init).toMatchObject({ method: 'GET', mode: 'cors', credentials: 'omit' });
    expect(calls[0]?.init?.headers).toBeUndefined();
    expect(calls[1]?.init?.headers).toEqual({ [PROBE_HEADER]: '1' });
    expect(describeProbe(result).ok).toBe(true);
  });

  it('reports a rejected fetch as blocked and skips the preflight request', async () => {
    const { fetchFn, calls } = recordingFetch([() => Promise.reject(new TypeError('Load failed'))]);
    const result = await probeServer(fetchFn, 'https://pi.tail1.ts.net');
    expect(result.simple).toMatchObject({ kind: 'blocked', message: 'Load failed' });
    expect(result.preflight).toBeNull();
    expect(calls).toHaveLength(1);
    expect(describeProbe(result).ok).toBe(false);
    expect(describeProbe(result).summary).toMatch(/^Blocked or unreachable/);
  });

  it('separates a failing preflight from a working simple request', async () => {
    const { fetchFn } = recordingFetch([() => Promise.resolve(healthy()), () => Promise.reject(new TypeError('Failed to fetch'))]);
    const result = await probeServer(fetchFn, 'https://pi.tail1.ts.net');
    expect(result.simple.kind).toBe('ok');
    expect(result.preflight?.kind).toBe('blocked');
    expect(describeProbe(result).summary).toMatch(/need a preflight do not/);
  });

  it('times out an unreachable host', async () => {
    const { fetchFn } = recordingFetch([hanging]);
    const result = await probeServer(fetchFn, 'https://pi.tail1.ts.net', { timeoutMs: 20 });
    expect(result.simple.kind).toBe('timeout');
    expect(result.preflight).toBeNull();
  });

  it('treats anything but the health JSON as another server', async () => {
    for (const res of [
      new Response('<html>hi</html>', { status: 200 }),
      new Response(JSON.stringify({ code: 404 }), { status: 404 }),
    ]) {
      const { fetchFn } = recordingFetch([() => Promise.resolve(res)]);
      const result = await probeServer(fetchFn, 'https://pi.tail1.ts.net');
      expect(result.simple).toMatchObject({ kind: 'http', status: res.status });
      expect(describeProbe(result).summary).toMatch(/not PocketBase's health check/);
    }
  });
});
