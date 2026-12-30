<script lang="ts">
  import { previews } from '../design/art/shared.gen';
  import Metal from '../design/Metal.svelte';
  import { pick } from '../design/pick';
  import { court } from '../state/court.svelte';
  /** Each card is cut from its own court's metal. */
  const CARDS = [
    { id: 'crimson', name: 'Crimson Court', about: 'Candlelit cathedral, antique gold, ruby glass' },
    { id: 'amethyst', name: 'Amethyst Crown', about: 'Moonlit chapel, champagne gold, violet glass' },
    { id: 'obsidian', name: 'Obsidian Gold', about: 'Black marble, burnished gold, amber glass' },
  ] as const;
  const chosen = $derived(court.coming ?? court.id);
</script>

<fieldset>
  <legend class="unseen">Court</legend>
  {#each CARDS as c (c.id)}
    {const p = $derived(previews[c.id])}
    <label data-court={c.id} class={{ coming: court.coming === c.id }}>
      <Metal size="s" crest="top" art={p} />
      <input type="radio" name="court" value={c.id} checked={chosen === c.id} onchange={() => court.choose(c.id)} />
      <img src={pick(p.medallion, 60)} width="60" height="60" alt="" decoding="async" />
      <span><strong>{c.name}</strong><small>{c.about}</small></span>
    </label>
  {/each}
</fieldset>
<p class="unseen" role="status">{court.coming ? 'Preparing the court' : ''}</p>

<style>
  fieldset { display: grid; gap: 24px; padding: 14px 0 6px; }
  label { position: relative; display: flex; align-items: center; gap: 14px; isolation: isolate; min-height: 96px; padding: 22px 26px 18px 12px; box-sizing: border-box; border-radius: 40px; text-align: left; cursor: pointer; }
  label::before { content: ''; position: absolute; z-index: -1; inset: 7px; border-radius: 33px; background: radial-gradient(90% 160% at 0 50%, rgb(var(--tint) / 0.34), transparent 70%), rgb(var(--shade) / 0.86); transition: background-color var(--t-small); }
  label > :global(.metal) { transition: filter var(--t-small); }
  label:not(:has(:checked)) > :global(.metal) { filter: brightness(0.72) drop-shadow(0 2px 3px rgb(0 0 0 / 0.6)); }
  label:has(:checked) { box-shadow: 0 0 30px rgb(var(--glow) / 0.34); }
  label:has(:checked)::before { background: radial-gradient(90% 160% at 0 50%, rgb(var(--tint) / 0.75), transparent 80%), rgb(var(--shade) / 0.86); }
  label:has(:focus-visible) { outline: 2px solid var(--gold-light); outline-offset: 3px; }
  @media (hover: hover) { label:hover > :global(.metal) { filter: brightness(1.08) drop-shadow(0 2px 3px rgb(0 0 0 / 0.6)); } }
  .coming { animation: wait 1.2s infinite ease-in-out; }
  @keyframes wait { 50% { opacity: 0.7; } }
  input { position: absolute; opacity: 0; }
  img { flex: none; }
  span { display: grid; }
  strong { font: 700 var(--f21) / 1.15 var(--title); color: var(--gold-light); }
  small { font-size: var(--f15); line-height: 1.3; color: var(--ink-soft); }
</style>
