import { shift, weekday, weekOf, type Day } from './dates';

export const CATEGORIES = ['Mind', 'Body', 'Craft', 'Reflection', 'Daily life'] as const;
export const SYMBOLS = [
  'sun', 'moon', 'star', 'lily', 'gem', 'tower', 'quill', 'leaf', 'swords',
  'flame', 'key', 'chalice', 'hourglass', 'crown', 'eye',
] as const;
export type Category = (typeof CATEGORIES)[number];
export type SymbolName = (typeof SYMBOLS)[number];

export type Rule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] } // 0 = Monday
  | { kind: 'weekly'; times: number };

export interface Ritual {
  id: string;
  name: string;
  note: string;
  category: Category;
  symbol: SymbolName;
  createdOn: Day;
  archivedOn?: Day;
  /** Past stays in the archive; `to` is the day it came back. */
  rests?: { from: Day; to: Day }[];
  /** Dated rules, oldest first. A change applies from its day on, never to the past. */
  schedules: { from: Day; rule: Rule }[];
}

/** Completed days per ritual id. */
export type Log = Record<string, ReadonlySet<Day>>;

const NONE: ReadonlySet<Day> = new Set();
export const kept = (log: Log, r: Ritual): ReadonlySet<Day> => log[r.id] ?? NONE;

export function ruleOn(r: Ritual, day: Day): Rule {
  let rule = r.schedules[0].rule;
  for (const s of r.schedules) if (s.from <= day) rule = s.rule;
  return rule;
}

const alive = (r: Ritual, day: Day) => r.createdOn <= day && (!r.archivedOn || day < r.archivedOn) && !r.rests?.some((p) => p.from <= day && day < p.to);

/** Is this ritual offered on the day's list? Weekly targets are offered every day. */
export function isDue(r: Ritual, day: Day): boolean {
  if (!alive(r, day)) return false;
  const rule = ruleOn(r, day);
  return rule.kind !== 'weekdays' || rule.days.includes(weekday(day));
}

/** Does leaving it undone count against the day? A weekly ritual already on target does not. */
export function counts(r: Ritual, day: Day, log: Log): boolean {
  if (!isDue(r, day)) return false;
  const rule = ruleOn(r, day);
  if (rule.kind !== 'weekly' || kept(log, r).has(day)) return true;
  const week = weekOf(day);
  const done = week.filter((d) => d < day && kept(log, r).has(d)).length;
  // Only pressing once every remaining day of the week is needed to reach the target.
  return rule.times - done >= 7 - weekday(day);
}

export function dayScore(rituals: Ritual[], log: Log, day: Day) {
  const due = rituals.filter((r) => counts(r, day, log));
  const done = due.filter((r) => kept(log, r).has(day)).length;
  return { done, total: due.length, ratio: due.length ? done / due.length : 0 };
}

export interface Streak { current: number; best: number; unit: 'day' | 'week' }

/** Consecutive scheduled days kept. Today stays pending until it is kept or over. */
export function streak(r: Ritual, log: Log, today: Day): Streak {
  const days = kept(log, r);
  let run = 0;
  let best = 0;
  if (ruleOn(r, today).kind === 'weekly') {
    for (let mon = weekOf(r.createdOn)[0]; mon <= today; mon = shift(mon, 7)) {
      const rule = ruleOn(r, shift(mon, 6));
      const goal = rule.kind === 'weekly' ? rule.times : 1;
      const week = Array.from({ length: 7 }, (_, i) => shift(mon, i));
      const done = week.filter((d) => days.has(d)).length;
      if (done >= goal) best = Math.max(best, ++run);
      else if (week[6] < today && week.every((d) => alive(r, d))) run = 0; // a week cut short by the archive breaks nothing
    }
    return { current: run, best, unit: 'week' };
  }
  for (let d = r.createdOn; d <= today; d = shift(d, 1)) {
    if (days.has(d)) best = Math.max(best, ++run);
    else if (isDue(r, d) && d < today) run = 0;
  }
  return { current: run, best, unit: 'day' };
}

/** Share of vows kept. Today is still open, so only what is kept already counts. */
export function consistency(rituals: Ritual[], log: Log, today: Day, span = 30): number {
  let done = 0;
  let total = 0;
  for (let i = 0; i < span; i++) {
    const s = dayScore(rituals, log, shift(today, -i));
    done += s.done;
    total += i ? s.total : s.done;
  }
  return total ? done / total : 0;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function sayRule(rule: Rule): string {
  if (rule.kind === 'daily') return 'Every day';
  if (rule.kind === 'weekly') return rule.times === 1 ? 'Once a week' : `${rule.times} times a week`;
  const d = [...rule.days].sort();
  if (d.join() === '0,1,2,3,4') return 'Weekdays';
  if (d.join() === '5,6') return 'Weekends';
  return d.map((i) => DAYS[i]).join(', ');
}
