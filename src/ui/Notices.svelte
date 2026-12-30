<script lang="ts">
  import { ui } from '../state/ui.svelte';
  import NoticeCard from './NoticeCard.svelte';
</script>

<div class="notices" role="status">
  {#each ui.notices as n (n.id)}
    <NoticeCard text={n.text} action={n.action?.label} onaction={() => { n.action?.run(); if (!n.action?.stay) ui.dismiss(n.id); }} ondismiss={() => ui.dismiss(n.id)} />
  {/each}
</div>

<style>
  .notices { position: fixed; z-index: 40; inset: auto 12px calc(var(--bar) + env(safe-area-inset-bottom) + 28px); display: grid; gap: 16px; justify-items: center; pointer-events: none; }
  @media (min-width: 720px) { .notices { left: calc(var(--rail-w) + 12px); bottom: 28px; } }
</style>
