<script module lang="ts">
  export const RUNES = 24;
  // simple angular staves, drawn rather than set in a font
  const stave = (i: number) => ['M0-7V7M0-7L4-3', 'M-3-7V7M3-7V7M-3 0H3', 'M0-7V7M-4-3L0-7L4-3', 'M-3-7L3 0L-3 7', 'M0-7V7M0-2L4-6M0 3L4-1', 'M-3-7V7M-3-7L3-2L-3 2'][i % 6];
</script>
<script lang="ts">
  /** A slow ring of runes: it turns only while something is opening or being honoured. */
  let { lit = RUNES }: { lit?: number } = $props();
</script>

<svg viewBox="-110 -110 220 220" aria-hidden="true">
  <circle r="104" pathLength="1" /><circle r="78" pathLength="1" />
  {#each { length: RUNES }, i (i)}<path d={stave(i)} class={{ on: i < lit }} style:--i={i} transform="rotate({(i / RUNES) * 360}) translate(0 -91)" />{/each}
</svg>

<style>
  svg { position: absolute; inset: 0; width: 100%; height: 100%; animation: spin 40s linear infinite; }
  circle { fill: none; stroke: var(--gold); stroke-width: 1; stroke-dasharray: 1; animation: draw 1300ms ease-out backwards; }
  path { fill: none; stroke: var(--gold-shadow); stroke-width: 1.8; transition: stroke 400ms calc(var(--i) * 30ms), filter 400ms calc(var(--i) * 30ms); }
  path.on { stroke: var(--gold-light); filter: drop-shadow(0 0 4px rgb(var(--flame))); }
  @keyframes draw { from { stroke-dashoffset: 1; } }
  @keyframes spin { to { rotate: 360deg; } }
</style>
