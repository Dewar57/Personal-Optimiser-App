/**
 * M3s spike (plan `docs/plans/2026-12-19-m3s-sync.md` §1 Q1, commit 1): can
 * this page reach the sync server? Two requests to PocketBase's health
 * endpoint:
 *
 * 1. a simple GET, which browsers send without a CORS preflight;
 * 2. a GET with a custom header, which makes the browser send a preflight
 *    first, as the real sync requests (JSON body, auth header) will.
 *
 * Plain `fetch`, no SDK (plan §4). Nothing but the health check is sent.
 */

/** Outcome of one request. `ms` is the time until it settled. */
export type ProbeStep =
  | { kind: 'ok'; ms: number }
  /** Something answered, but not PocketBase's health check. */
  | { kind: 'http'; status: number; ms: number }
  | { kind: 'timeout'; ms: number }
  /**
   * `fetch` rejected. Browsers give no reason on purpose: CORS, no route
   * (Tailscale off), DNS, TLS or a local-network rule all look the same.
   */
  | { kind: 'blocked'; ms: number; message: string };

export interface ProbeResult {
  url: string;
  simple: ProbeStep;
  /** Only tried when the simple request succeeded. */
  preflight: ProbeStep | null;
}

export interface ProbeOptions {
  timeoutMs?: number;
  /** Monotonic clock in ms; injected in tests. */
  nowMs?: () => number;
}

export const PROBE_HEADER = 'X-Poe-Probe';
const DEFAULT_TIMEOUT_MS = 8000;

/**
 * Server URL as typed → base URL without a trailing slash, or null.
 * HTTPS only, except plain HTTP to this machine for development.
 */
export function normalizeServerUrl(input: string): string | null {
  const trimmed = input.trim();
  if (trimmed === '') return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return null;
  if (url.username !== '' || url.password !== '') return null;
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}

async function step(
  fetchFn: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
  nowMs: () => number,
): Promise<ProbeStep> {
  const controller = new AbortController();
  const started = nowMs();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    const res = await fetchFn(url, { ...init, signal: controller.signal });
    let healthy = false;
    if (res.status === 200) {
      try {
        const body = (await res.json()) as { code?: unknown } | null;
        healthy = body?.code === 200;
      } catch {
        healthy = false;
      }
    }
    const ms = Math.round(nowMs() - started);
    return healthy ? { kind: 'ok', ms } : { kind: 'http', status: res.status, ms };
  } catch (error) {
    const ms = Math.round(nowMs() - started);
    if (controller.signal.aborted) return { kind: 'timeout', ms };
    return { kind: 'blocked', ms, message: error instanceof Error ? error.message : String(error) };
  } finally {
    clearTimeout(timer);
  }
}

export async function probeServer(
  fetchFn: typeof fetch,
  baseUrl: string,
  { timeoutMs = DEFAULT_TIMEOUT_MS, nowMs = () => performance.now() }: ProbeOptions = {},
): Promise<ProbeResult> {
  const url = `${baseUrl}/api/health`;
  const common: RequestInit = { method: 'GET', mode: 'cors', credentials: 'omit', cache: 'no-store' };
  const simple = await step(fetchFn, url, common, timeoutMs, nowMs);
  const preflight =
    simple.kind === 'ok'
      ? await step(fetchFn, url, { ...common, headers: { [PROBE_HEADER]: '1' } }, timeoutMs, nowMs)
      : null;
  return { url, simple, preflight };
}

/** One line in plain words for the result (UI copy). */
export function describeProbe(result: ProbeResult): { ok: boolean; summary: string; hint: string | null } {
  const { simple, preflight } = result;
  if (simple.kind === 'ok' && preflight?.kind === 'ok') {
    return {
      ok: true,
      summary: `Reached the server (${String(simple.ms)} ms; with a preflight, ${String(preflight.ms)} ms). Sync can work from this browser.`,
      hint: null,
    };
  }
  if (simple.kind === 'ok') {
    return {
      ok: false,
      summary: 'Simple requests reach the server, but requests that need a preflight do not. Sync would not work yet.',
      hint: 'Check the server\'s allowed origins (PocketBase --origins); see server/README.md, "Troubleshooting".',
    };
  }
  switch (simple.kind) {
    case 'timeout':
      return {
        ok: false,
        summary: `No answer within ${String(Math.round(simple.ms / 1000))} s.`,
        hint: 'Is Tailscale connected on this device, the Pi on, and the address right?',
      };
    case 'http':
      return {
        ok: false,
        summary: `Something answered (HTTP ${String(simple.status)}), but not PocketBase's health check.`,
        hint: 'Check the address: it should be the server URL without /api or /_/.',
      };
    case 'blocked':
      return {
        ok: false,
        summary: 'Blocked or unreachable. The browser does not say which.',
        hint: 'Check in this order: Tailscale connected; the address opens in a browser tab and shows "API is healthy"; the server allows this page\'s origin; in Chrome, allow access to the local network if asked.',
      };
  }
}
