const pad = (n: number) => String(n).padStart(2, '0');

/** Local date and time of a timestamp, "YYYY-MM-DD HH:mm". */
export function localTime(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
