<script lang="ts">
  import { court, type Art } from '../state/court.svelte';
  import { pick } from './pick';

  /**
   * Carved border laid over any positioned box. Corners keep their native size,
   * the vine rail repeats, and foliage grows a little past the box on purpose.
   * m: flowered corners. s: rounded, leaf-wrapped ends. b: the same, for buttons.
   */
  let { size = 'm', crest = 'none', k = 1, art }: { size?: 'm' | 's' | 'b'; crest?: 'none' | 'top' | 'both'; k?: number; /** the metal of a court not on screen */ art?: Pick<Art, 'frame-s' | 'crest-s-top'> } = $props();
  const from = $derived((art as Art | undefined) ?? court.art);
  const f = $derived(from[`frame-${size}`]);
  const image = (e: Parameters<typeof pick>[0]) => `url("${pick(e)}")`;
  const top = $derived(from[`crest-${size}-top`]);
  const bottom = $derived(from[`crest-${size}-bottom`]);
</script>

<span
  class="metal" aria-hidden="true" data-size={size}
  style:inset="{-f.out * k}px"
  style:border-image="{image(f)} {(f.cy / f.h) * 100}% {(f.cx / f.w) * 100}% / {f.cy * k}px {f.cx * k}px / 0 round"
>
  {#if crest !== 'none'}<i style:background-image={image(top)} style:width="{top.w * k}px" style:height="{top.h * k}px" style:top="{(f.rail - top.line) * k}px"></i>{/if}
  {#if crest === 'both'}<i style:background-image={image(bottom)} style:width="{bottom.w * k}px" style:height="{bottom.h * k}px" style:bottom="{(f.rail - bottom.line) * k}px"></i>{/if}
</span>

<style>
  .metal { position: absolute; z-index: 1; display: block; box-sizing: border-box; border: 1px solid transparent; pointer-events: none; filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.6)); }
  i { position: absolute; left: 50%; translate: -50% 0; background-size: 100% 100%; }
</style>
