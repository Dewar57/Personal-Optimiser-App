// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { playRestAlert, primeRestAlert, resetRestAlertForTests } from './restAlert.ts';

class FakeParam {
  setValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state: 'suspended' | 'running' = 'suspended';
  currentTime = 10;
  destination = {};
  oscillators: { start: ReturnType<typeof vi.fn> }[] = [];
  resume = vi.fn(() => {
    this.state = 'running';
    return Promise.resolve();
  });
  constructor() {
    FakeAudioContext.instances.push(this);
  }
  createOscillator() {
    const osc = { frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    this.oscillators.push(osc);
    return osc;
  }
  createGain() {
    return { gain: new FakeParam(), connect: vi.fn() };
  }
}

function setVibrate(value: unknown) {
  Object.defineProperty(navigator, 'vibrate', { value, configurable: true, writable: true });
}

afterEach(() => {
  resetRestAlertForTests();
  vi.unstubAllGlobals();
  setVibrate(undefined);
  FakeAudioContext.instances = [];
});

describe('rest alert', () => {
  it('vibrates where the browser can, and makes no sound then', () => {
    const vibrate = vi.fn(() => true);
    setVibrate(vibrate);
    vi.stubGlobal('AudioContext', FakeAudioContext);
    primeRestAlert();
    playRestAlert();
    expect(vibrate).toHaveBeenCalledWith([200, 100, 200]);
    expect(FakeAudioContext.instances).toHaveLength(0);
  });

  it('without vibration (iOS Safari): the tap starts audio, rest end beeps twice', () => {
    setVibrate(undefined);
    vi.stubGlobal('AudioContext', FakeAudioContext);
    const session = { type: 'auto' };
    Object.defineProperty(navigator, 'audioSession', { value: session, configurable: true });
    primeRestAlert();
    primeRestAlert();
    expect(FakeAudioContext.instances).toHaveLength(1);
    const ctx = FakeAudioContext.instances[0];
    expect(ctx?.resume).toHaveBeenCalledTimes(1);
    expect(session.type).toBe('ambient');
    playRestAlert();
    expect(ctx?.oscillators.map((o) => o.start.mock.calls[0])).toEqual([[10], [10.25]]);
  });

  it('without a primed audio context nothing plays and nothing throws', () => {
    setVibrate(undefined);
    vi.stubGlobal('AudioContext', undefined);
    primeRestAlert();
    expect(() => {
      playRestAlert();
    }).not.toThrow();
  });
});
