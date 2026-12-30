<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import type { Point } from '../motion/sparks';
  import { createRelief, type Art, type Relief } from '../scene/relief';
  import { swift } from '../scene/stage';
  import { onLean } from '../state/lean';
  import { settings } from '../state/settings.svelte';

  /** Each petal is one of the day's rituals, clockwise from twelve in list order. */
  let { lit }: { lit: boolean[] } = $props();

  const done = $derived(lit.filter(Boolean).length);
  const ratio = $derived(lit.length ? done / lit.length : 0);
  // beyond twelve rituals the window fills in proportion instead
  const petals = $derived(lit.length <= 12 ? lit : Array.from({ length: 12 }, (_, i) => (i + 1) / 12 <= ratio + 1e-6));
  const n = $derived(Math.max(1, petals.length) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12);
  const count = $derived(petals.length); // on its own, so keeping a ritual never reloads the window
  let width = $state(320);
  const art = $derived<Art>({
    dark: pick(court.art[`rose-${n}-dark`], width, 2), lit: pick(court.art[`rose-${n}-lit`], width, 2), normal: pick(court.art[`rose-${n}-normal`], width, 2), light: court.light,
  });
  const mask = $derived(`conic-gradient(${petals.map((on, i) => `${on ? '#000' : 'transparent'} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join() || 'transparent 0 100%'})`);

  let canvas: HTMLCanvasElement;
  let box: HTMLElement;
  let relief = $state.raw<Relief>();
  let ready = $state(false);
  const pct = new Tween(0, { duration: 700, easing: cubicOut });
  $effect(() => { void pct.set(ratio * 100, settings.motion === 'still' ? { duration: 0 } : undefined); });

  onMount(() => {
    const quit = () => { ready = false; relief = undefined; };
    try { relief = createRelief(canvas, quit); } catch { return; }
    const glint = setInterval(() => { if (settings.motion === 'full' && !document.hidden) sweep(); }, 15_000);
    const first = setTimeout(sweep, 900);
    const off = onLean((x, y, by) => { if (by === 'tilt') relief?.setLight(x * 0.9, 0.3 + y * 0.9, 1.1); });
    return () => { off(); clearInterval(glint); clearTimeout(first); relief?.destroy(); };
  });

  // a different number of petals is a different window
  $effect(() => {
    const [r, a, c] = [relief, art, count];
    if (!r) return;
    let live = true;
    r.show(a, c, untrack(() => petals)).then(() => {
      if (!live) return;
      r.setPetals(untrack(() => petals), untrack(() => settings.motion === 'still' || !ready));
      if (ready && settings.motion !== 'still') canvas.animate([{ opacity: 0.25, filter: 'brightness(2)' }, { opacity: 1, filter: 'none' }], 420);
      ready = true;
    }).catch(() => { if (live) ready = false; });
    return () => { live = false; };
  });
  $effect(() => { const p = petals; if (untrack(() => ready)) relief?.setPetals(p, settings.motion === 'still'); });

  let touching = false;
  function follow(e: PointerEvent) {
    if (settings.motion === 'still') return;
    touching = true;
    const b = box.getBoundingClientRect();
    relief?.setLight(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2, 1.4);
  }
  /** At rest the gold is lit from below by the day's candles: the more is kept, the brighter. */
  const rest = () => (settings.motion === 'full' && swift() ? relief?.setLight(-0.3, -1.05, 0.4 + 0.7 * ratio) : relief?.setLight(0, 0.4, 0));
  $effect(() => { void ratio; if (ready && !touching) rest(); });
  const leave = () => { touching = false; rest(); };

  function sweep() {
    if (touching || settings.motion === 'still') return;
    relief?.setLight(-1.3, 0.9, 0, true);
    const start = performance.now();
    const step = (t: number) => {
      if (touching) return;
      const k = (t - start) / 1900;
      relief?.setLight(-1.3 + 2.6 * k, 0.9 - 0.5 * k, k < 1 ? 1.5 * Math.sin(Math.PI * k) : 0);
      if (k < 1) requestAnimationFrame(step);
      else rest();
    };
    requestAnimationFrame(step);
  }

  /** Middle of a petal on screen, for the spark to aim at. */
  export function petalAt(i: number): Point {
    const b = box.getBoundingClientRect();
    const a = ((Math.min(i, n - 1) + 0.5) / n) * Math.PI * 2;
    const r = b.width * 0.26;
    return { x: b.left + b.width / 2 + Math.sin(a) * r, y: b.top + b.height / 2 - Math.cos(a) * r };
  }
  export const element = () => box;
  export const bloom = () => relief?.bloom();
</script>

<div class="rose" bind:this={box} bind:clientWidth={width} style:--ratio={ratio} role="img"
  aria-label={lit.length ? `${done} of ${lit.length} rituals kept` : 'Nothing is asked of this day'}
  onpointermove={follow} onpointerleave={leave} onpointercancel={leave}>
  <div class={['still', { hidden: ready }]}>
    <img src={art.dark} alt="" /><img src={art.lit} alt="" style:mask-image={mask} style:-webkit-mask-image={mask} />
  </div>
  <canvas bind:this={canvas} class={{ hidden: !ready }}></canvas>
  <strong class="num">{Math.round(pct.current)}<small>%</small></strong>
</div>

<style>
  .rose { position: relative; width: 100%; aspect-ratio: 1; container-type: inline-size; user-select: none; }
  .rose::before {
    content: ''; position: absolute; inset: -14%; border-radius: 50%; opacity: calc(0.12 + var(--ratio) * 0.88); transition: opacity 900ms;
    background: radial-gradient(circle, rgb(var(--glow) / 0.42) 30%, rgb(var(--glow) / 0.13) 55%, transparent 70%);
  }
  .still, .still img { position: absolute; inset: 0; width: 100%; height: 100%; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
  .hidden { visibility: hidden; }
  strong {
    position: absolute; inset: 0; display: flex; align-items: baseline; justify-content: center; line-height: 100cqw;
    font-family: var(--title); font-weight: 700; font-size: max(17px, 7.4cqw); text-shadow: 0 1px 4px #000; pointer-events: none;
  }
  small { font-size: 0.6em; }
</style>
