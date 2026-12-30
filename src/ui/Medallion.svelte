<script lang="ts">
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import type { SymbolName } from '../domain/rituals';
  let { symbol, size = 60, lit = true }: { symbol: SymbolName; size?: number; lit?: boolean } = $props();
</script>

<img src={pick(court.art[`medallion-${symbol}`], size)} width={size} height={size} alt="" class={{ lit }} decoding="async" />

<style>
  img { flex: none; margin: -2px; filter: brightness(0.62) saturate(0.75); transition: filter var(--t-reveal); }
  .lit { filter: none; }
</style>
