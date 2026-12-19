import { useState, type SyntheticEvent } from 'react';
import { describeProbe, normalizeServerUrl, probeServer, type ProbeResult, type ProbeStep } from '../../storage/sync/probe.ts';

const URL_KEY = 'poe.syncServerUrl';

function readSavedUrl(): string {
  try {
    return localStorage.getItem(URL_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveUrl(url: string) {
  try {
    localStorage.setItem(URL_KEY, url);
  } catch {
    // Private mode or storage full: the check still works, the field is just not prefilled next time.
  }
}

function installed(): boolean {
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return standalone || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches);
}

function stepText(step: ProbeStep): string {
  switch (step.kind) {
    case 'ok':
      return `ok, ${String(step.ms)} ms`;
    case 'http':
      return `HTTP ${String(step.status)}, ${String(step.ms)} ms`;
    case 'timeout':
      return `no answer, ${String(step.ms)} ms`;
    case 'blocked':
      return `blocked (${step.message}), ${String(step.ms)} ms`;
  }
}

interface Props {
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

/**
 * M3s spike (plan Q1): checks whether this browser can reach the sync
 * server. Sends only PocketBase's health check; stores only the address,
 * on this device.
 */
export function ServerCheck({ fetchFn = (...args) => fetch(...args), timeoutMs }: Props) {
  const [input, setInput] = useState(readSavedUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProbeResult | null>(null);

  async function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    const base = normalizeServerUrl(input);
    setResult(null);
    if (base === null) {
      setError('Enter the server address, starting with https:// (for example https://pi-name.tailnet.ts.net).');
      return;
    }
    setError(null);
    setInput(base);
    saveUrl(base);
    setBusy(true);
    try {
      setResult(await probeServer(fetchFn, base, timeoutMs === undefined ? {} : { timeoutMs }));
    } finally {
      setBusy(false);
    }
  }

  const described = result === null ? null : describeProbe(result);
  return (
    <section>
      <h2>Sync server check</h2>
      <p>
        Sync is not built yet (M3s). This checks whether this browser can reach your server. It sends only a health
        check; the address is kept on this device.
      </p>
      <form noValidate onSubmit={(e) => void onSubmit(e)}>
        <label>
          Server address{' '}
          <input
            type="url"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="https://pi-name.tailnet.ts.net"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
            }}
          />
        </label>{' '}
        <button type="submit" disabled={busy}>
          {busy ? 'Checking…' : 'Check'}
        </button>
      </form>
      {error !== null && <p role="alert">{error}</p>}
      {result !== null && described !== null && (
        <div role="status">
          <p>
            <strong>{described.ok ? 'Works' : 'Does not work yet'}:</strong> {described.summary}
          </p>
          {described.hint !== null && <p>{described.hint}</p>}
          <ul>
            <li>Simple request: {stepText(result.simple)}</li>
            <li>With preflight: {result.preflight === null ? 'not tried' : stepText(result.preflight)}</li>
            <li>
              This page: {location.origin} ({installed() ? 'installed app' : 'browser tab'})
            </li>
            <li>Browser: {navigator.userAgent}</li>
          </ul>
        </div>
      )}
    </section>
  );
}
