<script lang="ts">
  /** A day as a cut stone, filled from below. `ratio` null: nothing was asked of it. */
  let { ratio, size = 28 }: { ratio: number | null; size?: number } = $props();
  const id = $props.id();
  const full = $derived(ratio !== null && ratio >= 1);
  const top = $derived(22.5 - 21 * (ratio ?? 0));
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" class={{ full, none: ratio === null }}>
  <clipPath id="c{id}"><rect x="0" y={top} width="24" height="24" /></clipPath>
  <path class="stone" d="M12 1.5l8.5 6.3v8.4L12 22.5l-8.5-6.3V7.8z" />
  {#if ratio}
    <g clip-path="url(#c{id})">
      <path class="fill" d="M12 1.5l8.5 6.3v8.4L12 22.5l-8.5-6.3V7.8z" />
      <path class="hi" d="M12 1.5L3.5 7.8 7 9.8l5-3.6z" /><path class="lo" d="M12 22.5l8.5-6.3-3.500-2-5 3.600z" />
    </g>
  {/if}
  <path class="cut" d="M12 6.200l5 3.600v4.400l-5 3.600-5-3.600V9.800zM12 1.500v4.700M20.500 7.800l-3.500 2M20.500 16.200l-3.500-2M12 22.500v-4.700M3.500 16.200l3.500-2M3.500 7.800l3.500 2" />
  <path class="rim" d="M12 1.500l8.500 6.300v8.400L12 22.500l-8.500-6.300V7.800z" />
</svg>

<style>
  svg { flex: none; overflow: visible; }
  .stone { fill: var(--glass-dark); }
  .fill { fill: var(--glass); }
  .hi { fill: rgb(var(--sheen) / 0.35); }
  .lo { fill: rgb(0 0 0 / 0.25); }
  .cut { fill: none; stroke: rgb(var(--shine) / 0.22); stroke-width: 0.6; }
  .rim { fill: none; stroke: var(--gold); stroke-width: 1.2; }
  .full { filter: drop-shadow(0 0 5px rgb(var(--glow) / 0.75)); }
  .full .fill { fill: var(--glass-lit); }
  .full .cut { stroke: rgb(var(--sheen) / 0.8); }
  .full .rim { stroke: var(--gold-light); }
  .none .stone { fill: transparent; }
  .none .cut { display: none; }
  .none .rim { stroke: var(--gold-dim); stroke-dasharray: 1.500 2; }
</style>
