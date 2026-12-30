<script lang="ts">
  import { say, shift, weekOf } from '../domain/dates';
  import { isDue, kept, ruleOn, sayRule, streak } from '../domain/rituals';
  import { book } from '../state/book.svelte';
  import { route } from '../state/route.svelte';
  import { settings } from '../state/settings.svelte';
  import { ui } from '../state/ui.svelte';
  import LiveMedallion from '../ui/LiveMedallion.svelte';
  import PlaqueButton from '../ui/PlaqueButton.svelte';
  import Rule from '../ui/Rule.svelte';

  const r = $derived(book.find(route.arg));
  const s = $derived(r ? streak(r, book.log, book.today) : null);
  const WEEKS = 13;
  const start = $derived(shift(weekOf(book.today, settings.weekStart)[0], -7 * (WEEKS - 1)));
  const cells = $derived(r ? Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = shift(start, i);
    const on = kept(book.log, r).has(d);
    const weekly = ruleOn(r, d).kind === 'weekly';
    return { d, state: d > book.today ? 'ahead' : on ? 'on' : isDue(r, d) && !weekly && d < book.today ? 'off' : 'free' };
  }) : []);
  const last = $derived(cells.filter((c) => c.state === 'on').length);
  const all = $derived(r ? kept(book.log, r).size : 0);
  const NAMES = { on: 'Kept', off: 'Missed', free: 'Not asked', ahead: 'Still to come' } as const;
  let tip = $state<(typeof cells)[number] | null>(null);
</script>

<svelte:head><title>{r?.name ?? 'Ritual'} · Hestia</title></svelte:head>
<a class="up" href="#/rituals">Your rituals</a>
{#if r && s}
  <div class="spread">
    <section class="who">
      <LiveMedallion symbol={r.symbol} />
      <h1>{r.name}</h1>
      {#if r.note}<p class="soft">{r.note}</p>{/if}
      <p class="small">{sayRule(ruleOn(r, book.today))} · {r.category}</p>
      <PlaqueButton onclick={() => (ui.inscribing = r.id)}>Edit ritual</PlaqueButton>
    </section>
    <section>
      <Rule />
      <dl>
        <div><dt>{s.unit === 'week' ? 'Weeks' : 'Days'} running</dt><dd class="num">{s.current}</dd></div>
        <div><dt>Longest run</dt><dd class="num">{s.best}</dd></div>
        <div><dt>Times kept</dt><dd class="num">{all}</dd></div>
      </dl>
      <h2>The last 13 weeks</h2>
      <p class="soft small num" aria-live="polite">{tip ? `${say(tip.d, { weekday: 'long', day: 'numeric', month: 'long' })}: ${NAMES[tip.state as keyof typeof NAMES].toLowerCase()}` : `Kept on ${last} days`}</p>
      <div class="map" role="img" aria-label="Kept on {last} of the last {WEEKS * 7} days">
        {#each cells as c (c.d)}<i class={c.state} role="presentation" onpointerenter={() => (tip = c)} onpointerleave={() => (tip = null)}></i>{/each}
      </div>
      <p class="key soft"><i class="on"></i> Kept <i class="off"></i> Missed <i class="free"></i> Not asked</p>
      <p class="soft small since">In your book since {say(r.createdOn, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
    </section>
  </div>
{:else}
  <h1>This page is missing</h1><p class="soft">The ritual may have been deleted.</p>
{/if}

<style>
  .up { display: inline-flex; align-items: center; min-height: 48px; }
  .who { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; text-align: center; gap: 8px; margin-bottom: 22px; }
  .who :global(button) { margin-top: 6px; }
  dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); text-align: center; margin: 10px 0 26px; }
  dl div { display: flex; flex-direction: column-reverse; align-items: center; }
  dl div + div { border-left: 1px solid var(--hair); }
  dt { font-size: var(--f13); color: var(--ink-soft); }
  dd { margin: 0; font: 500 min(var(--f52), 14vw) / 1 var(--gothic); color: var(--gold-light); }
  .map { display: grid; grid-template-rows: repeat(7, 1fr); grid-auto-flow: column; grid-auto-columns: 1fr; gap: 3px; margin-top: 12px; }
  .map i { aspect-ratio: 1; }
  i { border-radius: 3px; }
  .on { background: linear-gradient(135deg, var(--glass-bright), var(--glass-lit) 45%, var(--glass)); box-shadow: inset 0 0 0 1px rgb(var(--sheen) / 0.500); }
  .off { background: var(--glass-dark); box-shadow: inset 0 0 0 1px var(--glass-rim); }
  .free { box-shadow: inset 0 0 0 1px rgb(var(--gild) / 0.200); }
  .ahead { opacity: 0; }
  .key { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; font-size: var(--f13); }
  .key i { width: 14px; height: 14px; }
  .key i:not(:first-child) { margin-left: 10px; }
  .since { margin-top: 20px; }
  @media (min-width: 1100px) { .spread { display: grid; grid-template-columns: 1fr 1.300fr; gap: 64px; align-items: start; margin-top: 24px; } }
</style>
