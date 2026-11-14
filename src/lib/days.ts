/** Local-time YYYY-MM-DD (what react-native-calendars and Postgres `date` use). */
export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Consecutive days with at least one completed item. Today not done yet keeps yesterday's streak alive. */
export function streak(doneAts: string[], now = new Date()): number {
  const days = new Set(doneAts.map((s) => ymd(new Date(s))));
  const d = new Date(now);
  if (!days.has(ymd(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(ymd(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
