const pad = (n: number) => String(n).padStart(2, '0');

/** Local date and time of a timestamp, "DD.MM.YYYY HH:mm". */
export function localTime(ms: number): string {
  const d = new Date(ms);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
