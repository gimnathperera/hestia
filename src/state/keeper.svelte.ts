import { load, reopen, run, type Change, type Contents } from '../data/db';
import { ui } from './ui.svelte';

const JOURNAL = 'rituals-unsaved-';

/**
 * Writes the book to the device, in order, behind the interface. The page
 * changes first and never waits. Each change is noted in a journal at once,
 * because a browser abandons database work when the page closes; the next launch
 * finishes whatever is still in it.
 */
class Keeper {
  /** `off`: the user chose to go on without storage. `sample`: the design-review book. */
  mode = $state<'on' | 'failed' | 'off' | 'sample'>('on');
  /** Whether the browser has promised not to clear the book by itself. */
  safe = $state(false);
  onload: (c: Contents) => void = () => {};
  #ops: Change[] = [];
  #journal = JOURNAL + crypto.randomUUID();
  #busy = false;
  #stale = false;
  #count = 0;
  #notice = 0;
  #peers = new BroadcastChannel('rituals');

  constructor() {
    this.#peers.onmessage = () => void this.refresh();
    const back = () => { if (!document.hidden) void this.flush().then(() => this.refresh()); };
    document.addEventListener('visibilitychange', back);
    addEventListener('pageshow', (e) => { if (e.persisted) back(); });
    addEventListener('beforeunload', (e) => { if (this.#notice) e.preventDefault(); });
    void navigator.storage?.persisted?.().then((s) => (this.safe = s), () => {});
  }

  #note() {
    try {
      if (this.#ops.length) localStorage.setItem(this.#journal, JSON.stringify(this.#ops));
      else localStorage.removeItem(this.#journal);
    } catch { /* the database remains the way through */ }
  }

  /** Finishes what a closed page left behind, before the book is read. */
  async recover() {
    let keys: string[] = [];
    try { keys = Object.keys(localStorage).filter((k) => k.startsWith(JOURNAL)); } catch { return; }
    if (!keys.length) return;
    for (const k of keys) try { this.#ops.push(...(JSON.parse(localStorage.getItem(k)!) as Change[])); } catch { /* unreadable */ }
    this.#note();
    for (const k of keys) localStorage.removeItem(k);
    await this.flush();
  }

  keep(...change: Change) {
    if (this.mode !== 'on') return;
    this.#ops.push(change);
    this.#note();
    this.#count++;
    void this.flush();
  }

  async flush(): Promise<void> {
    if (this.#busy || !this.#ops.length) return;
    this.#busy = true;
    try {
      while (this.#ops.length) {
        try { await run(this.#ops[0]); } catch { await reopen(); await run(this.#ops[0]); }
        this.#ops.shift();
        this.#note();
      }
      this.#peers.postMessage('changed');
      if (this.#notice) { ui.dismiss(this.#notice); this.#notice = 0; this.#stale = true; ui.say('Everything is saved again.'); }
    } catch {
      if (!ui.notices.some((n) => n.id === this.#notice)) this.#notice = ui.say('Your last changes are not saved yet. This device may be out of space.', { label: 'Try again', run: () => void this.flush(), stay: true }, true);
    } finally { this.#busy = false; }
    if (this.#stale) await this.refresh();
  }

  /** Picks up what another tab wrote, unless this one is ahead. */
  async refresh(): Promise<void> {
    if (this.mode !== 'on') return;
    this.#stale = this.#ops.length > 0;
    if (this.#stale) return;
    const at = this.#count;
    const found = await load().catch(() => null);
    if (at === this.#count) { if (found) this.onload(found); } else this.#stale = true;
  }

  /** Asked once there is something worth protecting. */
  async protect() {
    if (this.mode === 'on') this.safe = (await navigator.storage?.persist?.().catch(() => false)) ?? false;
  }
}
export const keeper = new Keeper();
