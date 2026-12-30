<script lang="ts">
  import { court } from '../state/court.svelte';
  import Metal from '../design/Metal.svelte';
  import { pick } from '../design/pick';
  import Icon from '../design/Icon.svelte';
  import { CATEGORIES, ruleOn, SYMBOLS, type Rule } from '../domain/rituals';
  import { book, type Draft } from '../state/book.svelte';
  import { go } from '../state/route.svelte';
  import { ui } from '../state/ui.svelte';
  import Medallion from '../ui/Medallion.svelte';
  import PlaqueButton from '../ui/PlaqueButton.svelte';
  import TextButton from '../ui/TextButton.svelte';

  let { id, dirty = $bindable(), discarding = $bindable(), onclose }: { id: string; dirty: boolean; discarding: boolean; onclose: () => void } = $props();
  // The sheet is rebuilt for each ritual, so the starting values are read once.
  // svelte-ignore state_referenced_locally
  const old = book.find(id);
  const start: Draft = old
    ? { name: old.name, note: old.note, category: old.category, symbol: old.symbol, rule: ruleOn(old, book.today) }
    : { name: '', note: '', category: 'Mind', symbol: 'sun', rule: { kind: 'daily' } };
  let name = $state(start.name);
  let note = $state(start.note);
  let category = $state(start.category);
  let symbol = $state(start.symbol);
  let kind = $state<Rule['kind']>(start.rule.kind);
  let days = $state(start.rule.kind === 'weekdays' ? [...start.rule.days] : [0, 1, 2, 3, 4]);
  let times = $state(start.rule.kind === 'weekly' ? start.rule.times : 3);
  let tried = $state(false);
  let field: HTMLInputElement;

  const rule = $derived<Rule>(kind === 'daily' ? { kind } : kind === 'weekly' ? { kind, times } : { kind, days: [...days].sort() });
  const draft = $derived<Draft>({ name: name.trim(), note: note.trim(), category, symbol, rule });
  $effect(() => { dirty = JSON.stringify(draft) !== JSON.stringify(start); });
  const noName = $derived(tried && !draft.name);
  const noDays = $derived(kind === 'weekdays' && !days.length);
  const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const TITLES = { daily: 'Every day', weekdays: 'Chosen days', weekly: 'Times a week' } as const;

  function save(e: SubmitEvent) {
    e.preventDefault();
    tried = true;
    if (!draft.name) return field.focus();
    if (noDays) return;
    if (old) book.edit(id, draft);
    else book.add(draft);
    ui.say(old ? 'Changes saved.' : `“${draft.name}” is written in your book.`);
    onclose();
  }
  function archive() {
    book.archive(id);
    ui.say(`“${old!.name}” is archived. Its history is kept.`, { label: 'Undo', run: () => book.restore(id) });
    onclose();
    go('rituals');
  }
</script>

<form onsubmit={save} novalidate>
  {#if discarding}
    <div class="ask" role="alert"><p>Leave without saving?</p><TextButton onclick={() => (discarding = false)}>Keep writing</TextButton><TextButton danger onclick={onclose}>Discard</TextButton></div>
  {/if}

  <label class="field name">
    <span>Name</span>
    <input bind:this={field} bind:value={name} maxlength="60" required placeholder="What do you vow to do?" autocomplete="off" enterkeyhint="done" aria-invalid={noName} aria-describedby={noName ? 'name-error' : undefined} />
  </label>
  {#if noName}<p class="error" id="name-error">Give the ritual a name first.</p>{/if}
  <label class="field"><span>Note <i>optional</i></span><input bind:value={note} maxlength="140" autocomplete="off" enterkeyhint="done" placeholder="A reminder of what counts" /></label>

  <fieldset>
    <legend>How often</legend>
    <div class="chips three">
      {#each ['daily', 'weekdays', 'weekly'] as const as k (k)}
        <label><input type="radio" name="kind" value={k} bind:group={kind} /><span>{TITLES[k]}<Metal size="b" k={0.7} /></span></label>
      {/each}
    </div>
    {#if kind === 'weekdays'}
      <div class="days">
        {#each WEEK as w, i (w)}<label><input type="checkbox" value={i} bind:group={days} aria-label={w} /><span style:--ring={`url("${pick(court.art.socket)}")`}>{w.slice(0, 2)}</span></label>{/each}
      </div>
      {#if noDays}<p class="error" role="alert">Choose at least one day.</p>{/if}
    {:else if kind === 'weekly'}
      <div class="stepper">
        <TextButton icon="minus" label="Fewer times" disabled={times <= 1} onclick={() => times--} />
        <output class="num" aria-live="polite"><b>{times}</b> {times === 1 ? 'time' : 'times'} a week, on any days</output>
        <TextButton icon="plus" label="More times" disabled={times >= 7} onclick={() => times++} />
      </div>
    {/if}
    {#if old && dirty}<p class="hint">A new rhythm begins today. Past days stay as they are.</p>{/if}
  </fieldset>

  <fieldset>
    <legend>Symbol</legend>
    <div class="symbols">
      {#each SYMBOLS as s (s)}
        <label><input type="radio" name="symbol" value={s} bind:group={symbol} aria-label={s} /><span><Medallion symbol={s} size={58} lit={symbol === s} /></span></label>
      {/each}
    </div>
  </fieldset>

  <fieldset>
    <legend>Category</legend>
    <div class="chips">{#each CATEGORIES as c (c)}<label><input type="radio" name="category" value={c} bind:group={category} /><span>{c}<Metal size="b" k={0.7} /></span></label>{/each}</div>
  </fieldset>

  <div class="actions">
    <PlaqueButton type="submit">{#if old}Save changes{:else}<Icon name="edit" size={20} /> Inscribe{/if}</PlaqueButton>
    {#if old && !old.archivedOn}<TextButton icon="archive" onclick={archive}>Archive</TextButton>{/if}
  </div>
</form>

<style>
  form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; padding-top: 14px; }
  .field { display: grid; gap: 2px; }
  .field > span, legend { font-weight: 700; font-size: var(--f15); color: var(--ink-soft); }
  .field i { font-weight: 400; }
  legend { margin-bottom: 8px; }
  .field input { width: 100%; min-height: 48px; padding: 6px 0; border: 0; border-radius: 0; border-bottom: 1px solid var(--gold); background: none; font-size: var(--f17); color: var(--ink); transition: border-color var(--t-small), box-shadow var(--t-small); }
  .field input::placeholder { color: var(--ink-faint); opacity: 1; }
  .field input:focus { outline: none; border-color: var(--gold-light); box-shadow: 0 1px 0 var(--gold-light), 0 14px 18px -16px rgb(var(--flame)); }
  .field input[aria-invalid='true'] { border-color: var(--danger); }
  .name input {
    font: 700 var(--f27) / 1.200 var(--title); caret-color: var(--gold-light);
    background: linear-gradient(180deg, var(--leaf-1), var(--leaf-2) 55%, #f6dca4); background-clip: text; -webkit-background-clip: text; color: transparent;
  }
  .name input:placeholder-shown { background: none; }
  .name input::placeholder { font-size: var(--f21); color: var(--ink-faint); }
  .error { margin-top: -14px; color: var(--danger); font-size: var(--f15); }
  fieldset .error { margin-top: 8px; }
  .hint { margin-top: 10px; font-size: var(--f15); color: var(--ink-soft); }

  label > input[type='radio'], label > input[type='checkbox'] { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .chips { display: flex; flex-wrap: wrap; gap: 16px 18px; padding: 8px 5px; }
  .chips.three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .chips label > span, .days span {
    position: relative; isolation: isolate; display: grid; place-items: center; min-height: 48px; min-width: 76px; box-sizing: border-box; padding: 4px 18px; border-radius: 24px;
    font-size: var(--f15); line-height: 1.150; text-align: center; cursor: pointer; transition: color var(--t-small), filter var(--t-small);
  }
  .chips label > span::before { content: ''; position: absolute; z-index: -1; inset: 4px; border-radius: 18px; background: rgb(var(--shade) / 0.7); }
  .chips span > :global(.metal) { filter: brightness(0.62) saturate(0.8); transition: filter var(--t-small); }
  .chips :checked + span > :global(.metal) { filter: brightness(1.1) drop-shadow(0 0 7px rgb(var(--glow) / 0.4)); }
  .chips.three { gap: 14px; }
  .chips.three label > span { padding-inline: 7px; }
  @media (max-width: 360px) { .chips.three label > span { min-height: 66px; } }
  .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); margin: 14px -6px 0; }
  .days span { min-width: 0; padding: 0; }
  .days span::before { content: ''; position: absolute; z-index: -1; inset: 50% auto auto 50%; width: 54px; height: 54px; translate: -50% -50%; background: radial-gradient(circle, var(--cloth-5) 34%, transparent 36%), var(--ring) center / 100% 100%; filter: brightness(0.62) saturate(0.8); transition: filter var(--t-small); }
  .days :checked + span::before { background-image: radial-gradient(circle, var(--glass) 8%, var(--glass-deep) 34%, transparent 36%), var(--ring); filter: brightness(1.1); }
  .chips :checked + span, .days :checked + span { color: var(--on-glass); font-weight: 700; }
  .chips :checked + span::before { background: radial-gradient(90% 40% at 50% 8%, rgb(var(--sheen) / 0.3), transparent), linear-gradient(var(--glass), var(--glass-deep)); }
  label > input:focus-visible + span { outline: 2px solid var(--gold-light); outline-offset: 3px; }
  .stepper { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; }
  output b { font: 500 var(--f36) / 1 var(--gothic); color: var(--gold-light); margin-right: 4px; }

  .symbols { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px 0; justify-items: center; }
  .symbols span { position: relative; display: grid; place-items: center; width: 60px; height: 60px; border-radius: 50%; cursor: pointer; transition: scale var(--t-small) var(--stamp); }
  .symbols :checked + span { scale: 1.100; filter: drop-shadow(0 0 9px rgb(var(--flame) / 0.750)); }
  .symbols span::after { content: ''; position: absolute; bottom: -7px; width: 7px; height: 7px; rotate: 45deg; background: var(--gold-light); scale: 0; transition: scale var(--t-small); }
  .symbols :checked + span::after { scale: 1; }
  @media (hover: hover) { .symbols span:hover :global(img) { filter: none; } .chips label:hover > span, .days label:hover span { color: var(--gold-light); } .chips label:hover :global(.metal) { filter: none; } }

  .actions > :global(*) { pointer-events: auto; }
  .actions { pointer-events: none; position: sticky; bottom: 0; z-index: 2; margin: 0 -14px calc(-16px - env(safe-area-inset-bottom)); padding: 4px 14px calc(6px + env(safe-area-inset-bottom)); display: flex; align-items: center; justify-content: center; gap: 12px; background: linear-gradient(transparent, var(--cloth-4) 26%); }
  .ask { display: flex; flex-wrap: wrap; align-items: center; padding: 4px 6px 4px 14px; border-radius: 10px; background: var(--cloth-1); box-shadow: inset 0 0 0 1px var(--gold); }
  .ask p { flex: 1 1 150px; }
</style>
