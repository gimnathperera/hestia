<script lang="ts">
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { moonPath } from '../domain/moon';
  import { settings } from '../state/settings.svelte';
  let { phase, size = 64, plain = false }: { phase: number; size?: number; plain?: boolean } = $props();
  const id = $props.id();
  const lit = $derived(moonPath(phase, settings.south));
</script>

{#if plain}
  <svg width={size} height={size} viewBox="-1.15 -1.15 2.3 2.3" aria-hidden="true">
    <circle r="1" fill="var(--cloth-2)" stroke="var(--gold)" stroke-width=".12" /><path d={lit} fill="var(--gold-light)" />
  </svg>
{:else}
  <svg class="full" width={size} height={size} viewBox="-1 -1 2 2" aria-hidden="true">
    <defs>
      <filter id="b{id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".035" /></filter>
      <mask id="m{id}"><path d={lit} fill="#fff" filter="url(#b{id})" /></mask>
    </defs>
    <image href={pick(court.art.moon, size)} x="-1.02" y="-1.02" width="2.04" height="2.04" opacity=".15" />
    <g mask="url(#m{id})"><image href={pick(court.art.moon, size)} x="-1.02" y="-1.02" width="2.04" height="2.04" /></g>
  </svg>
{/if}

<style>
  svg { flex: none; }
  .full { filter: drop-shadow(0 0 14px rgb(var(--shine) / 0.35)); }
</style>
