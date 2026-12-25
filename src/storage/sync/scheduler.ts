// When to sync (M3s plan §4): on start, when the app becomes visible, 5 s
// after a local write (debounced), every 15 min while open, and on "Sync
// now"; also when the network or the window's focus comes back, and a few
// times after the server was not reachable (Tailscale needs a moment). One sync at a time; a request during a sync runs one more sync
// right after it, so a change made mid-sync is not left waiting.
import type { SyncOutcome } from './engine.ts';

export const DEBOUNCE_MS = 5_000;
export const INTERVAL_MS = 15 * 60_000;
/** Waits before the tries after an unreachable server; then the interval goes on. */
export const RETRY_MS = [5_000, 15_000, 60_000] as const;

export interface Timers {
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
  setInterval: (fn: () => void, ms: number) => unknown;
  clearInterval: (handle: unknown) => void;
}

export interface SchedulerOptions {
  run: () => Promise<SyncOutcome>;
  timers: Timers;
  /** Interval syncs only while visible. */
  isVisible?: () => boolean;
  debounceMs?: number;
  intervalMs?: number;
}

export interface SchedulerStatus {
  running: boolean;
  /** Outcome of the last finished sync in this session. */
  last: SyncOutcome | null;
}

export class SyncScheduler {
  private readonly opts: SchedulerOptions;
  private current: Promise<SyncOutcome> | null = null;
  private next: Promise<SyncOutcome> | null = null;
  private debounce: unknown = null;
  private interval: unknown = null;
  private retry: unknown = null;
  private retries = 0;
  private status: SchedulerStatus = { running: false, last: null };
  private readonly listeners = new Set<() => void>();

  constructor(opts: SchedulerOptions) {
    this.opts = opts;
  }

  /** Syncs now, or right after the running sync. */
  request(): Promise<SyncOutcome> {
    if (this.current === null) return this.begin();
    this.next ??= this.current.then(() => {
      this.next = null;
      return this.begin();
    });
    return this.next;
  }

  /** On app start: sync now, then every 15 min while visible. */
  start(): void {
    if (this.interval !== null) return;
    this.interval = this.opts.timers.setInterval(() => {
      if (this.opts.isVisible?.() ?? true) void this.request();
    }, this.opts.intervalMs ?? INTERVAL_MS);
    void this.request();
  }

  stop(): void {
    if (this.interval !== null) this.opts.timers.clearInterval(this.interval);
    if (this.debounce !== null) this.opts.timers.clearTimeout(this.debounce);
    this.interval = null;
    this.debounce = null;
    this.clearRetry();
  }

  /** A local write: sync once writes have paused for 5 s. */
  localChange(): void {
    if (this.debounce !== null) this.opts.timers.clearTimeout(this.debounce);
    this.debounce = this.opts.timers.setTimeout(() => {
      this.debounce = null;
      void this.request();
    }, this.opts.debounceMs ?? DEBOUNCE_MS);
  }

  /** The app is visible, focused or online again. Several of these can come at once: one sync is enough. */
  wake(): void {
    this.retries = 0;
    if (this.current === null) void this.request();
  }

  getStatus = (): SchedulerStatus => this.status;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private begin(): Promise<SyncOutcome> {
    this.clearRetry();
    this.setStatus({ ...this.status, running: true });
    const run = this.opts
      .run()
      .catch((error: unknown): SyncOutcome => ({ status: 'error', message: error instanceof Error ? error.message : String(error) }))
      .then((outcome) => {
        this.current = null;
        this.setStatus({ running: false, last: outcome });
        if (outcome.status === 'offline') this.retryLater();
        else this.retries = 0;
        return outcome;
      });
    this.current = run;
    return run;
  }

  private retryLater(): void {
    const wait = RETRY_MS[this.retries];
    // Only between start and stop.
    if (this.interval === null || wait === undefined) return;
    this.retries += 1;
    this.retry = this.opts.timers.setTimeout(() => {
      this.retry = null;
      if (this.opts.isVisible?.() ?? true) void this.request();
    }, wait);
  }

  private clearRetry(): void {
    if (this.retry !== null) this.opts.timers.clearTimeout(this.retry);
    this.retry = null;
  }

  private setStatus(status: SchedulerStatus): void {
    this.status = status;
    for (const listener of this.listeners) listener();
  }
}
