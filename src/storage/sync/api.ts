// The PocketBase calls the sync client makes (plan
// `docs/plans/2026-12-19-m3s-sync.md` §3, §4). Plain `fetch`, no SDK (rule
// 10). Only the `records` collection and the `users` auth endpoints are used.

export const RECORDS_PATH = '/api/collections/records/records';
const USERS_PATH = '/api/collections/users';

/** A row of the server's `records` collection (server/pb_migrations). */
export interface ServerRecord {
  id: string;
  owner: string;
  tbl: string;
  key: string;
  data: unknown;
  updatedAt: number;
  deviceId: string;
  deleted: boolean;
  /** The version this one was edited on; `baseDeviceId` '' when none (new record, first sync). */
  baseUpdatedAt: number;
  baseDeviceId: string;
  /** Server time of the last change, "YYYY-MM-DD HH:mm:ss.sssZ": the pull cursor. */
  updated: string;
}

/** What the app sends: everything but the server's own fields. */
export type RecordBody = Omit<ServerRecord, 'updated'>;

export interface Session {
  token: string;
  userId: string;
  email: string;
}

/** The server cannot be reached (Tailscale off, Pi down, no network, timeout). */
export class OfflineError extends Error {
  constructor(message = 'Server not reachable') {
    super(message);
    this.name = 'OfflineError';
  }
}

/** Sign-in failed or the token is no longer valid. */
export class AuthError extends Error {
  constructor(message = 'Sign in again') {
    super(message);
    this.name = 'AuthError';
  }
}

/** The server answered with an error the client does not handle itself. */
export class HttpError extends Error {
  readonly status: number;
  readonly body: unknown;
  constructor(status: number, body: unknown, what: string) {
    const message = typeof body === 'object' && body !== null && 'message' in body ? String(body.message) : '';
    super(`${what}: HTTP ${String(status)}${message ? ` (${message})` : ''}`);
    this.name = 'HttpError';
    this.status = status;
    this.body = body;
  }
}

export interface ApiOptions {
  fetchFn: typeof fetch;
  baseUrl: string;
  token?: string | null;
  /** Waits ms; injected in tests. */
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 20_000;
/** Waits after "too many requests": 1, 2, 4, 8, 16, 30 s, then give up. */
const RATE_LIMIT_WAITS_MS = [1_000, 2_000, 4_000, 8_000, 16_000, 30_000];

export const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

interface Answer {
  status: number;
  body: unknown;
}

/**
 * One request; JSON in and out. Retries on HTTP 429 with backoff, never
 * shown to the user as an error (plan §4: all devices share one rate-limit
 * bucket on the server). Throws OfflineError when nothing answers.
 */
async function call(opts: ApiOptions, method: string, path: string, body?: unknown): Promise<Answer> {
  const { fetchFn, baseUrl, token, sleep = defaultSleep, timeoutMs = DEFAULT_TIMEOUT_MS } = opts;
  for (let attempt = 0; ; attempt += 1) {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = token;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
    let res: Response;
    try {
      res = await fetchFn(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? null : JSON.stringify(body),
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        signal: controller.signal,
      });
    } catch {
      throw new OfflineError(controller.signal.aborted ? 'Server did not answer in time' : 'Server not reachable');
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 429) {
      const wait = RATE_LIMIT_WAITS_MS[attempt];
      if (wait === undefined) throw new HttpError(429, { message: 'too many requests; try again later' }, `${method} ${path}`);
      await sleep(wait);
      continue;
    }
    let parsed: unknown;
    try {
      parsed = await res.json();
    } catch {
      parsed = null;
    }
    return { status: res.status, body: parsed };
  }
}

function sessionFrom(answer: Answer): Session {
  const body = answer.body as { token?: unknown; record?: { id?: unknown; email?: unknown } } | null;
  const token = body?.token;
  const id = body?.record?.id;
  const email = body?.record?.email;
  if (typeof token !== 'string' || typeof id !== 'string') throw new HttpError(answer.status, answer.body, 'Sign-in answer');
  return { token, userId: id, email: typeof email === 'string' ? email : '' };
}

/** Email and password → session. The password goes to the server only. */
export async function authWithPassword(opts: ApiOptions, email: string, password: string): Promise<Session> {
  const answer = await call({ ...opts, token: null }, 'POST', `${USERS_PATH}/auth-with-password`, { identity: email, password });
  if (answer.status === 400 || answer.status === 401 || answer.status === 403) throw new AuthError('Wrong email or password');
  if (answer.status !== 200) throw new HttpError(answer.status, answer.body, 'Sign in');
  return sessionFrom(answer);
}

/** A fresh token for the current one (every sync; plan Q5). */
export async function authRefresh(opts: ApiOptions): Promise<Session> {
  const answer = await call(opts, 'POST', `${USERS_PATH}/auth-refresh`);
  if (answer.status === 401 || answer.status === 403 || answer.status === 404) throw new AuthError();
  if (answer.status !== 200) throw new HttpError(answer.status, answer.body, 'Token refresh');
  return sessionFrom(answer);
}

/** Where a pull page starts. */
export type PullFrom = { kind: 'all' } | { kind: 'since'; updated: string } | { kind: 'after'; updated: string; id: string };

/** PocketBase filter for a pull page; values are server timestamps and ids, never user text. */
export function pullFilter(from: PullFrom): string | null {
  switch (from.kind) {
    case 'all':
      return null;
    case 'since':
      return `updated >= "${from.updated}"`;
    case 'after':
      return `(updated > "${from.updated}" || (updated = "${from.updated}" && id > "${from.id}"))`;
  }
}

/** A page of the account's records, oldest change first. */
export async function listRecords(opts: ApiOptions, from: PullFrom, perPage: number): Promise<ServerRecord[]> {
  const params = new URLSearchParams({ sort: 'updated,id', perPage: String(perPage), skipTotal: '1' });
  const filter = pullFilter(from);
  if (filter !== null) params.set('filter', filter);
  const answer = await call(opts, 'GET', `${RECORDS_PATH}?${params.toString()}`);
  if (answer.status === 401 || answer.status === 403) throw new AuthError();
  if (answer.status !== 200) throw new HttpError(answer.status, answer.body, 'Pull');
  const items = (answer.body as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) throw new HttpError(answer.status, answer.body, 'Pull');
  return items as ServerRecord[];
}

/** One record by id, or null if the account has none with that id. */
export async function viewRecord(opts: ApiOptions, id: string): Promise<ServerRecord | null> {
  const answer = await call(opts, 'GET', `${RECORDS_PATH}/${id}`);
  if (answer.status === 404) return null;
  if (answer.status === 401 || answer.status === 403) throw new AuthError();
  if (answer.status !== 200) throw new HttpError(answer.status, answer.body, 'Read record');
  return answer.body as ServerRecord;
}

/** Result of pushing one record. */
export type PushResult =
  | { kind: 'accepted' }
  /** The server keeps a version at least as new (last-write-wins). */
  | { kind: 'stale'; server: ServerRecord }
  /** The server refused the record itself (e.g. too large). */
  | { kind: 'refused'; message: string };

const refusal = (answer: Answer): string => {
  const body = answer.body as { message?: unknown; data?: unknown } | null;
  return `HTTP ${String(answer.status)}${typeof body?.message === 'string' ? `: ${body.message}` : ''}`;
};

/**
 * Pushes one record: update, else create. PocketBase answers 404 both for a
 * missing record and for an update its rule refused, so a failed create
 * tells the two apart by reading the record.
 */
export async function pushOne(opts: ApiOptions, record: RecordBody): Promise<PushResult> {
  const { id, ...changes } = record;
  const updated = await call(opts, 'PATCH', `${RECORDS_PATH}/${id}`, changes);
  if (updated.status === 200) return { kind: 'accepted' };
  if (updated.status === 401 || updated.status === 403) throw new AuthError();
  if (updated.status !== 404 && updated.status !== 400) throw new HttpError(updated.status, updated.body, 'Push');
  const created = await call(opts, 'POST', RECORDS_PATH, record);
  if (created.status === 200) return { kind: 'accepted' };
  if (created.status === 401 || created.status === 403) throw new AuthError();
  if (created.status !== 400 && created.status !== 404) throw new HttpError(created.status, created.body, 'Push');
  const server = await viewRecord(opts, id);
  return server === null ? { kind: 'refused', message: refusal(updated.status === 400 ? updated : created) } : { kind: 'stale', server };
}

/** Batch API answer: all accepted, which ones failed, or batches are off. */
export type BatchResult = { kind: 'accepted' } | { kind: 'failed'; indexes: number[] } | { kind: 'unavailable' };

/**
 * Upserts records in one transactional batch (Batch Web API, plan §4). If
 * any fails, none is stored, and the failing indexes are returned.
 */
export async function pushBatch(opts: ApiOptions, records: readonly RecordBody[]): Promise<BatchResult> {
  const requests = records.map((body) => ({ method: 'PUT', url: RECORDS_PATH, body }));
  const answer = await call(opts, 'POST', '/api/batch', { requests });
  if (answer.status === 200) return { kind: 'accepted' };
  if (answer.status === 401) throw new AuthError();
  const body = answer.body as { message?: unknown; data?: { requests?: unknown } } | null;
  if (answer.status === 403 && typeof body?.message === 'string' && /batch/i.test(body.message)) return { kind: 'unavailable' };
  if (answer.status === 403) throw new AuthError();
  const failed = body?.data?.requests;
  if (answer.status === 400 && typeof failed === 'object' && failed !== null) {
    const indexes = Object.keys(failed)
      .map(Number)
      .filter((i) => Number.isInteger(i) && i >= 0 && i < records.length);
    if (indexes.length > 0) return { kind: 'failed', indexes };
  }
  // Too many requests for the server's batch limit, or batches off: go one by one.
  if (answer.status === 400 || answer.status === 404 || answer.status === 413) return { kind: 'unavailable' };
  throw new HttpError(answer.status, answer.body, 'Push');
}

/**
 * The server's record id: 15 lowercase base-36 characters derived from the
 * account, table and key (plan §3), so every device computes the same id.
 */
export async function recordId(owner: string, table: string, key: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${owner}/${table}/${key}`)));
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  return (n % 36n ** 15n).toString(36).padStart(15, '0');
}
