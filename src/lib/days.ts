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

export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

const parts = (s: string) => s.split('-').map(Number) as [number, number, number];
const dayNum = (s: string) => {
  const [y, m, d] = parts(s);
  return Date.UTC(y, m - 1, d) / 864e5;
};

/** Does an event starting on `start` with this repeat rule land on `day`? All dates YYYY-MM-DD. */
export function occursOn(e: { date: string; repeat: Repeat; repeat_until: string | null }, day: string): boolean {
  if (day < e.date || (e.repeat_until && day > e.repeat_until)) return false;
  const [, sm, sd] = parts(e.date);
  const [, m, d] = parts(day);
  switch (e.repeat) {
    case 'daily':
      return true;
    case 'weekly':
      return (dayNum(day) - dayNum(e.date)) % 7 === 0;
    case 'monthly':
      return d === sd; // the 31st skips shorter months, like most calendar apps
    case 'yearly':
      return m === sm && d === sd;
    default:
      return day === e.date;
  }
}

/** Every YYYY-MM-DD in the month of `ym` ("2026-11"). */
export function monthDays(ym: string): string[] {
  const [y, m] = ym.split('-').map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`);
}

/** "18:30" or "18:30:00" → "6:30 PM" / "18:30" depending on the phone's locale. */
export const fmtTime = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

/** Monday–Sunday (YYYY-MM-DD) of the week containing `day`, matching the calendar's Monday start. */
export function weekOf(day: string): string[] {
  const [y, m, d] = parts(day);
  const monday = Date.UTC(y, m - 1, d) - ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) * 864e5;
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * 864e5).toISOString().slice(0, 10));
}
