import { daysBetween, shift, weekOf, type Day } from './dates';
import { moonAge } from './moon';
import { dayScore, isDue, kept, streak, type Log, type Ritual } from './rituals';

export const SIGILS = [
  { id: 'week', name: 'The Seventh Candle', rule: 'Keep one ritual for 7 days running' },
  { id: 'month', name: 'The Thirty Vows', rule: 'Keep one ritual for 30 days running' },
  { id: 'hundred', name: 'The Centurion', rule: 'Keep one ritual for 100 days running' },
  { id: 'year', name: 'The Turning Year', rule: 'Keep one ritual for 365 days running' },
  { id: 'perfect', name: 'The Unbroken Star', rule: 'Keep every ritual for a whole week, Monday to Sunday' },
  { id: 'lunar', name: 'The Moonwright', rule: 'Keep something every day from one new moon to the next' },
  { id: 'return', name: 'The Rekindled Flame', rule: 'Take a ritual up again after a week away' },
] as const;
export type SigilId = (typeof SIGILS)[number]['id'];
/** Sigils won, with the day each was struck. */
export type Won = Partial<Record<SigilId, Day>>;

export function earned(rituals: Ritual[], log: Log, today: Day): Set<SigilId> {
  const out = new Set<SigilId>();
  if (!rituals.length) return out;
  const start = rituals.reduce((a, r) => (r.createdOn < a ? r.createdOn : a), today);
  for (const r of rituals) {
    const s = streak(r, log, today);
    if (s.unit === 'day') {
      if (s.best >= 7) out.add('week');
      if (s.best >= 30) out.add('month');
      if (s.best >= 100) out.add('hundred');
      if (s.best >= 365) out.add('year');
    }
    let missed = 0;
    let before = false;
    for (let d = r.createdOn; d <= today && !out.has('return'); d = shift(d, 1)) {
      if (kept(log, r).has(d)) {
        if (before && missed >= 7) out.add('return');
        before = true;
        missed = 0;
      } else if (isDue(r, d)) missed++;
    }
  }
  for (let mon = weekOf(start)[0]; shift(mon, 6) <= today && !out.has('perfect'); mon = shift(mon, 7)) {
    if (mon < start) continue;
    if (weekOf(mon).every((d) => { const s = dayScore(rituals, log, d); return s.total > 0 && s.done === s.total; })) out.add('perfect');
  }
  let unbroken = false;
  let age = moonAge(shift(start, -1));
  for (let d = start; d <= today && !out.has('lunar'); d = shift(d, 1)) {
    const before = age;
    age = moonAge(d);
    const newMoon = age < before;
    if (newMoon) { if (unbroken) out.add('lunar'); unbroken = true; }
    if (!rituals.some((r) => kept(log, r).has(d)) && d < today) unbroken = false;
  }
  return out;
}

/** The first day on which a sigil held, for one found in an older book. */
export function earnedOn(id: SigilId, rituals: Ritual[], log: Log, today: Day): Day {
  let early = rituals.reduce((a, r) => (r.createdOn < a ? r.createdOn : a), today);
  let late = today; // always a day on which it is earned
  while (early < late) {
    const mid = shift(early, Math.floor(daysBetween(early, late) / 2));
    if (earned(rituals, log, mid).has(id)) late = mid;
    else early = shift(mid, 1);
  }
  return late;
}
