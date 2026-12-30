<script lang="ts">
  let { lit, size = 40 }: { lit: boolean[]; size?: number } = $props();
  const n = $derived(Math.max(1, lit.length));
  const petal = (i: number) => {
    const at = (k: number, r: number) => { const a = (k / n) * Math.PI * 2; return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`; };
    if (n === 1) return 'M0-18A18 18 0 1 1 0 18 18 18 0 1 1 0-18ZM0-7A7 7 0 1 0 0 7 7 7 0 1 0 0-7Z';
    const g = 0.04 * Math.min(2, n / 4);
    const big = 1 / n > 0.5 ? 1 : 0;
    return `M${at(i + g, 7)}L${at(i + g, 18)}A18 18 0 ${big} 1 ${at(i + 1 - g, 18)}L${at(i + 1 - g, 7)}A7 7 0 ${big} 0 ${at(i + g, 7)}Z`;
  };
</script>

<svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true">
  {#each lit.length ? lit : [false] as on, i (i)}<path d={petal(i)} class={{ on }} />{/each}
</svg>

<style>
  path { fill: var(--glass-dark); stroke: var(--gold); stroke-width: 1; transition: fill var(--t-reveal); }
  .on { fill: var(--glass-lit); }
</style>
