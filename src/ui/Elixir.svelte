<script lang="ts">
  import { onMount } from 'svelte';
  import { onStir, resting } from '../motion/rest';
  import { pick } from '../design/pick';
  import { createElixir } from '../scene/elixir';
  import { hear } from '../sound/hear';
  import { court } from '../state/court.svelte';
  import { settings } from '../state/settings.svelte';
  /** A flask of living liquid. It fills with `level`, 0 to 1, and boils as it nears the brim. */

  let { level, size = 190 }: { level: number; size?: number } = $props();
  const brew = $derived(court.light.brew);
  let canvas: HTMLCanvasElement;
  let elixir = $state.raw<ReturnType<typeof createElixir>>();

  let live = $state(false);

  onMount(() => {
    try { elixir = createElixir(canvas, () => { live = false; elixir = undefined; }); void elixir.poured.then(() => (live = !!elixir)); } catch { /* the still picture stays */ }
    let y = scrollY;
    const sway = () => { const d = scrollY - y; y = scrollY; if (settings.motion === 'full') elixir?.nudge(d * 0.006); };
    addEventListener('scroll', sway, { passive: true });
    const off = onStir(() => elixir?.rest(false));
    const nap = setInterval(() => { if (resting()) elixir?.rest(true); }, 5000);
    return () => { removeEventListener('scroll', sway); off(); clearInterval(nap); elixir?.destroy(); };
  });
  $effect(() => elixir?.pour(brew));
  $effect(() => elixir?.set(level, settings.motion));
  function pat(e: PointerEvent) {
    if (settings.motion !== 'still') elixir?.nudge(e.offsetX > size / 3 ? -1.2 : 1.2);
    hear('glug');
  }
</script>

<div class={['flask', { boiling: level >= 0.9 }]} style:width="{size}px" style:--level={level} style:--deep={brew[0]} style:--body={brew[1]} style:--hot={brew[2]}>
  <div class={['still', { hidden: live }]}></div>
  <div class={['glass', { hidden: !live }]}><canvas bind:this={canvas} aria-hidden="true"></canvas></div>
  <img class="stopper" src={pick(court.art['flask-stopper'], size)} alt="" decoding="async" />
  <img src={pick(court.art.flask, size)} alt="" decoding="async" />
  <!-- a pat on the glass sets it swaying; there is nothing here to operate -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <i onpointerdown={pat}></i>
  <strong class="num" aria-hidden="true">{Math.round(level * 100)}<small>%</small></strong>
</div>

<style>
  /* the picture is 2.4 by 3.2 units and the belly's centre sits 57.5% down it */
  .flask { position: relative; aspect-ratio: 3 / 4; flex: none; }
  .flask > * { position: absolute; }
  img { inset: 0; width: 100%; height: 100%; }
  .glass { left: 0; width: 100%; bottom: 0; height: 131.25%; pointer-events: none; } /* one unit of air above the picture */
  canvas { width: 100%; height: 100%; }
  .still, i {
    left: 16.7%; top: 32.5%; width: 66.6%; aspect-ratio: 1; border-radius: 50%;
  }
  .still {
    background: radial-gradient(circle at 34% 26%, rgb(255 236 214 / 0.4), transparent 20%), linear-gradient(to top, var(--deep), var(--body) calc(var(--level) * 88%), var(--hot) calc(var(--level) * 88% + 1%), rgb(12 7 9 / 0.75) calc(var(--level) * 88% + 3%));
  }
  .hidden { visibility: hidden; }
  img { pointer-events: none; filter: drop-shadow(0 5px 7px rgb(0 0 0 / 0.55)); }
  .boiling .stopper { animation: rattle 3.7s infinite; }
  strong {
    left: 50%; top: 57.5%; translate: -50% -50%; padding: 12px 16px; background: radial-gradient(closest-side, rgb(8 3 5 / 0.8) 55%, transparent); pointer-events: none;
    font: 700 var(--f27) / 1 var(--title); font-variant-numeric: lining-nums; text-shadow: 0 1px 3px #000, 0 0 12px #000;
  }
  small { font-size: 0.62em; }
  @keyframes rattle {
    0%, 62%, 100% { transform: none; }
    65% { transform: translateY(-3.5%) rotate(1.6deg); } 69% { transform: translateY(0) rotate(-0.8deg); }
    72% { transform: translateY(-2%) rotate(-1.4deg); } 76% { transform: none; }
    82% { transform: translateY(-1.2%) rotate(0.8deg); } 85% { transform: none; }
  }
  :global(:root:not([data-motion='full'])) .stopper { animation: none; }
</style>
