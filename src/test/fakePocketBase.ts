// In-memory fake of the PocketBase API subset the sync client uses (M3s plan
// §8): password auth and token refresh, the `records` collection with the
// rules of server/pb_migrations (owner only; last-write-wins update; no
// deletes), keyset-paged lists and the transactional Batch API. The real
// server is checked by the optional `npm run test:server`.
import type { ServerRecord } from '../storage/sync/api.ts';

interface User {
  id: string;
  email: string;
  password: string;
}

type Body = Record<string, unknown>;

interface Answer {
  status: number;
  body: unknown;
}

const json = (status: number, body: unknown): Answer => ({ status, body });
const notFound = (): Answer => json(404, { status: 404, message: "The requested resource wasn't found.", data: {} });
const invalid = (field: string, code: string): Answer =>
  json(400, { status: 400, message: 'Failed to save record.', data: { [field]: { code, message: code } } });

const UNSET = { baseUpdatedAt: 0, baseDeviceId: '' };
const ID = /^[a-z0-9]{15}$/;
const TBL = /^[A-Za-z]{1,32}$/;
const KEY = /^[A-Za-z0-9_-]{1,64}$/;
const SINCE = /^updated >= "([^"]+)"$/;
const AFTER = /^\(updated > "([^"]+)" \|\| \(updated = "([^"]+)" && id > "([a-z0-9]+)"\)\)$/;

export class FakePocketBase {
  readonly baseUrl = 'https://pi.example.ts.net';
  /** false: every request fails as if Tailscale were off. */
  online = true;
  batchEnabled = true;
  batchMaxRequests = 50;
  /** The next n requests are answered 429 (rate limiter). */
  rateLimitNext = 0;
  /** Every request, as "METHOD /path". */
  readonly log: string[] = [];
  /** Called before each request is answered; tests use it to race the client. */
  beforeAnswer: ((method: string, path: string) => Promise<void> | void) | null = null;

  private serverMs = Date.UTC(2026, 11, 19, 12, 0, 0);
  private readonly users: User[] = [];
  private readonly tokens = new Map<string, string>();
  private tokenCount = 0;
  private readonly rows = new Map<string, ServerRecord>();

  addUser(email: string, password: string): string {
    const id = `user${String(this.users.length + 1).padStart(11, '0')}`;
    this.users.push({ id, email, password });
    return id;
  }

  /** Every issued token stops working (as after 30 days without a sync). */
  expireTokens(): void {
    this.tokens.clear();
  }

  /** Stored rows of one account, oldest change first. */
  rowsOf(owner: string): ServerRecord[] {
    return [...this.rows.values()].filter((r) => r.owner === owner).sort((a, b) => a.updated.localeCompare(b.updated) || a.id.localeCompare(b.id));
  }

  /** A copy of every row, as a server backup holds them. */
  backup(): ServerRecord[] {
    return [...this.rows.values()].map((r) => ({ ...r }));
  }

  /** Replaces every row with a backup's (server time goes on). */
  restore(rows: readonly ServerRecord[]): void {
    this.rows.clear();
    for (const r of rows) this.rows.set(r.id, { ...r });
  }

  /** Stores a row as another device's accepted push would (bypasses the rules). */
  putRow(row: Omit<ServerRecord, 'updated' | 'baseUpdatedAt' | 'baseDeviceId'> & Partial<ServerRecord>): ServerRecord {
    const stored: ServerRecord = { ...UNSET, ...row, updated: this.tick() };
    this.rows.set(row.id, stored);
    return stored;
  }

  private tick(): string {
    this.serverMs += 1;
    return new Date(this.serverMs).toISOString().replace('T', ' ');
  }

  private token(userId: string): string {
    this.tokenCount += 1;
    const token = `token-${userId}-${String(this.tokenCount)}`;
    this.tokens.set(token, userId);
    return token;
  }

  private session(user: User): Answer {
    return json(200, { token: this.token(user.id), record: { id: user.id, email: user.email, collectionName: 'users' } });
  }

  readonly fetch: typeof fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const method = (init?.method ?? 'GET').toUpperCase();
    this.log.push(`${method} ${url.pathname}`);
    if (!this.online) throw new TypeError('Load failed');
    await this.beforeAnswer?.(method, url.pathname);
    if (this.rateLimitNext > 0) {
      this.rateLimitNext -= 1;
      return Response.json({ status: 429, message: 'Too Many Requests.', data: {} }, { status: 429 });
    }
    const headers = new Headers(init?.headers);
    const userId = this.tokens.get(headers.get('Authorization') ?? '') ?? null;
    const text = typeof init?.body === 'string' ? init.body : null;
    const body = text === null ? null : (JSON.parse(text) as Body);
    const answer = this.route(method, url, userId, body);
    return Response.json(answer.body, { status: answer.status });
  };

  private route(method: string, url: URL, userId: string | null, body: Body | null): Answer {
    const path = url.pathname;
    if (method === 'GET' && path === '/api/health') return json(200, { code: 200, message: 'API is healthy.', data: {} });
    if (method === 'POST' && path === '/api/collections/users/auth-with-password') {
      const user = this.users.find((u) => u.email === body?.identity && u.password === body.password);
      return user ? this.session(user) : json(400, { status: 400, message: 'Failed to authenticate.', data: {} });
    }
    if (method === 'POST' && path === '/api/collections/users/auth-refresh') {
      const user = this.users.find((u) => u.id === userId);
      return user ? this.session(user) : json(401, { status: 401, message: 'The request requires valid record authorization token.', data: {} });
    }
    if (method === 'POST' && path === '/api/batch') return this.batch(userId, body);
    const records = '/api/collections/records/records';
    if (path === records && method === 'GET') return this.list(userId, url.searchParams);
    if (path === records && method === 'POST') return this.write(userId, body ?? {}, 'create', this.rows);
    if (path.startsWith(`${records}/`)) {
      const id = path.slice(records.length + 1);
      if (method === 'GET') {
        const row = this.rows.get(id);
        return row && userId !== null && row.owner === userId ? json(200, row) : notFound();
      }
      if (method === 'PATCH') return this.write(userId, { ...body, id }, 'update', this.rows);
    }
    return notFound();
  }

  private list(userId: string | null, params: URLSearchParams): Answer {
    if (params.get('sort') !== 'updated,id') return json(400, { status: 400, message: 'unexpected sort', data: {} });
    const perPage = Number(params.get('perPage') ?? 30);
    const filter = params.get('filter');
    let keep: (r: ServerRecord) => boolean = () => true;
    if (filter !== null) {
      const since = SINCE.exec(filter);
      const after = AFTER.exec(filter);
      if (since) keep = (r) => r.updated >= (since[1] ?? '');
      else if (after) keep = (r) => r.updated > (after[1] ?? '') || (r.updated === after[2] && r.id > (after[3] ?? ''));
      else return json(400, { status: 400, message: 'Invalid filter.', data: {} });
    }
    // The list rule filters by owner; a guest sees nothing.
    const items = userId === null ? [] : this.rowsOf(userId).filter(keep).slice(0, perPage);
    return json(200, { page: 1, perPage, totalItems: -1, totalPages: -1, items });
  }

  /** Create or update under the collection's rules; `rows` may be a batch's scratch copy. */
  private write(userId: string | null, body: Body, mode: 'create' | 'update' | 'upsert', rows: Map<string, ServerRecord>): Answer {
    const id = body.id;
    if (typeof id !== 'string') return invalid('id', 'validation_required');
    const existing = rows.get(id);
    const kind = mode === 'upsert' ? (existing ? 'update' : 'create') : mode;
    if (kind === 'update') {
      // updateRule: owner, owner/tbl/key unchanged, newer (updatedAt, deviceId).
      if (!existing || userId === null || existing.owner !== userId) return notFound();
      const merged: ServerRecord = { ...existing, ...body };
      const newer =
        merged.updatedAt > existing.updatedAt ||
        (merged.updatedAt === existing.updatedAt && merged.updatedAt > 0 && merged.deviceId > existing.deviceId);
      if (merged.owner !== existing.owner || merged.tbl !== existing.tbl || merged.key !== existing.key || !newer) return notFound();
      const problem = this.validate(merged);
      if (problem) return problem;
      const stored = { ...merged, updated: this.tick() };
      rows.set(id, stored);
      return json(200, stored);
    }
    // createRule: signed in and owner = self.
    if (userId === null || body.owner !== userId) return json(400, { status: 400, message: 'Failed to create record.', data: {} });
    if (existing) return invalid('id', 'validation_not_unique');
    // Fields not sent get PocketBase's zero values.
    const candidate = { ...UNSET, ...body } as unknown as ServerRecord;
    const problem = this.validate(candidate);
    if (problem) return problem;
    const stored = { ...candidate, updated: this.tick() };
    rows.set(id, stored);
    return json(200, stored);
  }

  private validate(r: ServerRecord): Answer | null {
    if (!ID.test(r.id)) return invalid('id', 'validation_invalid_format');
    if (typeof r.tbl !== 'string' || !TBL.test(r.tbl)) return invalid('tbl', 'validation_invalid_format');
    if (typeof r.key !== 'string' || !KEY.test(r.key)) return invalid('key', 'validation_invalid_format');
    if (!Number.isInteger(r.updatedAt) || r.updatedAt < 0) return invalid('updatedAt', 'validation_invalid_number');
    if (typeof r.deviceId !== 'string' || r.deviceId.length === 0 || r.deviceId.length > 64) return invalid('deviceId', 'validation_required');
    if (typeof r.deleted !== 'boolean') return invalid('deleted', 'validation_invalid_bool');
    if (!Number.isInteger(r.baseUpdatedAt) || r.baseUpdatedAt < 0) return invalid('baseUpdatedAt', 'validation_invalid_number');
    if (typeof r.baseDeviceId !== 'string' || r.baseDeviceId.length > 64) return invalid('baseDeviceId', 'validation_max_text_constraint');
    if (JSON.stringify(r.data ?? null).length > 1_048_576) return invalid('data', 'validation_json_size_limit');
    return null;
  }

  private batch(userId: string | null, body: Body | null): Answer {
    if (!this.batchEnabled) return json(403, { status: 403, message: 'Batch requests are not allowed.', data: {} });
    const requests = Array.isArray(body?.requests) ? (body.requests as { method?: unknown; url?: unknown; body?: unknown }[]) : [];
    if (requests.length > this.batchMaxRequests) {
      return json(400, { status: 400, message: 'The batch request exceeds the max allowed requests.', data: {} });
    }
    const scratch = new Map(this.rows);
    const results: Answer[] = [];
    for (const [i, req] of requests.entries()) {
      const ok = req.method === 'PUT' && req.url === '/api/collections/records/records';
      const answer = ok ? this.write(userId, (req.body ?? {}) as Body, 'upsert', scratch) : notFound();
      if (answer.status !== 200) {
        return json(400, {
          status: 400,
          message: 'Batch transaction failed.',
          data: { requests: { [String(i)]: { code: 'batch_request_failed', message: 'Batch request failed.', response: answer.body } } },
        });
      }
      results.push(answer);
    }
    for (const [id, row] of scratch) this.rows.set(id, row);
    return json(
      200,
      results.map((r) => ({ status: r.status, body: r.body })),
    );
  }
}
