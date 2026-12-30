<script lang="ts">
  import { untrack } from 'svelte';
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { settings } from '../state/settings.svelte';

  /** Pressing wax: the one control that keeps a ritual. */
  let { kept, label, onpress, disabled = false }: {
    kept: boolean; label: string; onpress: (el: HTMLElement) => void; disabled?: boolean;
  } = $props();
  let wax = $state<HTMLElement>();
  let button: HTMLButtonElement;
  let was = untrack(() => kept);

  $effect(() => {
    if (kept && !was && wax && settings.motion !== 'still') {
      wax.animate([
        { transform: 'scale(1.75) rotate(-14deg)', opacity: 0, filter: 'brightness(1.8) blur(1px)' },
        { transform: 'scale(.9) rotate(2deg)', opacity: 1, filter: 'brightness(1.5)', offset: 0.45 },
        { transform: 'scale(1.05) rotate(0)', filter: 'brightness(1.15)', offset: 0.7 },
        { transform: 'none', filter: 'none' },
      ], { duration: 380, easing: 'ease-out' });
    }
    was = kept;
  });
</script>

<button bind:this={button} type="button" class={{ kept }} aria-pressed={kept} aria-label={label} {disabled} onclick={() => onpress(button)}>
  <span class="cup" style:background-image={`radial-gradient(circle at 50% 42%, #050202 16%, var(--cloth-4) 37%, transparent 39%), url("${pick(court.art.socket)}")`}></span>
  <span class="wax" bind:this={wax} style:background-image={`url("${pick(court.art.seal, 54)}")`}></span>
</button>

<style>
  button { position: relative; flex: none; width: 60px; height: 60px; border: 0; padding: 0; background: none; border-radius: 50%; transition: scale var(--t-press); }
  button:active:not(:disabled) { scale: 0.93; }
  button:focus-visible { border-radius: 50%; outline-offset: 0; }
  button:disabled { opacity: 0.45; }
  .cup, .wax { position: absolute; inset: 3px; border-radius: 50%; }
  .cup {
    inset: -6px; background: center / 100% 100% no-repeat; border-radius: 50%; filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.7));
    transition: opacity var(--t-small), filter var(--t-small);
  }
  .wax { background-size: 100% 100%; opacity: 0.4; filter: grayscale(0.5) brightness(0.95); transition: opacity var(--t-small), filter var(--t-small); scale: 0.66; }
  .kept .cup { opacity: 0; }
  .kept .wax { opacity: 1; scale: 1; filter: drop-shadow(0 2px 4px rgb(0 0 0 / 0.7)); }
  @media (hover: hover) {
    button:not(.kept, :disabled):hover .cup { filter: brightness(1.25) drop-shadow(0 0 9px rgb(var(--flame) / 0.5)); }
    button:not(.kept, :disabled):hover .wax { opacity: 0.7; }
    button.kept:hover .wax { filter: brightness(1.14) drop-shadow(0 2px 4px rgb(0 0 0 / 0.7)); }
  }
</style>
