import type { Day } from '../domain/dates';
import type { SigilId } from '../domain/sigils';

export interface Notice { id: number; text: string; action?: { label: string; run: () => void; /** leave the notice up after pressing */ stay?: boolean }; sticky?: boolean }

export type Ceremony = { kind: 'day' } | { kind: 'sigil'; id: SigilId };

/** Things that float above the page: the form, notices and ceremonies. */
class Ui {
  /** 'new', a ritual id, or null when closed */
  inscribing = $state<string | null>(null);
  day = $state<Day | null>(null); // the day open on Today; null means the present one
  notices = $state.raw<Notice[]>([]);
  /** Ceremonies wait their turn; the first one is on screen. */
  ceremonies = $state.raw<Ceremony[]>([]);
  /** Open sheets and dialogs. Ceremonies wait until they close. */
  sheets = $state(0);
  screenIsToday = true;
  #n = 0;

  say(text: string, action?: Notice['action'], sticky = false): number {
    const id = ++this.#n;
    this.notices = [...this.notices.filter((n) => n.sticky), ...this.notices.filter((n) => !n.sticky).slice(-1), { id, text, action, sticky }];
    if (!sticky) setTimeout(() => this.dismiss(id), action ? 8000 : 4500);
    return id;
  }
  celebrate(c: Ceremony) { this.ceremonies = [...this.ceremonies, c]; }
  endCeremony() { this.ceremonies = this.ceremonies.slice(1); }
  dismiss(id: number) { this.notices = this.notices.filter((n) => n.id !== id); }
}
export const ui = new Ui();
