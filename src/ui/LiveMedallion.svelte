<script lang="ts">
  import { onMount } from 'svelte';
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import type { SymbolName } from '../domain/rituals';
  import { createRelief, type Relief } from '../scene/relief';
  import { settings } from '../state/settings.svelte';
  /** The large medallion turns once on arrival and carries a moving light. */
  let { symbol, size = 168 }: { symbol: SymbolName; size?: number } = $props();
  let canvas: HTMLCanvasElement;
  let relief = $state.raw<Relief>();
  let ready = $state(false);
  onMount(() => {
    try { relief = createRelief(canvas, () => { ready = false; relief = undefined; }); } catch { /* the picture stays */ }
    return () => relief?.destroy();
  });
  $effect(() => {
    const r = relief;
    if (!r) return;
    const src = pick(court.art[`medallion-${symbol}`], size);
    let live = true;
    r.show({ dark: src, normal: pick(court.art[`medallion-${symbol}-normal`], size), light: court.light }, 0, []).then(() => {
      if (!live) return;
      ready = true;
      if (settings.motion === 'still') return;
      r.setLight(-0.9, 0.7, 1.500, true);
      r.setLight(0.7, 0.500, 0.900);
    }, () => {});
    return () => { live = false; };
  });
  function follow(e: PointerEvent) {
    if (settings.motion === 'still') return;
    const b = canvas.getBoundingClientRect();
    relief?.setLight(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2, 1.400);
  }
</script>

<svelte:window onpointermove={follow} />
<div style:width="{size}px" style:height="{size}px">
  <img src={pick(court.art[`medallion-${symbol}`], size)} width={size} height={size} alt="" class={{ hidden: ready }} />
  <canvas bind:this={canvas} class={{ hidden: !ready }}></canvas>
</div>

<style>
  div { position: relative; flex: none; filter: drop-shadow(0 10px 16px rgb(0 0 0 / 0.700)); animation: turn 900ms var(--metal) backwards; }
  canvas, img { position: absolute; inset: 0; width: 100%; height: 100%; }
  .hidden { visibility: hidden; }
  @keyframes turn { from { transform: perspective(700px) rotateY(-150deg) scale(0.800); opacity: 0; } }
</style>
