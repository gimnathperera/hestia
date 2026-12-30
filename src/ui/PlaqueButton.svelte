<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Metal from '../design/Metal.svelte';
  /** Enamel set in carved gold: ruby for the main act, black for a second one. */
  let { dark = false, children, type = 'button', ...rest }: { dark?: boolean; children: Snippet } & HTMLButtonAttributes = $props();
  let x = $state(50);
</script>

<button {type} {...rest} class={{ dark }} style:--x="{x}%"
  onpointermove={(e) => { const b = e.currentTarget.getBoundingClientRect(); x = ((e.clientX - b.left) / b.width) * 100; }}>
  <Metal size="b" crest="both" />
  <span class="face">{@render children()}</span>
</button>

<style>
  button {
    --a: var(--enamel-1); --b: var(--enamel-2); --c: var(--enamel-3);
    position: relative; isolation: isolate; min-width: 176px; min-height: 58px; margin: 12px 6px; padding: 0 36px; border: 0; background: none; color: var(--on-glass);
    font: 700 var(--f17) / 1.1 var(--text); transition: filter var(--t-small), translate var(--t-press);
  }
  .dark { --a: var(--onyx-1); --b: var(--onyx-2); --c: var(--cloth-5); color: var(--gold-light); }
  /* domed enamel: a lit upper lip, a deep belly, warm light caught at the foot */
  button::before {
    content: ''; position: absolute; inset: 5px; z-index: -1; border-radius: 23px;
    background: radial-gradient(90% 34% at 50% 12%, rgb(var(--sheen) / 0.38), transparent), radial-gradient(70% 40% at 50% 104%, rgb(var(--flame) / 0.28), transparent), linear-gradient(var(--a), var(--b) 46%, var(--c));
    box-shadow: inset 0 0 9px 3px rgb(0 0 0 / 0.6);
  }
  .face { display: inline-flex; align-items: center; justify-content: center; gap: 8px; white-space: nowrap; text-shadow: 0 1px 2px rgb(0 0 0 / 0.85); }
  button::after {
    content: ''; position: absolute; inset: 5px; border-radius: 23px; pointer-events: none; opacity: 0; mix-blend-mode: screen;
    background: radial-gradient(80px 44px at var(--x) 50%, rgb(var(--flame) / 0.42), transparent); transition: opacity var(--t-small);
  }
  @media (hover: hover) { button:not(:disabled):hover { filter: brightness(1.1); } button:not(:disabled):hover::after { opacity: 1; } }
  button:active:not(:disabled) { translate: 0 2px; }
  button:active:not(:disabled)::after { opacity: 1; }
  button:disabled { filter: grayscale(0.8) brightness(0.6); }
  button:focus-visible { outline-offset: 6px; border-radius: 30px; }
</style>
