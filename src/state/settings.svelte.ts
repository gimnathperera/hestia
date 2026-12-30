import { prefersReducedMotion } from 'svelte/motion';
import type { Day } from '../domain/dates';
import { COURTS, type CourtId } from '../scene/light';
import { keeper } from './keeper.svelte';

export type Motion = 'full' | 'gentle' | 'still';
const MOTIONS: unknown[] = ['full', 'gentle', 'still'];
const day = (v: unknown) => (typeof v === 'string' ? v : null);

class Settings {
  /** null follows the device's reduced-motion setting */
  choice = $state<Motion | null>(null);
  /** The metal, glass and light of the book. `state/court` puts it on screen. */
  court = $state<CourtId>('crimson');
  haptics = $state(true);
  sound = $state(false);
  /** Light and depth follow the phone. Off until asked for: iPhones need permission. */
  tilt = $state(false);
  weekStart = $state<0 | 6>(0);
  south = $state(false);
  /** The welcome is behind us, even if the book is empty. */
  begun = $state(false);
  /** The last day whose full window was celebrated: once per day. */
  honoured = $state<Day | null>(null);
  /** The last backup, and the last time one was suggested. */
  backedUp = $state<Day | null>(null);
  reminded = $state<Day | null>(null);
  motion = $derived<Motion>(this.choice ?? (prefersReducedMotion.current ? 'still' : 'full'));
  #saved = '';

  constructor() {
    $effect.root(() => {
      $effect(() => {
        const now = this.#values();
        const text = JSON.stringify(now);
        if (this.#saved && text !== this.#saved) keeper.keep('putSettings', now);
        this.#saved = text;
      });
    });
  }

  #values() {
    const { choice, court, haptics, sound, tilt, weekStart, south, begun, honoured, backedUp, reminded } = this;
    return { choice, court, haptics, sound, tilt, weekStart, south, begun, honoured, backedUp, reminded };
  }

  open(s: Record<string, unknown>) {
    this.choice = MOTIONS.includes(s.choice) ? (s.choice as Motion) : null;
    this.court = COURTS.includes(s.court as CourtId) ? (s.court as CourtId) : 'crimson';
    this.haptics = s.haptics !== false;
    this.sound = s.sound === true;
    this.tilt = s.tilt === true;
    this.weekStart = s.weekStart === 6 ? 6 : 0;
    this.south = s.south === true;
    this.begun = s.begun === true;
    this.honoured = day(s.honoured);
    this.backedUp = day(s.backedUp);
    this.reminded = day(s.reminded);
    this.#saved = JSON.stringify(this.#values()); // what is on the device needs no writing
  }
}
export const settings = new Settings();

export const buzz = (ms: number | number[]) => { if (settings.haptics) navigator.vibrate?.(ms); };
