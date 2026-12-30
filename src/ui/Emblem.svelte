<script lang="ts">
  import { pick } from '../design/pick';
  import { court } from '../state/court.svelte';
  /** The carved sign and the name beneath it. */
  let { width = 200 }: { width?: number } = $props();
  const a = $derived(court.art['brand-emblem']);
</script>

<div class="emblem" style:--w="{width}px">
  <img src={pick(a, width)} width={a.w} height={a.h} alt="" />
  <strong>Hestia</strong>
</div>

<style>
  .emblem { position: relative; isolation: isolate; display: grid; justify-items: center; }
  .emblem::before {
    content: ''; position: absolute; z-index: -1; inset: -8% -30% 18%; border-radius: 50%;
    background: radial-gradient(closest-side, rgb(var(--glow) / 0.34), rgb(var(--glow) / 0.1) 55%, transparent); animation: hearth 4.7s infinite ease-in-out;
  }
  img { width: min(var(--w), 60vw); height: auto; filter: drop-shadow(0 10px 16px rgb(0 0 0 / 0.6)); }
  strong {
    padding: 0 0.1em; font: 500 calc(var(--w) * 0.34) / 1.1 var(--gothic); color: var(--gold-light);
    background: linear-gradient(var(--leaf-1) 18%, var(--gold-light) 40%, var(--leaf-2) 66%, var(--gold)); -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  @keyframes hearth { 0%, 100% { opacity: 0.7; } 23% { opacity: 1; } 41% { opacity: 0.8; } 67% { opacity: 0.95; } 82% { opacity: 0.65; } }
</style>
