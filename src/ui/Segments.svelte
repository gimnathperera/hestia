<script lang="ts" generics="T extends string | number | boolean">
  import Metal from '../design/Metal.svelte';
  let { label, options, value = $bindable(), onpick }: { label: string; options: (readonly [T, string])[]; value: T; onpick?: (v: T) => void } = $props();
</script>

<div role="group" aria-label={label}>
  <Metal size="b" k={0.8} />
  {#each options as [v, name] (v)}<button type="button" aria-pressed={v === value} onclick={() => { value = v; onpick?.(v); }}>{name}</button>{/each}
</div>

<style>
  div { position: relative; isolation: isolate; margin: 6px 4px; display: inline-grid; grid-auto-flow: column; grid-auto-columns: 1fr; border-radius: 24px; }
  div::before { content: ''; position: absolute; z-index: -1; inset: 4px; border-radius: 20px; background: rgb(var(--shade) / 0.7); }
  button { min-height: 48px; min-width: min(64px, 17vw); padding: 0 min(13px, 2.4vw); border: 5px solid transparent; border-radius: 24px; background: none padding-box; color: var(--ink-soft); font-size: var(--f15); white-space: nowrap; transition: background-color var(--t-small), color var(--t-small); }
  button[aria-pressed='true'] { background-image: linear-gradient(var(--glass), var(--glass-deep)); color: var(--on-glass); font-weight: 700; box-shadow: inset 0 0 8px 2px rgb(0 0 0 / 0.45), inset 0 6px 8px -4px rgb(var(--sheen) / 0.45); }
  button:active { translate: 0 1px; }
  @media (hover: hover) { button:hover { color: var(--gold-light); } }
</style>
