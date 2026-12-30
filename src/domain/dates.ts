/** Calendar days as local "YYYY-MM-DD" keys. Noon avoids daylight-saving edges. */
export type Day = string;

export const dayKey = (d: Date): Day =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function toDate(k: Day): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

// Histories are walked a day at a time, so this stays in whole UTC days: quick, and free of clock changes.
const utc = (k: Day): number => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));

const nextDay = new Map<Day, Day>();
export function shift(k: Day, days: number): Day {
  if (days === 1) {
    let n = nextDay.get(k);
    if (!n) nextDay.set(k, (n = new Date(utc(k) + 86400000).toISOString().slice(0, 10)));
    return n;
  }
  return new Date(utc(k) + days * 86400000).toISOString().slice(0, 10);
}

export const daysBetween = (a: Day, b: Day): number => (utc(b) - utc(a)) / 86400000;

/** 0 = Monday … 6 = Sunday. */
export const weekday = (k: Day): number => (new Date(utc(k)).getUTCDay() + 6) % 7;

/** The seven days of the week holding `k`; `start` is 0 for Monday, 6 for Sunday. */
export function weekOf(k: Day, start = 0): Day[] {
  const first = shift(k, -((weekday(k) - start + 7) % 7));
  return Array.from({ length: 7 }, (_, i) => shift(first, i));
}

export const say = (k: Day, o: Intl.DateTimeFormatOptions): string => toDate(k).toLocaleDateString('en-GB', o);

/** Six weeks covering the month, starting on the chosen weekday. */
export function monthGrid(year: number, month: number, start = 0): Day[] {
  const first = weekOf(dayKey(new Date(year, month, 1, 12)), start)[0];
  return Array.from({ length: 42 }, (_, i) => shift(first, i));
}
