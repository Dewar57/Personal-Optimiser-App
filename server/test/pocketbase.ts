// Runs the pinned PocketBase with server/pb_migrations for the optional
// server tests (M3s plan §8): `npm run test:server` and the Playwright sync
// test. The binary is downloaded once into node_modules/.cache/pocketbase,
// from the address server/README.md part 3 uses, and checked against the
// SHA-256 pinned here; or POCKETBASE_BIN names a binary already checked by
// hand. Not part of the done-check: it needs that download.
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);

export const PB_VERSION = '0.43.3';

/**
 * SHA-256 of the release zips, pinned on 2026-12-20 from downloads that
 * matched the checksums.txt published with the v0.43.3 release. Releases
 * are no longer on GitHub since v0.40.6 (server/README.md part 3); the
 * release and its checksums.txt are on the host pocketbase.io links to.
 */
const ZIP_SHA256: Record<string, string> = {
  linux_amd64: '9e34bd66faa6fbb972d17964f980a47947c1f1e8175edaecc9ad02845f07f607',
  linux_arm64: '003b7f6a7046bd6643df71cb9f467e452b64c0a57294ba84f71966e409a7e366',
  darwin_amd64: 'e18ed6c8e8335feb5a0808fb0624e3e31cf7f11300832247f68247dd4c3ee9c8',
  darwin_arm64: 'e8adbd86a6cbd5893dab691979d7dd1884746b25a12666c90703f9fc3398271d',
};

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const MIGRATIONS_DIR = join(ROOT, 'server/pb_migrations');
const CACHE_DIR = join(ROOT, 'node_modules/.cache/pocketbase', PB_VERSION);

export const SUPERUSER = { email: 'admin@example.com', password: 'test-superuser-password' };

function platform(): string {
  const os = process.platform === 'darwin' ? 'darwin' : process.platform === 'linux' ? 'linux' : null;
  const arch = process.arch === 'x64' ? 'amd64' : process.arch === 'arm64' ? 'arm64' : null;
  if (os === null || arch === null) throw new Error(`No PocketBase build for ${process.platform}/${process.arch} in these tests`);
  return `${os}_${arch}`;
}

/**
 * Path to the pinned PocketBase binary. POCKETBASE_BIN names one already on
 * disk (it must report the pinned version); otherwise the release zip is
 * downloaded once and checked against the SHA-256 pinned above.
 */
export async function ensurePocketBase(): Promise<string> {
  const given = process.env.POCKETBASE_BIN;
  if (given !== undefined && given !== '') {
    const { stdout } = await run(given, ['--version']);
    if (!stdout.includes(PB_VERSION)) throw new Error(`POCKETBASE_BIN is ${stdout.trim()}, these tests pin ${PB_VERSION}`);
    return given;
  }
  const bin = join(CACHE_DIR, 'pocketbase');
  if (existsSync(bin)) return bin;
  const target = platform();
  const pinned = ZIP_SHA256[target] ?? '';
  if (pinned === '') {
    throw new Error(`No SHA-256 pinned for PocketBase ${PB_VERSION} ${target} in server/test/pocketbase.ts; pin it or set POCKETBASE_BIN`);
  }
  const name = `pocketbase_${PB_VERSION}_${target}.zip`;
  const zip = join(CACHE_DIR, name);
  await mkdir(CACHE_DIR, { recursive: true });
  // curl, not fetch: it follows the proxy settings of the environment.
  await run('curl', ['-fsSL', '-o', zip, `https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}/${name}`]);
  const sha256 = createHash('sha256').update(await readFile(zip)).digest('hex');
  if (sha256 !== pinned) {
    await rm(zip);
    throw new Error(`${name}: SHA-256 ${sha256} does not match the pinned ${pinned}`);
  }
  await run('unzip', ['-o', '-q', zip, 'pocketbase', '-d', CACHE_DIR]);
  await rm(zip);
  return bin;
}

async function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      server.close(() => {
        resolvePort(port);
      });
    });
  });
}

export interface RunningPocketBase {
  url: string;
  /** Superuser token, for setting up accounts and settings. */
  adminToken: string;
  /** Server output so far, for error messages. */
  output: () => string;
  stop: () => Promise<void>;
}

export interface StartOptions {
  /** `--origins`; PocketBase's default allows every origin. */
  origins?: string;
  /** Settings to PATCH after start, e.g. `{ batch: { enabled: true } }`. */
  settings?: Record<string, unknown>;
}

const running = new Set<RunningPocketBase>();

/** Stops every server started here; safe in afterAll when start failed. */
export async function stopAll(): Promise<void> {
  await Promise.all([...running].map((pb) => pb.stop()));
}

/** Starts a fresh PocketBase (empty data folder, the repo's migrations) on a free local port. */
export async function startPocketBase(options: StartOptions = {}): Promise<RunningPocketBase> {
  const bin = await ensurePocketBase();
  const dataDir = await mkdtemp(join(tmpdir(), 'poe-pb-'));
  const common = [`--dir=${dataDir}`, `--migrationsDir=${MIGRATIONS_DIR}`];
  await run(bin, ['superuser', 'upsert', SUPERUSER.email, SUPERUSER.password, ...common]);
  const port = await freePort();
  const url = `http://127.0.0.1:${String(port)}`;
  const args = ['serve', `--http=127.0.0.1:${String(port)}`, ...common, '--automigrate=false'];
  if (options.origins !== undefined) args.push(`--origins=${options.origins}`);
  const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  const server: RunningPocketBase = { url, adminToken: '', output: () => log, stop: () => stop() };
  running.add(server);
  child.stdout.on('data', (chunk: Buffer) => (log += chunk.toString()));
  child.stderr.on('data', (chunk: Buffer) => (log += chunk.toString()));

  const stop = async () => {
    running.delete(server);
    if (child.exitCode === null) {
      const exited = new Promise((r) => child.once('exit', r));
      child.kill('SIGTERM');
      await exited;
    }
    await rm(dataDir, { recursive: true, force: true });
  };

  try {
    for (let i = 0; ; i += 1) {
      if (child.exitCode !== null) throw new Error(`PocketBase exited: ${log}`);
      try {
        if ((await fetch(`${url}/api/health`)).ok) break;
      } catch {
        // not listening yet
      }
      if (i > 100) throw new Error(`PocketBase did not start: ${log}`);
      await new Promise((r) => setTimeout(r, 100));
    }
    const auth = await fetch(`${url}/api/collections/_superusers/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: SUPERUSER.email, password: SUPERUSER.password }),
    });
    if (!auth.ok) throw new Error(`Superuser sign-in failed: ${String(auth.status)} ${await auth.text()}`);
    const { token } = (await auth.json()) as { token: string };
    if (options.settings !== undefined) {
      const patched = await fetch(`${url}/api/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: token },
        body: JSON.stringify(options.settings),
      });
      if (!patched.ok) throw new Error(`Settings failed: ${String(patched.status)} ${await patched.text()}`);
    }
    server.adminToken = token;
    return server;
  } catch (error) {
    await stop();
    throw error;
  }
}

/** Creates a verified app account, as the admin screen does (sign-up is off). Returns its id. */
export async function createUser(pb: Pick<RunningPocketBase, 'url' | 'adminToken'>, email: string, password: string): Promise<string> {
  const answer = await fetch(`${pb.url}/api/collections/users/records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: pb.adminToken },
    body: JSON.stringify({ email, password, passwordConfirm: password, verified: true }),
  });
  if (!answer.ok) throw new Error(`Create user failed: ${String(answer.status)} ${await answer.text()}`);
  return ((await answer.json()) as { id: string }).id;
}
