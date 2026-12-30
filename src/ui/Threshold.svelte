<script lang="ts">
  import { onMount } from 'svelte';
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { settings } from '../state/settings.svelte';
  import RuneRing, { RUNES } from './RuneRing.svelte';
  /** First launch only: runes close with real loading, the seal breaks, light spills out. */
  let { urls, ondone }: { urls: string[]; ondone: () => void } = $props();
  let loaded = $state(0);
  let breaking = $state(false);
  const lit = $derived(Math.round((loaded / urls.length) * RUNES));

  onMount(() => {
    if (settings.motion === 'still') return ondone();
    const began = performance.now();
    const go = () => { if (!breaking) { breaking = true; setTimeout(ondone, 760); } };
    void Promise.all(urls.map((u) => { const im = new Image(); im.src = u; return im.decode().catch(() => {}).then(() => loaded++); }))
      .then(() => setTimeout(go, Math.max(0, 1500 - (performance.now() - began))));
    const limit = setTimeout(go, 6000); // a slow network never locks the door
    return () => clearTimeout(limit);
  });
  const seal = $derived(`url("${pick(court.art['brand-seal'], 180)}")`);
</script>

<svelte:window onkeydown={ondone} />
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={['door', { breaking }]} onpointerdown={ondone}>
  <p class="unseen" role="status">Opening your book</p>
  <div class="ring" aria-hidden="true">
    <RuneRing {lit} />
    <span class="half l" style:background-image={seal}></span><span class="half r" style:background-image={seal}></span>
  </div>
  <strong aria-hidden="true">Hestia</strong>
</div>

<style>
  .door { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; background: radial-gradient(circle, var(--cloth-2), var(--cloth-5) 60%); cursor: pointer; }
  .door::after { content: ''; position: absolute; left: 50%; top: 50%; width: 60px; height: 60px; margin: -30px; border-radius: 50%; opacity: 0; background: radial-gradient(circle, var(--leaf-1), rgb(var(--flame) / 0.800) 40%, transparent 70%); }
  .ring { position: relative; width: min(76vw, 340px); aspect-ratio: 1; display: grid; place-items: center; }
  .half { position: absolute; width: 180px; height: 180px; background-size: 100%; animation: rise 700ms 200ms var(--metal) backwards; }
  strong { position: absolute; left: 0; right: 0; bottom: max(9svh, 40px); text-align: center; font: 500 var(--f52) / 1 var(--gothic); color: var(--gold-light); text-shadow: 0 0 26px rgb(var(--flame) / 0.5); animation: rise 900ms 300ms var(--metal) backwards; }
  .l { clip-path: polygon(0 0, 54% 0, 46% 22%, 56% 40%, 45% 58%, 55% 78%, 48% 100%, 0 100%); }
  .r { clip-path: polygon(54% 0, 100% 0, 100% 100%, 48% 100%, 55% 78%, 45% 58%, 56% 40%, 46% 22%); }
  .breaking { animation: open 760ms ease-in both; }
  .breaking::after { animation: spill 760ms ease-in both; }
  .breaking .half { transition: transform 620ms cubic-bezier(0.4, 0, 0.8, 0.6), opacity 620ms; opacity: 0; }
  .breaking .l { transform: translate(-46px, 26px) rotate(-22deg); }
  .breaking .r { transform: translate(46px, 30px) rotate(20deg); }
  @keyframes spill { 20% { opacity: 1; } 100% { opacity: 1; transform: scale(34); } }
  @keyframes open { 0%, 62% { opacity: 1; } 100% { opacity: 0; } }
</style>
