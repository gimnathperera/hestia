import { previews, shared } from '../design/art/shared.gen';
import { pick } from '../design/pick';
import { court, everyCourt, type Art } from './court.svelte';
import { keeper } from './keeper.svelte';

const ART = 'hestia-art'; // the service worker reads from it
type Piece = Parameters<typeof pick>[0];

/** The file this screen uses for each piece. The limits match what Backdrop, RoseWindow and Courts ask for. */
const forScreen = (art: Art) => [
  ...Object.entries(art).map(([name, a]) => pick(a as Piece, undefined, /-guide$/.test(name) ? 1 : /^(scene|rose)-/.test(name) ? 2 : 3)),
  ...Object.values(previews).flatMap((p) => Object.entries(p).map(([name, a]) => pick(a as Piece, name === 'medallion' ? 60 : undefined))),
];
const everyFile = (...sets: object[]) => sets.flatMap((s) => Object.values(s).flatMap((a) => Object.values((a as Piece).src)));

/** Which release is running, whether it opens without a connection, and whether a newer one is waiting. */
class Edition {
  /** A newer release is on the device, waiting for the reader's word. */
  ready = $state(false);
  /** The app and all art of the court on screen are on the device. */
  whole = $state(false);
  #reg?: ServiceWorkerRegistration;
  #asked = false;
  #checked = 0;
  #stocking = 0;

  async start() {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const { serviceWorker } = navigator;
    let first = !serviceWorker.controller;
    serviceWorker.addEventListener('controllerchange', () => {
      if (this.#asked) location.reload();
      else if (!first) this.ready = true; // another window made the change; this one still runs the old release
      first = false;
    });
    try {
      const reg = (this.#reg = await serviceWorker.register('/sw.js', { updateViaCache: 'none' }));
      const watch = (w: ServiceWorker | null) => w?.addEventListener('statechange', () => { if (w.state === 'installed' && serviceWorker.controller) this.ready = true; });
      if (reg.waiting && serviceWorker.controller) this.ready = true;
      watch(reg.installing);
      reg.addEventListener('updatefound', () => watch(reg.installing));
      await serviceWorker.ready;
    } catch { return; } // private windows and full devices: the app runs as a page
    this.#checked = Date.now();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.#look(); });
    addEventListener('online', () => { this.#look(); void this.stock(); });
    setTimeout(() => void this.stock(), 2500); // the first page comes first
  }

  /** An installed app can stay open for weeks, and browsers only look for a new release when a page loads. */
  #look() {
    if (Date.now() - this.#checked < 3_600_000) return;
    this.#checked = Date.now();
    void this.#reg?.update().catch(() => {});
  }

  /** Moves to the new release. Every change is in the journal by the time it is on screen, so none can be lost. */
  async turn() {
    this.#asked = true;
    await Promise.race([keeper.flush(), new Promise((r) => setTimeout(r, 1500))]);
    if (!this.#reg?.waiting) return location.reload();
    this.#reg.waiting.postMessage('turn');
    setTimeout(() => location.reload(), 4000); // should the change of worker go unannounced
  }

  /** Brings the rest of the court's art to the device, a few files at a time, and lets go of art no release uses. */
  async stock() {
    if (!this.#reg) return;
    const mine = ++this.#stocking;
    this.whole = false;
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; // keeps only what it sees
    try {
      const cache = await caches.open(ART);
      const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
      const missing = [...new Set(forScreen(court.art))].filter((u) => !have.has(u));
      const bring = async () => { for (let u = missing.pop(); u && mine === this.#stocking; u = missing.pop()) await cache.add(new Request(u, { priority: 'low' })); };
      await Promise.all([bring(), bring(), bring()]);
      if (mine !== this.#stocking) return;
      this.whole = true;
      const used = new Set(everyFile(shared, ...Object.values(previews), ...(await everyCourt())));
      for (const u of have) if (!used.has(u)) await cache.delete(u);
    } catch { /* offline, or out of space: tried again when back online and at the next launch */ }
  }
}
export const edition = new Edition();
