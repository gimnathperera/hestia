<script lang="ts">
  import { say, type Day } from '../domain/dates';
  import { moon } from '../domain/moon';
  import { isDue, sayRule, ruleOn } from '../domain/rituals';
  import { hear } from '../sound/hear';
  import { book } from '../state/book.svelte';
  import { go } from '../state/route.svelte';
  import { buzz } from '../state/settings.svelte';
  import { ui } from '../state/ui.svelte';
  import Medallion from './Medallion.svelte';
  import MoonPhase from './MoonPhase.svelte';
  import PlaqueButton from './PlaqueButton.svelte';
  import SealButton from './SealButton.svelte';
  let { day }: { day: Day } = $props();
  function press(id: string) {
    const { kept, struck } = book.toggle(id, day);
    buzz(10);
    hear(kept ? 'seal' : 'unseal');
    for (const s of struck) ui.celebrate({ kind: 'sigil', id: s });
  }
  const list = $derived(book.rituals.filter((r) => isDue(r, day)));
  const s = $derived(book.score(day));
  const m = $derived(moon(day));
  const ahead = $derived(day > book.today);
</script>

<div class="top">
  <MoonPhase phase={m.phase} size={56} />
  <div>
    <p><b>{m.name}</b> <span class="soft num">· {Math.round(m.lit * 100)}% lit</span></p>
    <p class="soft num" aria-live="polite">{ahead ? 'Still to come' : s.total ? `${s.done} of ${s.total} kept` : 'Nothing was asked of this day'}</p>
  </div>
</div>
<ul>
  {#each list as r (r.id)}
    <li>
      <Medallion symbol={r.symbol} size={48} lit={book.isKept(r.id, day)} />
      <span><strong>{r.name}</strong><small class="soft">{sayRule(ruleOn(r, day))}</small></span>
      {#if !ahead}<SealButton kept={book.isKept(r.id, day)} label="{r.name}, kept" onpress={() => press(r.id)} />{/if}
    </li>
  {:else}
    <li class="soft">No rituals had begun by this day.</li>
  {/each}
</ul>
<div class="foot"><PlaqueButton dark onclick={() => { ui.day = day === book.today ? null : day; go('today'); }}>Open {day === book.today ? 'today' : say(day, { day: 'numeric', month: 'long' })}</PlaqueButton></div>

<style>
  .top { display: flex; align-items: center; gap: 16px; padding: 14px 0; }
  li { display: flex; align-items: center; gap: 12px; min-height: 68px; border-top: 1px solid var(--hair); }
  li span { flex: 1; min-width: 0; display: grid; }
  strong { font: 700 var(--f21) / 1.1 var(--title); }
  small { font-size: var(--f13); }
  .foot { display: grid; justify-items: center; margin-top: 12px; }
</style>
