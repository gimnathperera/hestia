<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Icon, { type IconName } from '../design/Icon.svelte';
  /** With an icon and `label` only, it becomes a round icon button. */
  let { icon, label, danger = false, children, ...rest }: {
    icon?: IconName; label?: string; danger?: boolean; children?: Snippet;
  } & HTMLButtonAttributes = $props();
</script>

<button type="button" aria-label={label} title={label} {...rest} class={{ round: !children, danger }}>
  {#if icon}<Icon name={icon} size={children ? 20 : 24} />{/if}{#if children}<span>{@render children()}</span>{/if}
</button>

<style>
  button {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; min-width: 48px; padding: 0 12px;
    border: 0; background: none; border-radius: 24px; color: var(--gold-light); font-weight: 700; font-size: var(--f17);
    transition: color var(--t-small), background-color var(--t-small), translate var(--t-press);
  }
  .round { padding: 0; width: 48px; }
  span { text-decoration: underline; text-decoration-color: rgb(var(--gild) / 0.6); text-underline-offset: 5px; text-decoration-thickness: 1px; }
  .danger { color: var(--danger); }
  button:active:not(:disabled) { translate: 0 1px; background-color: rgb(var(--flame) / 0.16); }
  button:disabled { opacity: 0.38; }
  @media (hover: hover) { button:not(:disabled):hover { background-color: rgb(var(--flame) / 0.1); } }
</style>
