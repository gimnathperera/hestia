import { describe, expect, it } from 'vitest';
import { dayKey, monthGrid, shift, weekday, weekOf } from '../../src/domain/dates';
import { moon, moonAge, moonPath } from '../../src/domain/moon';
import { consistency, counts, dayScore, isDue, streak, type Log, type Ritual, type Rule } from '../../src/domain/rituals';
import { earned, earnedOn } from '../../src/domain/sigils';

const make = (rule: Rule, createdOn = '2026-01-01', extra: Partial<Ritual> = {}): Ritual => ({
  id: 'a', name: 'A', note: '', category: 'Mind', symbol: 'sun', createdOn, schedules: [{ from: createdOn, rule }], ...extra,
});
const days = (from: string, n: number, skip: number[] = []) =>
  new Set(Array.from({ length: n }, (_, i) => i).filter((i) => !skip.includes(i)).map((i) => shift(from, i)));

describe('dates', () => {
  it('steps across months, leap days and clock changes', () => {
    expect(shift('2028-02-28', 1)).toBe('2028-02-29');
    expect(shift('2026-12-31', 1)).toBe('2027-01-01');
    for (let d = '2026-01-01', i = 0; i < 400; i++, d = shift(d, 1)) expect(shift(shift(d, 1), -1)).toBe(d);
  });
  it('knows weekdays and week starts', () => {
    expect(weekday('2026-12-28')).toBe(0);
    expect(weekOf('2026-12-29')[0]).toBe('2026-12-28');
    expect(weekOf('2026-12-29', 6)[0]).toBe('2026-12-27');
    expect(monthGrid(2026, 1)).toHaveLength(42);
    expect(monthGrid(2026, 1)[0]).toBe('2026-01-26');
  });
  it('uses the local calendar day just before midnight', () => {
    expect(dayKey(new Date(2026, 4, 9, 23, 59))).toBe('2026-05-09');
  });
});

describe('moon', () => {
  // Eclipses fall only on new (solar) and full (lunar) moons.
  it.each([['2024-04-08', 0], ['2025-03-29', 0], ['2026-08-12', 0], ['2025-03-14', 0.5], ['2025-09-07', 0.5], ['2026-03-03', 0.5]])(
    '%s sits within a day of its phase', (d, phase) => {
      const off = Math.abs(moonAge(d) / 29.530588853 - phase);
      expect(Math.min(off, 1 - off) * 29.53).toBeLessThan(1);
    });
  it('names the principal phases', () => {
    expect(moon('2025-09-07').name).toBe('Full moon');
    expect(moon('2026-08-12').name).toBe('New moon');
  });
  it('draws the lit area that the phase says', () => {
    for (const p of [0.02, 0.1, 0.24, 0.26, 0.4, 0.6, 0.74, 0.76, 0.9]) {
      const [, k, bulge] = moonPath(p).match(/A([\d.]+),1 0 0 (\d) 0,-1Z/)!;
      const right = p < 0.5 ? 1 : 0;
      const area = Math.PI / 2 + ((Number(bulge) === right ? 1 : -1) * Math.PI * Number(k)) / 2;
      expect(area / Math.PI).toBeCloseTo((1 - Math.cos(p * 2 * Math.PI)) / 2, 2);
    }
  });
});

describe('schedules', () => {
  it('offers weekday rituals only on their days', () => {
    const r = make({ kind: 'weekdays', days: [0, 2, 4] });
    expect(isDue(r, '2026-12-28')).toBe(true);
    expect(isDue(r, '2026-12-29')).toBe(false);
  });
  it('never rewrites the past when the schedule changes', () => {
    const r = make({ kind: 'daily' });
    r.schedules.push({ from: '2026-02-01', rule: { kind: 'weekdays', days: [6] } });
    expect(isDue(r, '2026-01-31')).toBe(true);
    expect(isDue(r, '2026-02-02')).toBe(false);
  });
  it('presses a weekly ritual only once every day left is needed', () => {
    const r = make({ kind: 'weekly', times: 2 });
    expect(counts(r, '2026-12-28', {})).toBe(false);
    expect(counts(r, '2027-01-02', {})).toBe(true);
    expect(counts(r, '2027-01-02', { a: new Set(['2026-12-28', '2026-12-29']) })).toBe(false);
  });
  it('drops archived rituals from later days but keeps their history', () => {
    const r = make({ kind: 'daily' }, '2026-01-01', { archivedOn: '2026-01-10' });
    const log = { a: days('2026-01-01', 9) };
    expect(dayScore([r], log, '2026-01-09')).toEqual({ done: 1, total: 1, ratio: 1 });
    expect(dayScore([r], log, '2026-01-10').total).toBe(0);
  });
});

describe('streaks', () => {
  const daily = make({ kind: 'daily' });
  it('leaves today pending', () => {
    expect(streak(daily, { a: days('2026-01-01', 9) }, '2026-01-10')).toEqual({ current: 9, best: 9, unit: 'day' });
    expect(streak(daily, { a: days('2026-01-01', 9) }, '2026-01-11').current).toBe(0);
  });
  it('skips days that were not scheduled', () => {
    const r = make({ kind: 'weekdays', days: [0, 1, 2, 3, 4] }, '2026-01-05');
    expect(streak(r, { a: days('2026-01-05', 12, [5, 6]) }, '2026-01-16').current).toBe(10);
  });
  it('counts weeks for weekly targets', () => {
    const r = make({ kind: 'weekly', times: 2 }, '2026-01-05');
    const log: Log = { a: new Set(['2026-01-05', '2026-01-07', '2026-01-12', '2026-01-18']) };
    expect(streak(r, log, '2026-01-20')).toEqual({ current: 2, best: 2, unit: 'week' });
    expect(streak(r, log, '2026-01-26').current).toBe(0);
  });
  it('measures consistency over scheduled days', () => {
    expect(consistency([daily], { a: days('2026-01-01', 5) }, '2026-01-10', 10)).toBeCloseTo(5 / 9);
    expect(consistency([daily], { a: days('2026-01-01', 10) }, '2026-01-10', 10)).toBe(1);
    expect(consistency([], {}, '2026-01-10')).toBe(0);
  });
});

describe('sigils', () => {
  const daily = make({ kind: 'daily' });
  it('awards runs, a perfect week and a full lunar cycle', () => {
    const got = earned([daily], { a: days('2026-01-01', 75) }, '2026-03-16');
    expect([...got].sort()).toEqual(['lunar', 'month', 'perfect', 'week']);
  });
  it('finds the day each was first earned', () => {
    const log = { a: days('2026-01-01', 75) };
    expect(earnedOn('week', [daily], log, '2026-03-16')).toBe('2026-01-07');
    expect(earnedOn('month', [daily], log, '2026-03-16')).toBe('2026-01-30');
    expect(earnedOn('perfect', [daily], log, '2026-03-16')).toBe('2026-01-11');
  });
  it('honours a return after a week away', () => {
    expect(earned([daily], { a: new Set(['2026-01-01', '2026-01-12']) }, '2026-01-12').has('return')).toBe(true);
    expect(earned([daily], { a: new Set(['2026-01-12']) }, '2026-01-12').has('return')).toBe(false);
  });
});

it('time in the archive is rest, not failure', () => {
  const r: Ritual = { id: 'a', name: 'A', note: '', category: 'Mind', symbol: 'sun', createdOn: '2026-11-01', schedules: [{ from: '2026-11-01', rule: { kind: 'daily' } }], rests: [{ from: '2026-11-04', to: '2026-12-01' }] };
  const log = { a: new Set(['2026-11-01', '2026-11-02', '2026-11-03', '2026-12-01', '2026-12-02']) };
  expect(isDue(r, '2026-11-03')).toBe(true);
  expect(isDue(r, '2026-11-20')).toBe(false);
  expect(isDue(r, '2026-12-01')).toBe(true);
  expect(streak(r, log, '2026-12-02')).toMatchObject({ current: 5, best: 5 });
});
it('a weekly run also survives the archive', () => {
  const r: Ritual = { id: 'a', name: 'A', note: '', category: 'Mind', symbol: 'sun', createdOn: '2026-11-02', schedules: [{ from: '2026-11-02', rule: { kind: 'weekly', times: 1 } }], rests: [{ from: '2026-11-11', to: '2026-11-25' }] };
  const log = { a: new Set(['2026-11-03', '2026-11-27', '2026-12-01']) };
  expect(streak(r, log, '2026-12-02')).toMatchObject({ current: 3, unit: 'week' });
});

it.each(['Europe/London', 'America/Sao_Paulo', 'Pacific/Apia'])('walks ten years without losing a day in %s', (tz) => {
  const was = process.env.TZ;
  process.env.TZ = tz;
  let d = '2020-01-01';
  for (let i = 0; i < 3653; i++) {
    const next = shift(d, 1);
    expect(next > d && shift(next, -1) === d && (weekday(d) + 1) % 7 === weekday(next)).toBe(true);
    expect(dayKey(new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8), 12))).toBe(d);
    d = next;
  }
  expect(d).toBe('2030-01-01');
  process.env.TZ = was;
});
