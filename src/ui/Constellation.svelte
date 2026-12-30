<script lang="ts">
  import { say, type Day } from '../domain/dates';
  export interface Star { from: Day; to: Day; done: number; total: number }
  /** One star per day (or week): higher and brighter means more was kept. */
  let { stars }: { stars: Star[] } = $props();
  let w = $state(340);
  const H = 210;
  const pad = { l: 40, r: 12, t: 16, b: 30 };
  const x = (i: number) => pad.l + (stars.length < 2 ? 0 : (i / (stars.length - 1)) * (w - pad.l - pad.r));
  const y = (r: number) => pad.t + (1 - r) * (H - pad.t - pad.b);
  const ratio = (s: Star) => (s.total ? s.done / s.total : 0);
  const joined = $derived(stars.map((s, i) => i > 0 && ratio(s) > 0 && ratio(stars[i - 1]) > 0));
  const small = $derived(stars.length > 60 ? 0.62 : 1);
  let at = $state<number | null>(null);
  const cur = $derived(at === null ? null : stars[Math.min(at, stars.length - 1)]);
  const label = (s: Star) => (s.from === s.to ? say(s.from, { weekday: 'short', day: 'numeric', month: 'short' }) : `${say(s.from, { day: 'numeric', month: 'short' })} – ${say(s.to, { day: 'numeric', month: 'short' })}`);
  const find = (e: PointerEvent) => {
    const b = (e.currentTarget as Element).getBoundingClientRect();
    at = Math.max(0, Math.min(stars.length - 1, Math.round(((e.clientX - b.left - pad.l) / (w - pad.l - pad.r)) * (stars.length - 1))));
  };
  function key(e: KeyboardEvent) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    at = Math.max(0, Math.min(stars.length - 1, (at ?? stars.length - 1 - by) + by));
  }
  const star = (r: number) => `M0 ${-r}Q${r * 0.16} ${-r * 0.16} ${r} 0Q${r * 0.16} ${r * 0.16} 0 ${r}Q${-r * 0.16} ${r * 0.16} ${-r} 0Q${-r * 0.16} ${-r * 0.16} 0 ${-r}Z`;
</script>

<div class="sky" bind:clientWidth={w}>
  <!-- A slider role lets the arrow keys walk the days -->
  <svg width={w} height={H} role="slider" tabindex="0" aria-label="Completion over time" aria-valuemin="0" aria-valuemax={stars.length - 1} aria-valuenow={at ?? stars.length - 1}
    aria-valuetext={((s) => `${label(s)}: ${s.done} of ${s.total} kept`)(cur ?? stars[stars.length - 1])} onkeydown={key} onpointermove={find} onpointerdown={find} onpointerleave={() => (at = null)} onblur={() => (at = null)}>
    {#each [0, 0.5, 1] as g (g)}
      <line class="grid" x1={pad.l} x2={w - pad.r} y1={y(g)} y2={y(g)} /><text x={pad.l - 8} y={y(g) + 4} text-anchor="end">{g * 100}%</text>
    {/each}
    <text x={pad.l} y={H - 6}>{say(stars[0].from, { day: 'numeric', month: 'short' })}</text>
    <text x={w - pad.r} y={H - 6} text-anchor="end">{say(stars[stars.length - 1].to, { day: 'numeric', month: 'short' })}</text>
    {#key stars.length}
      {#each stars as s, i (s.from)}
        {#if joined[i]}<line class="join" pathLength="1" style:--i={i / stars.length} x1={x(i - 1)} y1={y(ratio(stars[i - 1]))} x2={x(i)} y2={y(ratio(s))} />{/if}
      {/each}
      {#each stars as s, i (s.from)}
        {const r = $derived(ratio(s))}
        <g transform="translate({x(i)} {y(r)})"><path class={['star', { full: r === 1, none: !r }]} style:--i={i / stars.length} d={star((r === 1 ? 7.5 : 3.500 + 2.500 * r) * small)} /></g>
      {/each}
    {/key}
    {#if at !== null && cur}<line class="cross" x1={x(at)} x2={x(at)} y1={pad.t} y2={H - pad.b} /><circle cx={x(at)} cy={y(ratio(cur))} r="9" />{/if}
  </svg>
  {#if at !== null && cur}
    <div class={["tip num", { below: ratio(cur) > 0.55 }]} style:left="{Math.max(76, Math.min(w - 76, x(at)))}px"><b>{Math.round(ratio(cur) * 100)}%</b><span>{cur.done} of {cur.total} kept</span><small>{label(cur)}</small></div>
  {/if}
</div>

<style>
  .sky { position: relative; }
  svg { touch-action: pan-y; cursor: crosshair; }
  svg:focus:not(:focus-visible) { outline: none; }
  .grid { stroke: rgb(var(--gild) / 0.18); }
  text { fill: var(--ink-soft); font-size: 13px; font-variant-numeric: lining-nums tabular-nums; }
  .join { stroke: rgb(var(--gild) / 0.62); stroke-width: 1.200; stroke-dasharray: 1; animation: draw 260ms calc(var(--i) * 900ms) ease-out backwards; }
  .star { fill: var(--gold); animation: wink 380ms calc(var(--i) * 900ms) var(--stamp) backwards; }
  .full { fill: var(--leaf-1); filter: drop-shadow(0 0 4px rgb(var(--flame))); }
  .none { fill: var(--gold-shadow); }
  @keyframes draw { from { stroke-dashoffset: 1; } }
  @keyframes wink { from { scale: 0; opacity: 0; } }
  .cross { stroke: var(--gold-light); stroke-dasharray: 2 4; }
  circle { fill: none; stroke: var(--gold-light); stroke-width: 1.500; }
  .tip { position: absolute; top: 4px; translate: -50% 0; display: grid; justify-items: center; padding: 8px 14px; border-radius: 8px; pointer-events: none; font-size: var(--f13); line-height: 1.300; white-space: nowrap; background: var(--cloth-2); box-shadow: 0 0 0 1px var(--gold), 0 8px 20px #000; }
  .tip.below { top: auto; bottom: 36px; }
  .tip b { font-size: var(--f21); font-family: var(--title); }
  .tip small { font-size: inherit; color: var(--ink-soft); }
</style>
