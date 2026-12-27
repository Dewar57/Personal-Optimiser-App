import { useEffect, useState } from 'react';
import { deviceTimeZone } from '../components/download.ts';
import { localDate } from '../components/log/parseNumber.ts';

/** Reads the clock twice a minute, and when the app comes back to the front. Renders again only when the result changes. */
function useClock<T>(read: () => T): T {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const update = () => {
      setValue(read);
    };
    const id = window.setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, [read]);
  return value;
}

/** The clock for texts such as "2 min ago". */
export const useNowMs = (): number => useClock(Date.now);

const readToday = () => localDate(new Date(), deviceTimeZone());

/** The current day where the device is; moves on at midnight. */
export const useToday = (): string => useClock(readToday);
