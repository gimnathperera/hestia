<script lang="ts">
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  const c = $derived(court.art['crest-s-top']);
</script>

<div class="rule" aria-hidden="true"><i style:background-image={`url("${pick(c)}")`} style:width="{c.w}px" style:height="{c.h}px" style:margin-top="{c.h / 2 - c.line}px"></i></div>

<style>
  .rule { display: grid; place-items: center; height: 24px; background: linear-gradient(90deg, transparent, var(--gold) 30% 70%, transparent) center / 100% 1px no-repeat; }
  i { position: relative; flex: none; background-size: 100% 100%; filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.7)); }
</style>
