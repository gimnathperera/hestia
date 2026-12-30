<script lang="ts">
  import { court } from '../state/court.svelte';
  import { pick } from './pick';
  /** The carved vine rail along one edge of a positioned box. */
  let { edge }: { edge: 'top' | 'bottom' | 'left' | 'right' } = $props();
  const upright = $derived(edge === 'left' || edge === 'right');
  const a = $derived(court.art[upright ? 'band-v' : 'band']);
</script>

<span class={[edge, { upright }]} aria-hidden="true" style:background-image={`url("${pick(a)}")`} style:background-size="{a.w}px {a.h}px"></span>

<style>
  span { position: absolute; z-index: 1; inset-inline: 0; height: 12px; pointer-events: none; background-repeat: repeat-x; background-position: 50% 0; filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.6)); }
  .top { top: -7px; } .bottom { bottom: -7px; }
  .upright { inset-inline: auto; inset-block: 0; height: auto; width: 12px; background-repeat: repeat-y; background-position: 0 50%; }
  .left { left: -6px; } .right { right: -6px; }
</style>
