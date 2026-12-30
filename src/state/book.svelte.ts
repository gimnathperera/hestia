import { dayKey, shift, type Day } from '../domain/dates';
import { counts, dayScore, isDue, kept, ruleOn, type Category, type Log, type Ritual, type Rule, type SymbolName } from '../domain/rituals';
import { earned, earnedOn, type SigilId, type Won } from '../domain/sigils';
import { keeper } from './keeper.svelte';

export interface Draft { name: string; note: string; category: Category; symbol: SymbolName; rule: Rule }

/** Everything the user has written. The page reads this copy; `keeper` writes each change to the device. */
class Book {
  rituals = $state.raw<Ritual[]>([]);
  log = $state.raw<Log>({});
  /** Sigils already struck. They outlive the rituals that earned them. */
  won = $state.raw<Won>({});
  today = $state<Day>(dayKey(new Date()));

  active = $derived(this.rituals.filter((r) => !r.archivedOn));
  archived = $derived(this.rituals.filter((r) => r.archivedOn));

  #settled = false;

  constructor() {
    const check = () => { const d = dayKey(new Date()); if (d !== this.today) this.today = d; };
    setInterval(check, 20_000);
    document.addEventListener('visibilitychange', check);
  }

  /** Takes what is on the device. Leaves the page alone when nothing differs. */
  open(rituals: Ritual[], log: Log, won: Won) {
    this.won = won;
    this.#settled = false;
    const flat = (r: Ritual[], l: Log) => JSON.stringify([r, r.map((x) => [...kept(l, x)].sort())]);
    if (flat(rituals, log) === flat(this.rituals, this.log)) return;
    this.rituals = rituals;
    this.log = log;
  }

  find = (id: string) => this.rituals.find((r) => r.id === id);
  isKept = (id: string, day: Day) => this.log[id]?.has(day) ?? false;
  score = (day: Day) => dayScore(this.rituals, this.log, day);
  /** Rituals that make up the day, in list order: one petal each. */
  vows = (day: Day) => this.rituals.filter((r) => counts(r, day, this.log));
  /** Weekly rituals that could be kept but do not have to be today. */
  optional = (day: Day) => this.rituals.filter((r) => isDue(r, day) && !counts(r, day, this.log));

  /** Writes down sigils earned before they were recorded, each on the day it was first true. */
  settle() {
    if (this.#settled) return;
    this.#settled = true;
    const found = [...earned(this.rituals, this.log, this.today)].filter((id) => !this.won[id]);
    if (found.length) this.#strike(Object.fromEntries(found.map((id) => [id, earnedOn(id, this.rituals, this.log, this.today)])));
  }

  /** Keeps or releases a ritual, and says which sigils that struck. */
  toggle(id: string, day: Day): { kept: boolean; struck: SigilId[] } {
    this.settle();
    const days = new Set(this.log[id]);
    const now = !days.delete(day);
    if (now) days.add(day);
    this.log = { ...this.log, [id]: days };
    keeper.keep('setKept', id, day, now);
    const has = earned(this.rituals, this.log, this.today);
    if (now) {
      const struck = [...has].filter((s) => !this.won[s]);
      if (struck.length) this.#strike(Object.fromEntries(struck.map((s) => [s, this.today])));
      return { kept: true, struck };
    }
    // a slip of the finger, undone the same day, leaves no sigil behind
    const slipped = Object.fromEntries(Object.entries(this.won).filter(([s, d]) => d === this.today && !has.has(s as SigilId))) as Won;
    if (Object.keys(slipped).length) {
      this.won = Object.fromEntries(Object.entries(this.won).filter(([s]) => !(s in slipped)));
      keeper.keep('setSigils', slipped, false);
    }
    return { kept: false, struck: [] };
  }

  #strike(won: Won) {
    this.won = { ...this.won, ...won };
    keeper.keep('setSigils', won, true);
  }

  add(d: Draft): string {
    const id = crypto.randomUUID();
    const { rule, ...rest } = d;
    this.rituals = [...this.rituals, { id, ...rest, createdOn: this.today, schedules: [{ from: this.today, rule }] }];
    this.#keep(id);
    return id;
  }

  edit(id: string, d: Draft) {
    const { rule, ...rest } = d;
    this.#patch(id, (r) => {
      const same = JSON.stringify(ruleOn(r, this.today)) === JSON.stringify(rule);
      const past = r.schedules.filter((s) => s.from < this.today);
      return { ...r, ...rest, schedules: same ? r.schedules : [...past, { from: past.length ? this.today : r.createdOn, rule }] };
    });
  }

  archive(id: string) {
    // kept today: rest from tomorrow, so today's light stays
    this.#patch(id, (r) => ({ ...r, archivedOn: kept(this.log, r).has(this.today) ? shift(this.today, 1) : this.today }));
  }
  /** The days spent archived become a rest: nothing was asked, so nothing was missed. */
  restore(id: string) {
    this.#patch(id, ({ archivedOn, ...r }) => (archivedOn && archivedOn < this.today ? { ...r, rests: [...(r.rests ?? []), { from: archivedOn, to: this.today }] } : r));
  }

  /** Deletes for good and hands back a way to undo it. */
  remove(id: string): () => void {
    this.settle();
    const at = this.rituals.findIndex((r) => r.id === id);
    const ritual = this.rituals[at];
    const { [id]: days, ...log } = this.log;
    this.rituals = this.rituals.toSpliced(at, 1);
    this.log = log;
    keeper.keep('removeRitual', id);
    return () => {
      this.rituals = this.rituals.toSpliced(at, 0, ritual);
      if (days) this.log = { ...this.log, [id]: days };
      this.#keep(id, days);
    };
  }

  /** Move among the active rituals. */
  place(id: string, to: number) {
    const list = this.active;
    const from = list.findIndex((r) => r.id === id);
    if (from < 0 || to < 0 || to >= list.length || from === to) return;
    const next = list.toSpliced(from, 1).toSpliced(to, 0, list[from]);
    this.rituals = [...next, ...this.archived];
    keeper.keep('setOrder', this.#ids());
  }

  /** Swaps the whole book and hands back a way to undo it. */
  replace(rituals: Ritual[], log: Log, won: Won = {}): () => void {
    const before = [this.rituals, this.log, this.won] as const;
    this.won = won;
    this.#settled = false;
    this.rituals = rituals;
    this.log = log;
    keeper.keep('replaceAll', rituals, Object.fromEntries(Object.entries(log).map(([id, d]) => [id, [...d]])), won);
    this.settle();
    return () => this.replace(...before);
  }

  #ids = () => this.rituals.map((r) => r.id);
  #keep(id: string, days?: Iterable<Day>) {
    const r = this.find(id);
    if (r) keeper.keep('putRitual', r, this.#ids(), days && [...days]);
  }

  #patch(id: string, fn: (r: Ritual) => Ritual) {
    this.rituals = this.rituals.map((r) => (r.id === id ? fn(r) : r));
    this.#keep(id);
  }
}
export const book = new Book();
