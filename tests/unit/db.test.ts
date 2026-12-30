import 'fake-indexeddb/auto';
import { beforeEach, expect, it } from 'vitest';
import { load, putRitual, putSettings, removeRitual, replaceAll, setKept, setOrder, setSigils } from '../../src/data/db';
import type { Log, Ritual } from '../../src/domain/rituals';
import { sample } from '../../src/state/sample';

const today = '2026-12-29';
const book = sample(today);
const ids = book.rituals.map((r) => r.id);
const days = Object.fromEntries(Object.entries(book.log).map(([id, d]) => [id, [...d]]));
const flat = (l: Log) => Object.fromEntries(Object.entries(l).filter(([, d]) => d.size).map(([id, d]) => [id, [...d].sort()]));
beforeEach(() => replaceAll(book.rituals, days));

it('gives back exactly what was written', async () => {
  const got = await load();
  expect(got.rituals).toEqual(book.rituals);
  expect(flat(got.log)).toEqual(flat(book.log));
});
it('keeps and unkeeps a day, and doing either twice changes nothing', async () => {
  for (const on of [true, true, false, false, true]) await setKept('move', today, on);
  expect((await load()).log.move.has(today)).toBe(true);
  await setKept('move', today, false);
  expect((await load()).log.move.has(today)).toBe(false);
});
it('holds its order through a deletion, an addition and a move', async () => {
  await removeRitual('read');
  const left = ids.filter((i) => i !== 'read');
  const fresh: Ritual = { ...book.rituals[0], id: 'fresh', name: 'Fresh' };
  await putRitual(fresh, [...left, 'fresh']);
  expect((await load()).rituals.map((r) => r.id)).toEqual([...left, 'fresh']);
  await setOrder(['fresh', ...left]);
  expect((await load()).rituals.map((r) => r.id)).toEqual(['fresh', ...left]);
});
it('deletes only that ritual’s days, and undo brings all of them back', async () => {
  await removeRitual('read');
  const gone = await load();
  expect(gone.log.read).toBeUndefined();
  expect(gone.log.meditate.size).toBe(book.log.meditate.size);
  await putRitual(book.rituals[1], ids, days.read);
  expect(flat((await load()).log)).toEqual(flat(book.log));
  expect((await load()).rituals.map((r) => r.id)).toEqual(ids);
});
it('does not revive a ritual another tab deleted', async () => {
  await removeRitual('read');
  await setOrder(ids);
  expect((await load()).rituals.some((r) => r.id === 'read')).toBe(false);
});
it('leaves the old book whole when a replacement fails', async () => {
  const bad = { ...book.rituals[0], id: undefined as unknown as string };
  await expect(replaceAll([bad], {})).rejects.toThrow();
  expect((await load()).rituals).toHaveLength(ids.length);
});
it('remembers settings', async () => {
  await putSettings({ weekStart: 6, begun: true });
  await putSettings({ weekStart: 0 });
  expect((await load()).settings).toMatchObject({ weekStart: 0, begun: true });
});
it('keeps a sigil on its first day, through deletions, until it is withdrawn', async () => {
  await setSigils({ week: '2026-01-07' }, true);
  await setSigils({ week: '2026-05-05', month: '2026-01-30' }, true);
  await removeRitual('meditate');
  expect((await load()).won).toEqual({ week: '2026-01-07', month: '2026-01-30' });
  await setSigils({ month: '2026-01-30' }, false);
  expect((await load()).won).toEqual({ week: '2026-01-07' });
  await replaceAll(book.rituals, days);
  expect((await load()).won).toEqual({});
});
