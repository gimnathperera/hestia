import { settings } from '../state/settings.svelte';
import type { Cue } from './instrument';

let ready: typeof import('./instrument') | undefined;
/** Fetched only once sound is wanted. */
export const tune = async () => (ready ??= await import('./instrument'));

/** Plays a cue if the reader has asked for sound. `i` picks the note of a petal. */
export function hear(cue: Cue, i = 0) {
  if (!settings.sound || document.hidden) return;
  if (ready) ready.play(cue, i); // at once: phones only allow sound inside the press itself
  else void tune().then((m) => m.play(cue, i), () => {});
}
