<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { innerHeight, innerWidth } from 'svelte/reactivity/window';
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { air } from '../scene/air';
  import type { Nave } from '../scene/nave';
  import { onLean } from '../state/lean';
  import { settings } from '../state/settings.svelte';
  /** The nave behind the book. It brightens as the day is kept, and is alive unless the reader wants stillness. */
  let { ratio }: { ratio: number } = $props();
  const tall = $derived((innerWidth.current ?? 1) < (innerHeight.current ?? 1));
  const small = $derived((innerWidth.current ?? 1) < 720);
  const src = $derived(pick(court.art[tall ? 'scene-tall' : 'scene-wide'], undefined, 2));
  let canvas = $state<HTMLCanvasElement>();
  let nave = $state.raw<Nave | null>(null);
  let failed = $state(false);
  let ready = $state(false);
  let idle = $state(false);
  const live = $derived(idle && !failed && settings.motion !== 'still');

  onMount(() => {
    const t = setTimeout(() => (idle = true), 300); // the page itself comes first
    const walk = () => nave?.walk(Math.min(1, scrollY / Math.max(700, document.documentElement.scrollHeight - innerHeight.current!)));
    addEventListener('scroll', walk, { passive: true });
    const off = onLean((x, y) => nave?.lean(x, y));
    return () => { clearTimeout(t); removeEventListener('scroll', walk); off(); };
  });
  $effect(() => {
    if (!canvas) return;
    const el = canvas;
    // fixed for this canvas: once released, a canvas cannot be drawn on again
    const count = untrack(() => (settings.motion !== 'full' ? 0 : small ? 60 : 180));
    let made: Nave | undefined;
    let gone = false;
    void import('../scene/nave').then(({ createNave }) => {
      if (gone) return;
      try { nave = air.nave = made = createNave(el, count, () => (failed = true)); } catch { failed = true; }
    }, () => (failed = true));
    return () => { gone = true; ready = false; nave = air.nave = null; made?.destroy(); };
  });
  $effect(() => {
    if (!nave) return;
    const n = nave;
    n.setFree(settings.motion === 'full');
    air.shown = n.show({ light: court.light, scene: src, guide: pick(court.art[tall ? 'scene-tall-guide' : 'scene-wide-guide'], undefined, 1), round: tall ? 0.147 : 0.05, shape: tall ? 840 / 1500 : 2314 / 1300, rose: tall ? [0.5, 0.512] : [0.5, 0.433] })
      .then(() => { if (n === nave) ready = true; }, () => (failed = true));
  });
  $effect(() => nave?.setKept(ratio));
</script>

<div class="nave" aria-hidden="true" style:--ratio={ratio}>
  <img {src} alt="" fetchpriority="high" />
  <i></i>
  {#if live}{#key settings.motion}<canvas bind:this={canvas} class={{ ready }}></canvas>{/key}{/if}
</div>

<style>
  /* the tallest the screen can be, so a phone's address bar never resizes it */
  .nave { position: fixed; inset: 0 0 auto; height: 100lvh; z-index: -1; overflow: hidden; background: var(--abyss); }
  img { position: absolute; inset: -4% 0 auto; width: 100%; height: 112%; object-fit: cover; object-position: 50% 30%; opacity: calc(0.34 + var(--ratio) * 0.3); transition: opacity 1.200s; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity 1.200s; }
  .ready { opacity: 1; }
  .nave::after { content: ''; position: absolute; inset: 0; background: linear-gradient(rgb(var(--shade) / 0.35), rgb(var(--shade) / 0.1) 30%, rgb(var(--shade) / 0.72) 75%, rgb(var(--shade) / 0.9)); transition: opacity 1.200s; }
  i { position: absolute; inset: 40% -10% -10%; background: radial-gradient(45% 60% at 18% 70%, rgb(var(--flame) / 0.2), transparent), radial-gradient(45% 60% at 82% 70%, rgb(var(--flame) / 0.2), transparent); animation: candle 5.300s infinite ease-in-out; }
  .nave:has(.ready) i { display: none; }
  .nave:has(.ready)::after { opacity: 0; } /* the live scene carries its own veil */
  @keyframes candle { 0%, 100% { opacity: 0.55; } 18% { opacity: 0.72; } 31% { opacity: 0.6; } 52% { opacity: 0.8; } 77% { opacity: 0.62; } }
</style>
