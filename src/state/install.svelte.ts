import { keeper } from './keeper.svelte';
import { ui } from './ui.svelte';

/** Chrome, Edge and Samsung Internet hand the page a prompt it may show once. */
interface InstallPrompt extends Event { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> }

const agent = navigator.userAgent;
const touch = navigator.maxTouchPoints > 1;
/** iPads call themselves Macs. */
export const isIOS = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && touch);
const isMacSafari = !isIOS && /Macintosh/.test(agent) && /Version\/[\d.]+ Safari/.test(agent);

class Install {
  #prompt = $state.raw<InstallPrompt | null>(null);
  /** This window is the installed app. */
  readonly inside = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  /** `ask`: the browser can do it. `ios`, `mac`: only the reader can, so they are shown how. */
  way = $derived<'ask' | 'ios' | 'mac' | null>(this.inside ? null : this.#prompt ? 'ask' : isIOS ? 'ios' : isMacSafari ? 'mac' : null);

  constructor() {
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.#prompt = e as InstallPrompt; });
    addEventListener('appinstalled', () => { this.#prompt = null; ui.say('Hestia is installed.'); void keeper.protect(); });
  }
  async ask() {
    const p = this.#prompt;
    this.#prompt = null; // it works once; the browser sends another if the reader declines
    await p?.prompt().catch(() => {});
  }
}
export const install = new Install();
