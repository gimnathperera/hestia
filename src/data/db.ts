import Dexie, { type Table } from 'dexie';
import type { Day } from '../domain/dates';
import type { Log, Ritual } from '../domain/rituals';
import type { SigilId, Won } from '../domain/sigils';

/**
 * The book on this device. Every function here is one transaction: it lands
 * whole or not at all, and running it twice does no harm.
 */
interface Completion { ritualId: string; day: Day; at: number }
type Row = Ritual & { order: number };

const db = new Dexie('rituals') as Dexie & {
  rituals: Table<Row, string>;
  completions: Table<Completion, [string, Day]>;
  settings: Table<{ key: string; value: unknown }, string>;
  sigils: Table<{ id: SigilId; day: Day }, string>;
};
db.version(1).stores({ rituals: 'id', completions: '[ritualId+day]', settings: 'key' });
db.version(2).stores({ sigils: 'id' });

export interface Contents { rituals: Ritual[]; log: Log; won: Won; settings: Record<string, unknown> }

export const load = (): Promise<Contents> => db.transaction('r', db.rituals, db.completions, db.settings, db.sigils, async () => {
  const [rows, done, set, struck] = await Promise.all([db.rituals.toArray(), db.completions.toArray(), db.settings.toArray(), db.sigils.toArray()]);
  const log: Record<string, Set<Day>> = {};
  for (const c of done) (log[c.ritualId] ??= new Set()).add(c.day);
  return {
    rituals: rows.sort((a, b) => a.order - b.order).map(({ order: _, ...r }) => r),
    log,
    won: Object.fromEntries(struck.map((s) => [s.id, s.day])),
    settings: Object.fromEntries(set.map((s) => [s.key, s.value])),
  };
});

/** Kept days as plain lists, so a change can be written down as text. */
export type Days = Record<string, Day[]>;
const entries = (id: string, days: Day[] = []): Completion[] => days.map((day) => ({ ritualId: id, day, at: Date.now() }));

export const setKept = (ritualId: string, day: Day, on: boolean) =>
  db.transaction('rw', db.completions, async () => {
    if (on) await db.completions.put({ ritualId, day, at: Date.now() });
    else await db.completions.delete([ritualId, day]);
  });

/** Writes one ritual and the order of all. Rituals deleted in another tab stay deleted. */
export const putRitual = (r: Ritual, ids: string[], days?: Day[]) => db.transaction('rw', db.rituals, db.completions, async () => {
  await db.rituals.put({ ...r, order: ids.indexOf(r.id) });
  if (days) await db.completions.bulkPut(entries(r.id, days));
  await setOrder(ids);
});

export const setOrder = (ids: string[]) =>
  db.transaction('rw', db.rituals, () => Promise.all(ids.map((id, order) => db.rituals.update(id, { order }))));

export const removeRitual = (id: string) => db.transaction('rw', db.rituals, db.completions, async () => {
  await db.rituals.delete(id);
  await db.completions.where('[ritualId+day]').between([id, Dexie.minKey], [id, Dexie.maxKey]).delete();
});

/** Strikes sigils (the first day stands), or withdraws them. */
export const setSigils = (won: Won, on: boolean) => db.transaction('rw', db.sigils, async () => {
  if (!on) return db.sigils.bulkDelete(Object.keys(won));
  const have = new Set(await db.sigils.toCollection().primaryKeys());
  await db.sigils.bulkPut(struck(won).filter((s) => !have.has(s.id)));
});
const struck = (won: Won) => Object.entries(won).map(([id, day]) => ({ id: id as SigilId, day }));

export const replaceAll = (rituals: Ritual[], log: Days, won: Won = {}) => db.transaction('rw', db.rituals, db.completions, db.sigils, async () => {
  await Promise.all([db.rituals.clear(), db.completions.clear(), db.sigils.clear()]);
  await db.sigils.bulkPut(struck(won));
  await db.rituals.bulkPut(rituals.map((r, order) => ({ ...r, order })));
  await db.completions.bulkPut(rituals.flatMap((r) => entries(r.id, log[r.id])));
});

export const putSettings = (values: Record<string, unknown>) =>
  db.settings.bulkPut(Object.entries(values).map(([key, value]) => ({ key, value })));

/** Every change the app can make, by name, so an unfinished one can be journalled and replayed. */
export const changes = { setKept, putRitual, setOrder, removeRitual, replaceAll, putSettings, setSigils };
export type Change = { [K in keyof typeof changes]: [K, ...Parameters<(typeof changes)[K]>] }[keyof typeof changes];
export const run = ([name, ...args]: Change) => (changes[name] as (...a: unknown[]) => PromiseLike<unknown>)(...args);

/** Safari can drop the connection of a page left in the background. */
export const reopen = async () => { db.close(); await db.open(); };
