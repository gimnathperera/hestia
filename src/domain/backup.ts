import type { Day } from './dates';
import { SIGILS, type Won } from './sigils';
import { CATEGORIES, SYMBOLS, type Category, type Log, type Ritual, type SymbolName } from './rituals';

/** Glyphs used by the first version of the app, mapped to today's medallions. */
const LEGACY: Record<string, SymbolName> = { '☀': 'sun', '☾': 'moon', '✦': 'star', '⚜': 'lily', '♢': 'gem', '♜': 'tower', '✒': 'quill', '♧': 'leaf', '⚔': 'swords' };
const isDay = (v: unknown): v is Day => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export interface Backup { rituals: Ritual[]; log: Log; won: Won; from: 'current' | 'first version' }

export const write = (rituals: Ritual[], log: Log, won: Won = {}): string =>
  JSON.stringify({ app: 'hestia', version: 2, rituals, log: Object.fromEntries(Object.entries(log).map(([id, d]) => [id, [...d].sort()])), sigils: won }, null, 1);

/** Reads either format. Throws a message fit to show when nothing can be used. */
export function read(source: string, today: Day): Backup {
  let raw: Record<string, unknown>;
  try { raw = obj(JSON.parse(source)); } catch { throw new Error('This file is not a Hestia backup.'); }
  const old = Array.isArray(raw.habits);
  const list = old ? raw.habits : raw.rituals;
  if (!Array.isArray(list)) throw new Error('This file is not a Hestia backup.');
  const seen = new Set<string>();
  const rituals = list.flatMap((item): Ritual[] => {
    const h = obj(item);
    const id = text(h.id, 80);
    const name = text(h.name, 60);
    if (!id || !name || seen.has(id)) return [];
    seen.add(id);
    const made = old ? text(h.created, 40).slice(0, 10) : h.createdOn;
    const createdOn = isDay(made) ? made : today;
    const symbol = old ? LEGACY[text(h.icon, 4).replace(/\ufe0f/g, '')] : (h.symbol as SymbolName);
    const schedules = (Array.isArray(h.schedules) ? h.schedules : []).map(obj).flatMap((s): Ritual['schedules'] => {
      const r = obj(s.rule);
      if (!isDay(s.from)) return [];
      if (r.kind === 'daily') return [{ from: s.from, rule: { kind: 'daily' } }];
      if (r.kind === 'weekly' && Number.isInteger(r.times) && Number(r.times) >= 1 && Number(r.times) <= 7) return [{ from: s.from, rule: { kind: 'weekly', times: Number(r.times) } }];
      const days = Array.isArray(r.days) ? [...new Set(r.days.filter((d): d is number => Number.isInteger(d) && d >= 0 && d < 7))] : [];
      return r.kind === 'weekdays' && days.length ? [{ from: s.from, rule: { kind: 'weekdays', days } }] : [];
    });
    const rests = (Array.isArray(h.rests) ? h.rests : []).map(obj).flatMap(({ from, to }) => (isDay(from) && isDay(to) && from < to ? [{ from, to }] : []));
    return [{
      id, name, note: text(old ? h.detail : h.note, 140), createdOn,
      category: CATEGORIES.includes(h.category as Category) ? (h.category as Category) : 'Daily life',
      symbol: SYMBOLS.includes(symbol) ? symbol : 'star',
      schedules: schedules.length ? schedules : [{ from: createdOn, rule: { kind: 'daily' } }],
      ...(isDay(h.archivedOn) ? { archivedOn: h.archivedOn } : {}),
      ...(rests.length ? { rests } : {}),
    }];
  });
  if (!rituals.length) throw new Error('This backup has no rituals in it.');
  const log: Record<string, Set<Day>> = Object.fromEntries(rituals.map((r) => [r.id, new Set<Day>()]));
  const put = (id: unknown, day: unknown) => { if (typeof id === 'string' && seen.has(id) && isDay(day) && day <= today) log[id].add(day); };
  if (old) for (const [day, ids] of Object.entries(obj(raw.logs))) for (const id of Array.isArray(ids) ? ids : []) put(id, day);
  else for (const [id, days] of Object.entries(obj(raw.log))) for (const day of Array.isArray(days) ? days : []) put(id, day);
  // days kept before the recorded start would otherwise vanish from the history
  for (const r of rituals) {
    const first = [...log[r.id]].sort()[0];
    if (first && first < r.createdOn) { r.createdOn = first; r.schedules[0] = { ...r.schedules[0], from: first }; }
  }
  const struck = obj(raw.sigils);
  const won: Won = Object.fromEntries(SIGILS.flatMap(({ id }) => { const d = struck[id]; return isDay(d) && d <= today ? [[id, d]] : []; }));
  return { rituals, log, won, from: old ? 'first version' : 'current' };
}
