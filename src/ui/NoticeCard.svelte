<script lang="ts">
  import Metal from '../design/Metal.svelte';
  import TextButton from './TextButton.svelte';
  let { text, action, onaction, ondismiss }: { text: string; action?: string; onaction?: () => void; ondismiss?: () => void } = $props();
</script>

<div class="card">
  <Metal size="b" />
  <p>{text}</p>
  {#if action}<TextButton onclick={onaction}>{action}</TextButton>{/if}
  {#if ondismiss}<TextButton icon="close" label="Dismiss" onclick={ondismiss} />{/if}
</div>

<style>
  .card {
    position: relative; isolation: isolate; display: flex; align-items: center; gap: 4px; width: min(100% - 10px, 480px); min-height: 62px; padding: 6px 12px 6px 28px; pointer-events: auto; border-radius: 26px;
    background: linear-gradient(var(--cloth-1), var(--cloth-3)); box-shadow: 0 10px 30px rgb(0 0 0 / 0.7);
    animation: rise var(--t-reveal) var(--metal) backwards;
  }
  p { flex: 1; font-size: var(--f15); line-height: 1.35; padding-block: 8px; }
</style>
