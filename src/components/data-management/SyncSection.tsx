import { useState, type SyntheticEvent } from 'react';
import { reloadApp } from '../../app/reload.ts';
import { getAppSync } from '../../app/sync.ts';
import { useSyncView } from '../../hooks/useSync.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { MADE_UP_TEXT, resendAll, signIn, signOut, SIGN_IN_AGAIN_TEXT } from '../../storage/sync/engine.ts';
import type { SyncScheduler } from '../../storage/sync/scheduler.ts';
import { outcomeText, STALE_AFTER_DAYS, unreadText } from '../../storage/sync/status.ts';
import { Card } from '../Card.tsx';
import { ConflictList } from './ConflictList.tsx';
import { localTime } from './localTime.ts';
import { ServerCheck } from './ServerCheck.tsx';

/** The address the M3s spike's server check saved, to prefill the form. */
const CHECKED_URL_KEY = 'poe.syncServerUrl';

function checkedUrl(): string {
  try {
    return localStorage.getItem(CHECKED_URL_KEY) ?? '';
  } catch {
    return '';
  }
}

const plural = (n: number, word: string) => `${String(n)} ${word}${n === 1 ? '' : 's'}`;

interface Props {
  db?: PoeDb;
  scheduler?: SyncScheduler;
  fetchFn?: typeof fetch;
  reload?: () => Promise<void>;
}

/**
 * Optional sync with the owner's own server (D28, M3s plan §5): sign in and
 * out, last sync, pending changes, conflicts, "Sync now", the last error in
 * plain words. The password goes to the server only; this device keeps a
 * sign-in token.
 */
export function SyncSection({ db = getDb(), scheduler = getAppSync(), fetchFn = (...args) => fetch(...args), reload = reloadApp }: Props) {
  const view = useSyncView(db, scheduler);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (view === null) return <p>Loading…</p>;
  const urlValue = serverUrl ?? view.serverUrl ?? checkedUrl();
  const emailValue = email ?? view.email ?? '';

  async function onSignIn(event: SyntheticEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const result = await signIn(db, { fetchFn }, { serverUrl: urlValue, email: emailValue, password });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      // The stored (normalized) address and email show from now on.
      setServerUrl(null);
      setEmail(null);
      setPassword('');
      setMessage(result.queued > 0 ? `Signed in. ${plural(result.queued, 'record')} to send in the first sync.` : 'Signed in.');
      const outcome = await scheduler.request();
      setMessage(outcomeText(outcome));
    } finally {
      setBusy(false);
    }
  }

  async function onSyncNow() {
    setMessage(null);
    setMessage(outcomeText(await scheduler.request()));
  }

  async function onResend() {
    setMessage(`${plural(await resendAll(db), 'record')} queued to send again.`);
    setMessage(outcomeText(await scheduler.request()));
  }

  async function onSignOut() {
    await signOut(db);
    setMessage('Signed out. The data stays on this device; sync is paused.');
  }

  const running = view.kind === 'syncing';
  return (
    <>
      <Card label="Sync">
        {view.signedIn ? (
          <>
            <p>
              Signed in as {view.email ?? ''} to {view.serverUrl ?? ''}.
            </p>
            {view.unread > 0 && (
              <div role="alert">
                <p>
                  <strong>{unreadText(view.unread)}.</strong> This app is older than the one that wrote{' '}
                  {view.unread === 1 ? 'it' : 'them'}, so {view.unread === 1 ? 'it is' : 'they are'} missing or out of date
                  here. Nothing is lost: the server keeps {view.unread === 1 ? 'it' : 'them'} until this app is updated.
                </p>
                {view.pendingUnread > 0 && (
                  <p>
                    {plural(view.pendingUnread, 'change')} made here {view.pendingUnread === 1 ? 'waits' : 'wait'} for the same
                    reason.
                  </p>
                )}
                <button
                  type="button"
                  disabled={reloading}
                  onClick={() => {
                    setReloading(true);
                    void reload();
                  }}
                >
                  {reloading ? 'Updating…' : 'Reload'}
                </button>
              </div>
            )}
            <ul>
              <li>
                Last sync: {view.lastSyncAt === null ? 'not yet' : localTime(view.lastSyncAt)}
                {view.stale && (
                  <strong>
                    {' '}
                    No successful sync for more than {STALE_AFTER_DAYS} days. Check that Tailscale is on and the Pi is running.
                  </strong>
                )}
              </li>
              <li>Changes waiting to be sent: {view.pending}</li>
              <li>Conflicts to look at: {view.openConflicts}</li>
              {view.error !== null && <li>Last error: {view.error}</li>}
            </ul>
            <button type="button" disabled={running} onClick={() => void onSyncNow()}>
              {running ? 'Syncing…' : 'Sync now'}
            </button>{' '}
            <button type="button" onClick={() => void onSignOut()}>
              Sign out
            </button>
            <details>
              <summary>After restoring the server from a backup</summary>
              <p>
                A restored server lacks what changed after its backup. Press this once on every device that syncs: each
                sends all its records again, and the newest version of each record wins as usual.
              </p>
              <button type="button" disabled={running} onClick={() => void onResend()}>
                Send everything again
              </button>
            </details>
          </>
        ) : view.madeUp ? (
          <p>{MADE_UP_TEXT}</p>
        ) : (
          <form noValidate onSubmit={(e) => void onSignIn(e)}>
            <p>
              Optional: keep this device in sync with your own server (PocketBase on your Pi, over Tailscale). Before the first
              sign-in, download a JSON backup on each device, and sign in first on the device with the most data. The password
              goes only to your server; this device keeps a sign-in token.
            </p>
            {view.signInAgain && <p role="alert">{SIGN_IN_AGAIN_TEXT}</p>}
            <p>
              <label>
                Server address{' '}
                <input
                  type="url"
                  inputMode="url"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="https://pi-name.tailnet.ts.net"
                  value={urlValue}
                  onChange={(e) => {
                    setServerUrl(e.target.value);
                  }}
                />
              </label>
            </p>
            <p>
              <label>
                Email{' '}
                <input
                  type="email"
                  autoComplete="username"
                  autoCapitalize="off"
                  value={emailValue}
                  onChange={(e) => {
                    setEmail(e.target.value);
                  }}
                />
              </label>
            </p>
            <p>
              <label>
                Password{' '}
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                  }}
                />
              </label>
            </p>
            <button type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}
        {message !== null && <p role="status">{message}</p>}
      </Card>
      <ConflictList db={db} />
      <Card label="Connection check">
        <details>
          <summary>Connection check</summary>
          <ServerCheck fetchFn={fetchFn} />
        </details>
      </Card>
    </>
  );
}
