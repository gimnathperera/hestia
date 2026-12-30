<script lang="ts">
  import type { Snippet } from 'svelte';
  import { court } from '../state/court.svelte';
  import Metal from './Metal.svelte';

  /** A panel inside carved metal. It reserves its own space: content cannot slide beneath the metal. */
  let { size = 'm', crest = 'none', children }: { size?: 'm' | 's'; crest?: 'none' | 'top' | 'both'; children?: Snippet } = $props();
  const f = $derived(court.art[`frame-${size}`]);
</script>

<div class="frame {size}" style:--edge="{f.rail - f.out}px" style:--round="{f.radius}px" style:min-height="{2 * (f.cy - f.out)}px">
  <Metal {size} {crest} />
  <div class="body">{@render children?.()}</div>
</div>

<style>
  .frame { position: relative; isolation: isolate; box-sizing: border-box; width: 100%; display: grid; align-content: center; }
  .frame::before {
    content: ''; position: absolute; inset: var(--edge); z-index: -1; border-radius: var(--round);
    background: var(--row, radial-gradient(120% 90% at 50% 0, var(--raised), var(--velvet) 45%, var(--abyss)));
  }
  .body { min-width: 0; padding: calc(var(--edge) + var(--pad)); }
  .l { --pad: 58px; }
  .m { --pad: 34px; }
  .s .body { padding: 8px 11px; }
</style>
