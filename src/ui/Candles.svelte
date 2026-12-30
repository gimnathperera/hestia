<script lang="ts">
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  /** One candle for each of the day's rituals. */
  let { lit }: { lit: boolean[] } = $props();
  const HEIGHT = [2, 1, 3, 2, 1, 2, 3, 1] as const;
  const WICK = { 1: 36.9, 2: 22.6, 3: 9.8 };
</script>

<div class="altar" aria-hidden="true" style:--n={lit.length}>
  {#each lit.slice(0, 12) as on, i (i)}
    {const k = $derived(HEIGHT[i % HEIGHT.length])}
    <div class={['candle', { on }]} style:--d="{(i * 0.37) % 1.6}s">
      <img src={pick(court.art[`candle-${k}`])} width="54" height="126" alt="" decoding="async" />
      <i style:top="{WICK[k]}%"><b></b></i>
    </div>
  {/each}
</div>

<style>
  .altar { width: 100%; display: flex; justify-content: center; align-items: end; padding-top: 26px; overflow-x: clip; }
  .candle { position: relative; width: min(54px, calc(100% / var(--n))); flex: none; }
  img { width: 54px; max-width: none; height: 126px; margin-left: 50%; translate: -50%; filter: brightness(0.5) saturate(0.7); transition: filter var(--t-page); }
  .on img { filter: none; }
  i { position: absolute; left: 50%; width: 0; height: 0; }
  i::before {
    content: ''; position: absolute; width: 130px; height: 130px; left: -65px; top: -80px; border-radius: 50%;
    background: radial-gradient(circle, rgb(var(--flame) / 0.42), rgb(var(--flame) / 0.1) 40%, transparent 68%);
    opacity: 0; transition: opacity var(--t-page); mix-blend-mode: screen;
  }
  b {
    position: absolute; left: -6px; bottom: -4px; width: 12px; height: 30px; transform-origin: 50% 100%; scale: 0; transition: scale var(--t-reveal) var(--stamp);
    border-radius: 50% 50% 50% 50% / 72% 72% 28% 28%;
    background: radial-gradient(60% 40% at 50% 82%, rgb(90 120 255 / 0.55), transparent), radial-gradient(70% 55% at 50% 66%, #fffbe6 30%, #ffcf6b 62%, #ff7a1f 100%);
    box-shadow: 0 0 12px 2px rgb(var(--flame) / 0.6);
  }
  .on b { scale: 1; animation: flicker 1.9s var(--d) infinite ease-in-out; }
  .on i::before { opacity: 1; animation: breathe 2.3s var(--d) infinite ease-in-out; }
  @keyframes flicker {
    0%, 100% { transform: none; }
    22% { transform: scale(0.94, 1.07) skewX(2deg); }
    47% { transform: scale(1.05, 0.93) skewX(-3deg); }
    71% { transform: scale(0.97, 1.04) skewX(1.5deg); }
  }
  @keyframes breathe { 0%, 100% { transform: none; } 40% { transform: scale(1.06); opacity: 0.86; } 70% { transform: scale(0.96); } }
</style>
