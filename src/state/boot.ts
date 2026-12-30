import { load, type Contents } from '../data/db';
import { book } from './book.svelte';
import { asCourt, court } from './court.svelte';
import { keeper } from './keeper.svelte';
import { settings } from './settings.svelte';

const apply = (c: Contents) => { settings.open(c.settings); book.open(c.rituals, c.log, c.won); };
const late = (ms: number) => new Promise<never>((_, no) => setTimeout(() => no(new Error('slow')), ms));

/** Opens the book before the first page is drawn, so nothing flickers or guesses. */
export async function boot() {
  const asked = new URLSearchParams(location.search);
  if (import.meta.env.DEV && asked.has('sample')) {
    keeper.mode = 'sample';
    const { sample } = await import('./sample');
    apply({ ...sample(book.today), won: {}, settings: { begun: true, court: asCourt(asked.get('court')) } });
    return court.open(settings.court);
  }
  keeper.onload = (c) => { apply(c); void court.open(settings.court); };
  try { apply(await Promise.race([keeper.recover().then(load), late(8000)])); } catch { keeper.mode = 'failed'; }
  await court.open(settings.court);
}
