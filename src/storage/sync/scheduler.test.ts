import { describe, expect, it } from 'vitest';
import type { SyncOutcome } from './engine.ts';
import { DEBOUNCE_MS, INTERVAL_MS, RETRY_MS, SyncScheduler, type Timers } from './scheduler.ts';

const OK: SyncOutcome = { status: 'ok', pulled: 0, pushed: 0, conflicts: 0, unread: 0, problems: [] };

/** Manual timers: `advance` fires what is due, in order. */
function manualTimers() {
  let now = 0;
  let nextId = 0;
  const due = new Map<number, { at: number; fn: () => void; every: number | null }>();
  const timers: Timers = {
    setTimeout: (fn, ms) => {
      due.set(++nextId, { at: now + ms, fn, every: null });
      return nextId;
    },
    clearTimeout: (h) => {
      due.delete(h as number);
    },
    setInterval: (fn, ms) => {
      due.set(++nextId, { at: now + ms, fn, every: ms });
      return nextId;
    },
    clearInterval: (h) => {
      due.delete(h as number);
    },
  };
  const advance = (ms: number) => {
    const end = now + ms;
    for (;;) {
      const [id, timer] = [...due.entries()].filter(([, t]) => t.at <= end).sort(([, a], [, b]) => a.at - b.at)[0] ?? [];
      if (id === undefined || timer === undefined) break;
      now = timer.at;
      if (timer.every === null) due.delete(id);
      else timer.at += timer.every;
      timer.fn();
    }
    now = end;
  };
  return { timers, advance, pending: () => due.size };
}

/** A run that waits until released, counting calls. */
function gatedRun() {
  const calls = { started: 0 };
  const gates: (() => void)[] = [];
  const run = () => {
    calls.started += 1;
    return new Promise<SyncOutcome>((resolve) => {
      gates.push(() => {
        resolve(OK);
      });
    });
  };
  const release = async () => {
    gates.shift()?.();
    await new Promise((r) => setTimeout(r, 0));
  };
  return { run, calls, release };
}

describe('SyncScheduler', () => {
  it('syncs on start, then every 15 minutes while visible', async () => {
    const { timers, advance } = manualTimers();
    const { run, calls, release } = gatedRun();
    let visible = true;
    const s = new SyncScheduler({ run, timers, isVisible: () => visible });
    s.start();
    expect(calls.started).toBe(1);
    await release();
    advance(INTERVAL_MS);
    expect(calls.started).toBe(2);
    await release();
    visible = false;
    advance(INTERVAL_MS);
    expect(calls.started).toBe(2);
    s.stop();
  });

  it('debounces local writes by 5 s', async () => {
    const { timers, advance } = manualTimers();
    const { run, calls, release } = gatedRun();
    const s = new SyncScheduler({ run, timers });
    s.localChange();
    advance(DEBOUNCE_MS - 1);
    s.localChange();
    advance(DEBOUNCE_MS - 1);
    expect(calls.started).toBe(0);
    advance(1);
    expect(calls.started).toBe(1);
    await release();
  });

  it('runs one sync at a time; requests during it give exactly one more', async () => {
    const { timers } = manualTimers();
    const { run, calls, release } = gatedRun();
    const s = new SyncScheduler({ run, timers });
    const first = s.request();
    const second = s.request();
    const third = s.request();
    expect(second).toBe(third);
    expect(s.getStatus().running).toBe(true);
    await release();
    expect(await first).toEqual(OK);
    expect(calls.started).toBe(2);
    await release();
    expect(await second).toEqual(OK);
    expect(calls.started).toBe(2);
    expect(s.getStatus()).toEqual({ running: false, last: OK });
  });

  it('becoming visible syncs; a failing run becomes an error outcome', async () => {
    const { timers } = manualTimers();
    const seen: boolean[] = [];
    const s = new SyncScheduler({ run: () => Promise.reject(new Error('boom')), timers });
    s.subscribe(() => seen.push(s.getStatus().running));
    s.wake();
    await new Promise((r) => setTimeout(r, 0));
    expect(s.getStatus().last).toEqual({ status: 'error', message: 'boom' });
    expect(seen).toEqual([true, false]);
  });

  it('tries again a few times while the server is not reachable, and from the start after waking', async () => {
    const { timers, advance } = manualTimers();
    let calls = 0;
    let outcome: SyncOutcome = { status: 'offline', message: 'x' };
    const run = () => {
      calls += 1;
      return Promise.resolve(outcome);
    };
    const settled = () => new Promise((r) => setTimeout(r, 0));
    const s = new SyncScheduler({ run, timers });
    s.start();
    await settled();
    for (const wait of RETRY_MS) {
      const before = calls;
      advance(wait - 1);
      expect(calls).toBe(before);
      advance(1);
      expect(calls).toBe(before + 1);
      await settled();
    }
    const tried = calls;
    advance(RETRY_MS[2]);
    expect(calls).toBe(tried); // the 15 minutes take over
    s.wake();
    await settled();
    outcome = OK;
    advance(RETRY_MS[0]);
    expect(calls).toBe(tried + 2);
    await settled();
    advance(RETRY_MS[2]);
    expect(calls).toBe(tried + 2);
    s.stop();
  });

  it('waking twice at once gives one sync', async () => {
    const { timers } = manualTimers();
    const { run, calls, release } = gatedRun();
    const s = new SyncScheduler({ run, timers });
    s.wake();
    s.wake();
    await release();
    expect(calls.started).toBe(1);
  });

  it('stop during a sync leaves no try behind', async () => {
    const { timers, pending } = manualTimers();
    const s = new SyncScheduler({ run: () => Promise.resolve({ status: 'offline', message: 'x' }), timers });
    s.start();
    s.stop();
    await new Promise((r) => setTimeout(r, 0));
    expect(pending()).toBe(0);
  });

  it('stop clears its timers', () => {
    const { timers, pending } = manualTimers();
    const s = new SyncScheduler({ run: () => Promise.resolve(OK), timers });
    s.start();
    s.localChange();
    expect(pending()).toBe(2);
    s.stop();
    expect(pending()).toBe(0);
  });
});
