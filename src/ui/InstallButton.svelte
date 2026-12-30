<script lang="ts">
  import { book } from '../state/book.svelte';
  import { saveCopy } from '../state/copy';
  import { install } from '../state/install.svelte';
  import PlaqueButton from './PlaqueButton.svelte';
  import Sheet from './Sheet.svelte';
  import TextButton from './TextButton.svelte';
  /** Installs the app, or shows how where only the reader can. Nothing where neither is possible. */
  let { plain = false }: { /** a text button, for beside a main one */ plain?: boolean } = $props();
  let open = $state(false);
  const ios = $derived(install.way === 'ios');
  const label = $derived(ios ? 'Add to home screen' : 'Install Hestia');
  const press = () => { if (install.way === 'ask') void install.ask(); else open = true; };
</script>

{#if install.way}
  {#if plain}<TextButton icon="home" onclick={press}>{label}</TextButton>{:else}<PlaqueButton dark onclick={press}>{label}</PlaqueButton>{/if}
{/if}

<Sheet kind="card" {open} title={label} onclose={() => (open = false)}>
  <ol>
    {#if ios}
      <li>Press Share. On newer iPhones it is behind the three dots.</li>
      <li>Choose “Add to Home Screen”.</li>
      <li>Open Hestia from your home screen.</li>
    {:else}
      <li>In Safari’s menu bar, open File.</li>
      <li>Choose “Add to Dock”.</li>
      <li>Open Hestia from your Dock.</li>
    {/if}
  </ol>
  <p class="soft">{ios ? 'The home screen' : 'The Dock'} keeps its own book, apart from this one. {book.rituals.length ? 'Save a backup here first, then restore it there.' : 'So add Hestia first, and begin your book there.'}</p>
  <div>{#if book.rituals.length}<PlaqueButton onclick={saveCopy}>Save a backup</PlaqueButton>{/if}<TextButton onclick={() => (open = false)}>Close</TextButton></div>
</Sheet>

<style>
  ol { display: grid; gap: 12px; padding-top: 14px; counter-reset: step; text-align: left; }
  li { counter-increment: step; display: grid; grid-template-columns: 28px 1fr; align-items: baseline; }
  li::before { content: counter(step); font: 700 var(--f21) / 1 var(--title); font-variant-numeric: lining-nums; color: var(--gold-light); }
  p { margin-top: 18px; text-align: left; }
  div { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 12px; margin-top: 14px; }
</style>
