import { write } from '../domain/backup';
import { daysBetween } from '../domain/dates';
import { book } from './book.svelte';
import { install, isIOS } from './install.svelte';
import { keeper } from './keeper.svelte';
import { settings } from './settings.svelte';
import { ui } from './ui.svelte';

export async function saveCopy() {
  const file = new File([write(book.rituals, book.log, book.won)], `hestia-${book.today}.json`, { type: 'application/json' });
  // an app on the iPhone home screen has no downloads; its share sheet offers "Save to Files"
  if (isIOS && install.inside && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) { if ((e as Error).name !== 'AbortError') ui.say('The backup could not be saved. Try again.'); return; }
    settings.backedUp = book.today;
    ui.say('Your backup is made. Keep it somewhere safe.');
    return;
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  settings.backedUp = book.today;
  ui.say('Your backup is in Downloads. Keep it somewhere safe.');
}

const EVERY = 30;
/** One quiet suggestion a month, counted from the last backup or the last reminder. */
export function suggestCopy() {
  if (keeper.mode !== 'on' || !book.rituals.length) return;
  const began = book.rituals.reduce((a, r) => (r.createdOn < a ? r.createdOn : a), book.today);
  const last = [began, settings.backedUp ?? '', settings.reminded ?? ''].sort().at(-1)!;
  if (daysBetween(last, book.today) < EVERY) return;
  settings.reminded = book.today;
  ui.say('Your book lives only on this device. Save a copy?', { label: 'Save a backup', run: saveCopy }, true);
}
