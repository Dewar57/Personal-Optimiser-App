// The records collection's rules on the real, pinned PocketBase (M3s plan
// §8): other accounts' records invisible, older updates refused, sign-up
// off, no deletes, owner/table/key fixed. Uses the app's own client code.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  authRefresh,
  authWithPassword,
  listRecords,
  pushBatch,
  pushOne,
  recordId,
  RECORDS_PATH,
  viewRecord,
  type ApiOptions,
  type RecordBody,
} from '../../src/storage/sync/api.ts';
import { createUser, startPocketBase, stopAll, type RunningPocketBase } from './pocketbase.ts';

interface Account {
  userId: string;
  opts: ApiOptions;
}

let pb: RunningPocketBase;
const accounts = new Map<string, Account>();
let alice: Account;
let bob: Account;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

beforeAll(async () => {
  pb = await startPocketBase({ settings: { batch: { enabled: true, maxRequests: 50 } } });
  for (const name of ['alice', 'bob'] as const) {
    const email = `${name}@example.com`;
    await createUser(pb, email, `${name}-password-123`);
    const base: ApiOptions = { fetchFn: fetch, baseUrl: pb.url, token: null, sleep };
    const session = await authWithPassword(base, email, `${name}-password-123`);
    accounts.set(name, { userId: session.userId, opts: { ...base, token: session.token } });
  }
  const [a, b] = [accounts.get('alice'), accounts.get('bob')];
  if (a === undefined || b === undefined) throw new Error('accounts missing');
  [alice, bob] = [a, b];
});

afterAll(stopAll);

async function body(owner: string, key: string, updatedAt: number, deviceId = 'dev-a', data: unknown = { key }): Promise<RecordBody> {
  return {
    id: await recordId(owner, 'dayLogs', key),
    owner,
    tbl: 'dayLogs',
    key,
    data,
    updatedAt,
    deviceId,
    deleted: false,
    baseUpdatedAt: 0,
    baseDeviceId: '',
  };
}

async function raw(method: string, path: string, token: string | null | undefined, payload?: unknown) {
  const response = await fetch(`${pb.url}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token == null ? {} : { Authorization: token }) },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
  return { status: response.status, body: (await response.json().catch(() => null)) as unknown };
}

describe('accounts', () => {
  it('sign-up is off, signed in or not', async () => {
    const signUp = { email: 'mallory@example.com', password: 'mallory-password', passwordConfirm: 'mallory-password' };
    expect((await raw('POST', '/api/collections/users/records', null, signUp)).status).not.toBe(200);
    expect((await raw('POST', '/api/collections/users/records', alice.opts.token, signUp)).status).not.toBe(200);
  });

  it('a token can be refreshed', async () => {
    const session = await authRefresh(alice.opts);
    expect(session.userId).toBe(alice.userId);
  });
});

describe('records', () => {
  it('a guest sees nothing and cannot write', async () => {
    const { userId, opts } = alice;
    expect(await pushOne(opts, await body(userId, 'guest-test', 10))).toEqual({ kind: 'accepted' });
    const guest = { ...opts, token: null };
    expect(await listRecords(guest, { kind: 'all' }, 50)).toEqual([]);
    expect((await raw('POST', RECORDS_PATH, null, await body(userId, 'guest-2', 10))).status).toBe(400);
  });

  it('each account sees and changes only its own records', async () => {
    const mine = await body(alice.userId, '2026-12-19', 1_000);
    expect(await pushOne(alice.opts, mine)).toEqual({ kind: 'accepted' });
    expect((await listRecords(bob.opts, { kind: 'all' }, 50)).map((r) => r.owner)).not.toContain(alice.userId);
    expect(await viewRecord(bob.opts, mine.id)).toBeNull();
    // Bob cannot update Alice's record, nor create one in her name.
    expect((await raw('PATCH', `${RECORDS_PATH}/${mine.id}`, bob.opts.token, { updatedAt: 9_999, deviceId: 'dev-z' })).status).toBe(404);
    expect((await raw('POST', RECORDS_PATH, bob.opts.token, await body(alice.userId, '2026-12-20', 1)) ).status).toBe(400);
    // The same day in Bob's account is his own record.
    expect(await pushOne(bob.opts, await body(bob.userId, '2026-12-19', 5))).toEqual({ kind: 'accepted' });
    expect((await viewRecord(alice.opts, mine.id))?.updatedAt).toBe(1_000);
  });

  it('last write wins: older and equal versions are refused', async () => {
    const { userId, opts } = alice;
    const key = 'lww';
    expect(await pushOne(opts, await body(userId, key, 1_000, 'dev-a'))).toEqual({ kind: 'accepted' });
    expect((await pushOne(opts, await body(userId, key, 999, 'dev-z'))).kind).toBe('stale');
    expect((await pushOne(opts, await body(userId, key, 1_000, 'dev-a'))).kind).toBe('stale');
    expect(await pushOne(opts, await body(userId, key, 1_000, 'dev-b'))).toEqual({ kind: 'accepted' });
    expect((await pushOne(opts, await body(userId, key, 1_000, 'dev-a'))).kind).toBe('stale');
    expect(await pushOne(opts, await body(userId, key, 1_001, 'dev-a'))).toEqual({ kind: 'accepted' });
    // Two versions from before sync (0): the stored one stays.
    expect(await pushOne(opts, await body(userId, 'zero', 0, 'dev-a'))).toEqual({ kind: 'accepted' });
    const tie = await pushOne(opts, await body(userId, 'zero', 0, 'dev-b'));
    expect(tie.kind).toBe('stale');
    expect(tie.kind === 'stale' ? tie.server.deviceId : null).toBe('dev-a');
  });

  it('owner, table and key cannot change; records cannot be deleted', async () => {
    const mine = await body(alice.userId, 'fixed', 1_000);
    await pushOne(alice.opts, mine);
    const path = `${RECORDS_PATH}/${mine.id}`;
    expect((await raw('PATCH', path, alice.opts.token, { updatedAt: 2_000, key: 'other' })).status).toBe(404);
    expect((await raw('PATCH', path, alice.opts.token, { updatedAt: 2_000, tbl: 'workouts' })).status).toBe(404);
    expect((await raw('PATCH', path, alice.opts.token, { updatedAt: 2_000, owner: bob.userId })).status).toBe(404);
    expect((await raw('DELETE', path, alice.opts.token)).status).not.toBe(204);
    expect((await viewRecord(alice.opts, mine.id))?.key).toBe('fixed');
  });

  it('refuses malformed records', async () => {
    const { userId, opts } = alice;
    expect((await pushOne(opts, { ...(await body(userId, 'bad', 1)), key: 'a/b' })).kind).toBe('refused');
    expect((await pushOne(opts, await body(userId, 'big', 1, 'dev-a', { text: 'x'.repeat(1_100_000) }))).kind).toBe('refused');
  });

  it('a batch is all or nothing and names the failed request', async () => {
    const { userId, opts } = alice;
    await pushOne(opts, await body(userId, 'batch-old', 5_000));
    const result = await pushBatch(opts, [await body(userId, 'batch-new', 1), await body(userId, 'batch-old', 4_000)]);
    expect(result).toEqual({ kind: 'failed', indexes: [1] });
    expect(await viewRecord(opts, await recordId(userId, 'dayLogs', 'batch-new'))).toBeNull();
    expect(await pushBatch(opts, [await body(userId, 'batch-new', 1), await body(userId, 'batch-old', 6_000)])).toEqual({ kind: 'accepted' });
  });

  it('pulls page by (updated, id) and from a cursor', async () => {
    const { userId, opts } = bob;
    for (let i = 0; i < 5; i += 1) await pushOne(opts, await body(userId, `page-${String(i)}`, 1));
    const all = await listRecords(opts, { kind: 'all' }, 500);
    const pages = [];
    let page = await listRecords(opts, { kind: 'all' }, 2);
    while (page.length > 0) {
      pages.push(...page);
      const last = page[page.length - 1];
      if (last === undefined || page.length < 2) break;
      page = await listRecords(opts, { kind: 'after', updated: last.updated, id: last.id }, 2);
    }
    expect(pages.map((r) => r.id)).toEqual(all.map((r) => r.id));
    const third = all[2];
    if (third === undefined) throw new Error('too few rows');
    const since = await listRecords(opts, { kind: 'since', updated: third.updated }, 500);
    expect(since.map((r) => r.id)).toEqual(all.slice(2).map((r) => r.id));
  });
});
