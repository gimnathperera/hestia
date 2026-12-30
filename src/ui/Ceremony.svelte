<script lang="ts">
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { SIGILS } from '../domain/sigils';
  import { burst, centre } from '../motion/sparks';
  import { air } from '../scene/air';
  import { hear } from '../sound/hear';
  import { buzz, settings } from '../state/settings.svelte';
  import { ui } from '../state/ui.svelte';
  import RuneRing from './RuneRing.svelte';
  /** Any tap or key ends it. That press goes no further, for the page beneath cannot be seen. */
  const now = $derived(ui.sheets ? undefined : ui.ceremonies[0]);
  const sigil = $derived(now?.kind === 'sigil' ? SIGILS.find((s) => s.id === now.id) : undefined);
  /** The moment the die meets the metal; the keyframes below agree. */
  const BLOW = 340;
  let coin = $state<HTMLElement>();
  /** The ring closes around the hall's own window; without a live hall it takes the middle of the page. */
  const place = $derived.by(() => {
    if (!now) return { x: 0, y: 0, r: 0 };
    const w = air.nave?.window();
    const r = Math.min(170, Math.max(112, (w?.r ?? 76) * 1.85));
    return { x: innerWidth / 2, y: Math.max(r + 8, Math.min(w?.y ?? innerHeight * 0.44, innerHeight - (innerWidth < 720 ? 100 : 16) - 124 - r)), r };
  });
  const hall = $derived(!!now && !!air.nave);

  $effect(() => {
    if (!now) return;
    const { motion } = settings;
    document.documentElement.dataset.ceremony = now.kind;
    const last = setTimeout(() => ui.endCeremony(), motion === 'still' ? 4000 : 3000);
    let blow: ReturnType<typeof setTimeout> | undefined;
    if (now.kind === 'day') {
      hear('day');
      air.nave?.blaze(1900);
    } else blow = setTimeout(() => {
      hear('sigil');
      buzz([30, 40, 14]);
      if (motion !== 'full') return;
      if (coin) burst(centre(coin));
      document.querySelector('main')?.animate([{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 -2px' }, { translate: '0 0' }], { duration: 190, easing: 'ease-out' });
    }, motion === 'full' ? BLOW : 0);
    return () => { clearTimeout(last); clearTimeout(blow); air.nave?.blaze(0); delete document.documentElement.dataset.ceremony; };
  });
  const end = (e: Event) => {
    if (!now) return;
    if (!(e instanceof KeyboardEvent) || ['Enter', ' ', 'Escape'].includes(e.key)) e.preventDefault();
    ui.endCeremony();
  };
</script>

<svelte:window onpointerdown={end} onkeydown={end} />
<div class={['stage', { on: now }]} role="status" style:--r="{place.r}px" style:--x="{place.x}px" style:--y="{place.y}px">
  {#if now}
    {#key now}
      <div class="scene">
        <div class="ring">
          {#if settings.motion === 'full'}<RuneRing />{/if}
          {#if sigil}<span class="seat" bind:this={coin}><i></i><img src={pick(court.art[`sigil-${sigil.id}`], 170)} alt="" /></span>
          {:else if !hall}<span class="seat"><img src={pick(court.art.seal, 140)} alt="" /></span>{/if}
        </div>
        <div class="words">
          {#if sigil}<p>A sigil is struck</p><strong>{sigil.name}</strong><p>{sigil.rule}</p>
          {:else}<strong>The window is whole</strong><p>Every vow of the day is kept.</p>{/if}
        </div>
      </div>
    {/key}
  {/if}
</div>

<style>
  .stage { position: fixed; inset: 0; z-index: 60; pointer-events: none; overflow: clip; }
  .on { pointer-events: auto; }
  .scene { animation: come 2900ms both var(--metal); }
  .ring { position: absolute; left: calc(var(--x) - var(--r)); top: calc(var(--y) - var(--r)); width: calc(2 * var(--r)); height: calc(2 * var(--r)); display: grid; place-items: center; animation: open 900ms both var(--metal); }
  .words {
    position: absolute; left: var(--x); top: calc(var(--y) + var(--r) - 14px); translate: -50% 0; box-sizing: border-box; width: min(100vw, 560px); padding: 26px 24px 40px; text-align: center;
    background: radial-gradient(closest-side, rgb(var(--shade) / 0.86) 40%, rgb(var(--shade) / 0.6) 70%, transparent);
  }
  strong { display: block; margin: 2px 0 4px; font: 500 clamp(2rem, 9.5vw, 3rem) / 1.02 var(--gothic); color: var(--gold-light); text-shadow: 0 0 26px rgb(var(--flame) / 0.7); }
  p { line-height: 1.35; }
  .seat { position: relative; display: grid; place-items: center; width: calc(1.3 * var(--r)); height: calc(1.3 * var(--r)); border-radius: 50%; background: radial-gradient(closest-side, #050202 80%, transparent); }
  .seat i { position: absolute; inset: 6%; border-radius: 50%; border: 2px solid var(--gold-light); box-shadow: 0 0 24px rgb(var(--flame)); opacity: 0; animation: wave 760ms 340ms cubic-bezier(0.1, 0.8, 0.3, 1); }
  img { width: 100%; height: 100%; animation: strike 620ms both; }
  @keyframes come { 0% { opacity: 0; } 9%, 86% { opacity: 1; } 100% { opacity: 0; } }
  @keyframes open { from { scale: 0.72; rotate: -50deg; opacity: 0; } }
  @keyframes strike {
    0% { transform: translateY(-40px) scale(2.5) rotate(-24deg); opacity: 0; filter: brightness(1.4) blur(3px); animation-timing-function: cubic-bezier(0.7, 0, 1, 0.6); }
    55% { transform: scale(0.93); opacity: 1; filter: brightness(2.6); animation-timing-function: ease-out; }
    72% { transform: scale(1.03); }
    100% { transform: none; filter: drop-shadow(0 0 22px rgb(var(--flame) / 0.6)); }
  }
  @keyframes wave { 0% { opacity: 0.9; scale: 0.9; } 100% { opacity: 0; scale: 2.6; } }
  :global(:root[data-motion='gentle']) img { animation: come 2900ms both; }
  :global(:root[data-motion='gentle']) .seat i { display: none; }
</style>
