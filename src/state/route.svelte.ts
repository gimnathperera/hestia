import { flushSync, tick } from 'svelte';
import { air } from '../scene/air';
import { hear } from '../sound/hear';
import { settings } from './settings.svelte';

export const SCREENS = ['today', 'calendar', 'history', 'rituals', 'reliquary', 'ritual', 'settings'] as const;
/** The order of the chapters, so a page turns the right way. */
const ORDER: Record<Screen, number> = { today: 0, calendar: 1, history: 2, reliquary: 3, rituals: 4, ritual: 5, settings: 6 };
export type Screen = (typeof SCREENS)[number];

const read = () => {
  const [name = '', ...rest] = location.hash.replace(/^#\/?/, '').split('/');
  const screen = (SCREENS as readonly string[]).includes(name) ? (name as Screen) : 'today';
  return { screen, arg: decodeURIComponent(rest.join('/')) };
};

class Route {
  #at = $state.raw(read());
  screen = $derived(this.#at.screen);
  arg = $derived(this.#at.arg);
  constructor() {
    addEventListener('hashchange', () => {
      const next = read();
      const turn = () => { flushSync(() => { this.#at = next; }); scrollTo(0, 0); };
      const animated = settings.motion !== 'still' && next.screen !== this.screen && !document.hidden && 'startViewTransition' in document;
      if (next.screen !== this.screen) {
        const way = ORDER[next.screen] < ORDER[this.screen] ? 'back' : 'on';
        document.documentElement.dataset.turn = way;
        air.nave?.gust(way === 'on' ? -1 : 1);
        hear('turn');
      }
      if (animated) {
        // a resize or a second tap may cut the turn short; the page itself still changes
        const t = document.startViewTransition(turn);
        for (const p of [t.ready, t.finished]) p.catch(() => {});
      }
      else turn();
      void tick().then(() => document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true }));
    });
  }
}
export const route = new Route();
export const go = (path: string) => { location.hash = `/${path}`; };
