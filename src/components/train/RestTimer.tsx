import { useEffect, useRef, useState } from 'react';
import { playRestAlert } from './restAlert.ts';
import { adjustRest, fmtClock, restRemainingSec, type Rest } from './restTimerModel.ts';

interface Props {
  rest: Rest;
  now: () => Date;
  onChange: (rest: Rest) => void;
}

/**
 * In-app rest timer (no notifications in 1.0). At zero: a short vibration
 * where the browser supports it, otherwise a short beep (iOS Safari has no
 * vibration), and a visual flash. Runs only while the app is open.
 */
export function RestTimer({ rest, now, onChange }: Props) {
  const [, setTick] = useState(0);
  const previous = useRef<number | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (rest === null) return undefined;
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, [rest]);

  const remaining = rest === null ? null : restRemainingSec(rest, now().getTime());

  useEffect(() => {
    const before = previous.current;
    previous.current = remaining;
    if (remaining === null || before === null) return undefined;
    if (before > 0 && remaining <= 0) {
      playRestAlert();
      setFlash(true);
      const id = window.setTimeout(() => {
        setFlash(false);
      }, 3000);
      return () => {
        window.clearTimeout(id);
      };
    }
    return undefined;
  }, [remaining]);

  if (rest === null || remaining === null) return null;
  const over = remaining <= 0;
  return (
    <div
      role="timer"
      aria-label="Rest timer"
      style={{
        position: 'sticky',
        // Below the clock.
        top: 'env(safe-area-inset-top)',
        zIndex: 1,
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.5rem',
        background: flash ? 'var(--button)' : 'var(--surface)',
        color: flash ? 'var(--on-button)' : undefined,
        borderBottom: '1px solid var(--line)',
      }}
    >
      <strong style={{ fontSize: '1.5rem', fontVariantNumeric: 'tabular-nums' }}>
        {over ? `Rest over ${fmtClock(remaining)}` : `Rest ${fmtClock(remaining)}`}
      </strong>
      <button
        type="button"
        aria-label="15 seconds less rest"
        onClick={() => {
          onChange(adjustRest(rest, -15));
        }}
      >
        −15 s
      </button>
      <button
        type="button"
        aria-label="15 seconds more rest"
        onClick={() => {
          onChange(adjustRest(rest, 15));
        }}
      >
        +15 s
      </button>
      <button
        type="button"
        aria-label="Stop rest timer"
        onClick={() => {
          onChange(null);
        }}
      >
        Stop
      </button>
    </div>
  );
}
