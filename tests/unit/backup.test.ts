import { expect, it } from 'vitest';
import { read, write } from '../../src/domain/backup';
import { sample } from '../../src/state/sample';

const today = '2026-12-29';
it('reads a backup from the first version without losing a day', () => {
  const old = { habits: [
    { id: 'a', name: 'Read', detail: '20 pages', category: 'Mind', icon: '✒', created: '2026-12-10' },
    { id: 'b', name: 'Walk', detail: '', category: 'Nonsense', icon: '?', created: 'bad' },
  ], logs: { '2026-12-08': ['a'], '2026-12-11': ['a', 'b', 'ghost'], nope: ['a'] } };
  const b = read(JSON.stringify(old), today);
  expect(b.from).toBe('first version');
  expect(b.rituals[0]).toMatchObject({ symbol: 'quill', note: '20 pages', createdOn: '2026-12-08' });
  expect(b.rituals[1]).toMatchObject({ symbol: 'star', category: 'Daily life', createdOn: '2026-12-11' });
  expect([...b.log.a]).toEqual(['2026-12-08', '2026-12-11']);
});
it('round-trips its own format', () => {
  const s = sample(today);
  const b = read(write(s.rituals, s.log, { week: '2026-10-01' }), today);
  expect(b.won).toEqual({ week: '2026-10-01' });
  expect(b.rituals).toEqual(s.rituals);
  for (const r of s.rituals) expect([...b.log[r.id]].sort()).toEqual([...s.log[r.id]].sort());
});
it.each(['', '[]', '{"habits":[]}', '{"rituals":"x"}', '<html>'])('refuses %j with a readable message', (s) => {
  expect(() => read(s, today)).toThrow(/backup/);
});
it('drops sigils it does not know, or dated ahead', () => {
  const s = sample(today);
  const text = JSON.stringify({ ...JSON.parse(write(s.rituals, s.log)), sigils: { week: '2999-01-01', crown: '2026-01-01', month: 7 } });
  expect(read(text, today).won).toEqual({});
});
