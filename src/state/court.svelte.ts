import { flushSync } from 'svelte';
import type { art as crimson } from '../design/art/crimson.gen';
import { shared } from '../design/art/shared.gen';
import { air } from '../scene/air';
import { COURTS, LIGHTS, type CourtId } from '../scene/light';
import { settings } from './settings.svelte';
import { ui } from './ui.svelte';

export type Art = typeof crimson & typeof shared;

const books: Record<CourtId, () => Promise<{ art: typeof crimson }>> = {
  crimson: () => import('../design/art/crimson.gen'),
  amethyst: () => import('../design/art/amethyst.gen'),
  obsidian: () => import('../design/art/obsidian.gen'),
};
const load = async (id: CourtId): Promise<Art> => ({ ...shared, ...(await books[id]()).art });
/** Every court's own art, to tell files still in use from old ones. */
export const everyCourt = () => Promise.all(COURTS.map(async (id) => (await books[id]()).art));
export const asCourt = (v: unknown): CourtId => (COURTS.includes(v as CourtId) ? (v as CourtId) : 'crimson');

/** A copy of the choice that can be read before the book is open; index.html uses it for the very first paint. */
const KEY = 'hestia-court';
const recall = () => { try { return asCourt(localStorage.getItem(KEY)); } catch { return 'crimson'; } };
const guess = recall();
const early = load(guess);
early.catch(() => {}); // `open` reports it

class Court {
  /** The court on screen. The saved choice is `settings.court`; the two part only while new art is on its way. */
  id = $state<CourtId>(guess);
  /** Set before the first page is drawn. */
  art = $state.raw<Art>() as Art;
  light = $derived(LIGHTS[this.id]);
  /** A court that has been chosen and is still being fetched. */
  coming = $state<CourtId | null>(null);
  #turn = 0;

  /** Shows a court without ceremony: at launch, or when another tab chose it. */
  async open(id: CourtId) {
    const mine = ++this.#turn;
    this.coming = null;
    if (this.art && id === this.id) return;
    const art = await (id === guess ? early : load(id)).catch(() => (this.art ? null : load((id = 'crimson'))));
    if (art && mine === this.#turn) this.#show(id, art);
  }

  /** Fetches everything the page needs, then turns the whole hall at once. A failed fetch leaves the old court in place. */
  async choose(id: CourtId) {
    const mine = ++this.#turn;
    this.coming = null;
    if (id === this.id) return;
    this.coming = id;
    let art: Art;
    let held: HTMLImageElement[];
    try {
      art = await load(id);
      held = await Promise.all(this.#onPage(art).map(async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; }));
    } catch {
      if (mine !== this.#turn) return;
      this.coming = null;
      ui.say('That court could not be fetched. Try again when you are online.');
      return;
    }
    if (mine !== this.#turn) return;
    this.coming = null;
    const turn = async () => {
      flushSync(() => { this.#show(id, art); settings.court = id; });
      await air.shown;
      held.length = 0;
    };
    if (settings.motion === 'still' || document.hidden || !('startViewTransition' in document)) return void turn();
    document.documentElement.dataset.turn = 'court';
    const t = document.startViewTransition(turn);
    for (const p of [t.ready, t.finished]) p.catch(() => {});
  }

  /** The new court's version of every picture now in the document. */
  #onPage(next: Art) {
    const used = new Set(document.documentElement.innerHTML.match(new RegExp(`/art/${this.id}/[^"')&]+`, 'g')));
    const names = Object.keys(this.art) as (keyof Art)[];
    return names.flatMap((n) => Object.entries(this.art[n].src).flatMap(([size, url]) => (used.has(url) ? [(next[n].src as Record<string, string>)[size]] : [])));
  }

  #show(id: CourtId, art: Art) {
    this.id = id;
    this.art = art;
    document.documentElement.dataset.court = id;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--abyss').trim());
    try { localStorage.setItem(KEY, id); } catch { /* only a head start is lost */ }
  }
}
export const court = new Court();
