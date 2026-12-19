/**
 * Rest-over alert. iOS Safari has no Vibration API, so where `vibrate` is
 * missing a short beep plays instead. Browsers only allow sound from an
 * audio context that a tap has started, so `primeRestAlert` runs on the
 * "Log set" tap and `playRestAlert` reuses that context when rest ends.
 * The audio session is set to "ambient" where supported: the beep mixes
 * with music instead of stopping it, and the silent switch mutes it.
 */

interface AudioSessionLike {
  type: string;
}

let ctx: AudioContext | null = null;

function audioContextCtor(): (new () => AudioContext) | null {
  return typeof globalThis.AudioContext === 'function' ? globalThis.AudioContext : null;
}

function canVibrate(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

/** Call from a tap handler. Does nothing where vibration works or audio is missing. */
export function primeRestAlert(): void {
  if (canVibrate()) return;
  const Ctor = audioContextCtor();
  if (Ctor === null) return;
  try {
    const session = (navigator as Navigator & { audioSession?: AudioSessionLike }).audioSession;
    if (session !== undefined) session.type = 'ambient';
    ctx ??= new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

/** Two short tones (880 Hz), or a vibration where the browser has one. */
export function playRestAlert(): void {
  if (canVibrate()) {
    navigator.vibrate([200, 100, 200]);
    return;
  }
  if (ctx === null) return;
  try {
    const t0 = ctx.currentTime;
    for (const start of [0, 0.25]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, t0 + start);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + start + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + start);
      osc.stop(t0 + start + 0.16);
    }
  } catch {
    // A failed beep must never break the logger; the visual flash still shows.
  }
}

/** For tests only. */
export function resetRestAlertForTests(): void {
  ctx = null;
}
