import { shift, weekday, type Day } from '../domain/dates';
import type { Log, Ritual, Rule } from '../domain/rituals';

/** A lived-in book for design review and tests: open `/?sample` on the dev server. Never saved, never shipped. */
export function sample(today: Day): { rituals: Ritual[]; log: Log } {
  let seed = 41;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const begin = shift(today, -118);
  const make = (id: string, name: string, note: string, category: Ritual['category'], symbol: Ritual['symbol'], rule: Rule): Ritual =>
    ({ id, name, note, category, symbol, createdOn: begin, schedules: [{ from: begin, rule }] });
  const rituals = [
    make('meditate', 'Morning meditation', 'Ten quiet minutes before the day begins', 'Mind', 'sun', { kind: 'daily' }),
    make('read', 'Read 20 pages', 'Any book, no screens', 'Mind', 'quill', { kind: 'daily' }),
    make('move', 'Move your body', 'A walk counts', 'Body', 'swords', { kind: 'daily' }),
    make('work', 'Deep work', 'Ninety minutes, door closed', 'Craft', 'tower', { kind: 'weekdays', days: [0, 1, 2, 3, 4] }),
    make('journal', 'Evening journal', 'Three lines are enough', 'Reflection', 'moon', { kind: 'daily' }),
    make('call', 'Call someone you love', '', 'Daily life', 'flame', { kind: 'weekly', times: 2 }),
  ];
  const odds: Record<string, number> = { meditate: 0.86, read: 0.74, move: 0.62, work: 0.78, journal: 0.66, call: 0.3 };
  const log: Record<string, Set<Day>> = Object.fromEntries(rituals.map((r) => [r.id, new Set<Day>()]));
  for (let back = 118; back > 0; back--) {
    const d = shift(today, -back);
    const strong = back <= 34 || (back > 60 && back < 74);
    for (const r of rituals) {
      if (r.id === 'work' && weekday(d) > 4) continue;
      if (back > 44 && back < 54 && r.id !== 'read') continue; // a lapse, then a return
      const sure = r.id === 'meditate' && back <= 23;
      if (sure || rnd() < odds[r.id] + (strong && r.id !== 'call' ? 0.11 : 0)) log[r.id].add(d);
    }
  }
  log.meditate.add(today);
  log.read.add(today);
  return { rituals, log };
}
