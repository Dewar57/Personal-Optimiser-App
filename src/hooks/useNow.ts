import { useEffect, useState } from 'react';

/** The clock for texts such as "2 min ago": moves on twice a minute, and when the app comes back to the front. */
export function useNowMs(): number {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const update = () => {
      setNowMs(Date.now());
    };
    const id = window.setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return nowMs;
}
