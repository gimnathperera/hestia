<script lang="ts">
  import type { Snippet } from 'svelte';
  import Band from '../design/Band.svelte';
  import Metal from '../design/Metal.svelte';
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { untrack } from 'svelte';
  import { ui } from '../state/ui.svelte';
  import Rule from './Rule.svelte';
  import TextButton from './TextButton.svelte';

  /**
   * `sheet` rises from the thumb on a phone and becomes the right-hand page on
   * a desk; `card` is a small centred dialog.
   */
  let { open, title, onclose, kind = 'sheet', children }: {
    open: boolean; title: string; onclose: () => void; kind?: 'sheet' | 'card'; children: Snippet;
  } = $props();
  const id = $props.id();
  const crown = $derived(court.art['crest-m-top']);
  let el: HTMLDialogElement;
  let shown = $state(false);

  $effect(() => {
    if (!open) return;
    untrack(() => ui.sheets++);
    return () => { ui.sheets--; };
  });
  $effect(() => {
    if (open) {
      shown = true;
      if (!el.open) el.showModal();
      return;
    }
    if (el.open) el.close();
    const t = setTimeout(() => (shown = false), 450); // keep the page while it leaves
    return () => clearTimeout(t);
  });
</script>

<dialog bind:this={el} class={kind} aria-labelledby="t{id}" oncancel={(e) => { e.preventDefault(); onclose(); }}
  onpointerdown={(e) => { if (e.target === el) onclose(); }}>
  {#if shown || open}
    <div class="page">
      {#if kind === 'card'}<Metal size="m" crest="both" />{:else}
        <span class="over"><Band edge="top" /></span><span class="beside"><Band edge="left" /></span>
        <i class="crown" aria-hidden="true" style:background-image={`url("${pick(crown)}")`} style:width="{crown.w}px" style:height="{crown.h}px" style:top="{-1 - crown.line}px"></i>
      {/if}
      <header><h2 id="t{id}">{title}</h2>{#if kind === 'sheet'}<TextButton icon="close" label="Close" onclick={onclose} />{/if}</header>
      <Rule />
      {@render children()}
    </div>
  {/if}
</dialog>

<style>
  dialog {
    border: 0; padding: 0; color: inherit; background: none; max-width: none; max-height: none; overscroll-behavior: contain;
    opacity: 0; transition: opacity var(--t-small), translate var(--t-reveal) var(--metal), scale var(--t-reveal) var(--metal), overlay var(--t-reveal) allow-discrete, display var(--t-reveal) allow-discrete;
  }
  dialog::backdrop { background: rgb(var(--shade) / 0.72); opacity: 0; transition: opacity var(--t-reveal), overlay var(--t-reveal) allow-discrete, display var(--t-reveal) allow-discrete; }
  dialog[open], dialog[open]::backdrop { opacity: 1; translate: 0 0; scale: 1; }
  .page {
    position: relative; padding: 18px 20px calc(24px + env(safe-area-inset-bottom)); min-height: 100%; box-sizing: border-box;
    background: radial-gradient(120% 340px at 50% 0, var(--cloth-1), transparent), linear-gradient(var(--velvet), var(--cloth-4));
  }
  header { display: flex; align-items: center; justify-content: space-between; min-height: 56px; }

  .crown { position: absolute; z-index: 1; left: 50%; translate: -50% 0; background-size: 100% 100%; pointer-events: none; filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.7)); }
  .beside { display: none; }
  /* the padding is clear: it gives the crest and foliage room to rise past the page */
  .sheet { width: 100%; margin: auto 0 0; max-height: 96dvh; padding-top: 46px; overflow: hidden auto; scroll-padding-block: 24px 130px; translate: 0 60px; }
  .card { width: min(100%, 500px); margin: auto; padding: 40px 24px; overflow: hidden auto; max-height: 100dvh; scale: 0.94; box-sizing: border-box; }
  .card .page { padding: 30px 34px 36px; isolation: isolate; background: none; }
  .card .page::before { content: ''; position: absolute; z-index: -1; inset: 13px; background: radial-gradient(120% 340px at 50% 0, var(--cloth-1), transparent), linear-gradient(var(--velvet), var(--cloth-4)); }
  .card header { justify-content: center; text-align: center; }
  @starting-style {
    dialog[open], dialog[open]::backdrop { opacity: 0; }
    .sheet[open] { translate: 0 60px; }
    .card[open] { scale: 0.94; }
  }
  @media (min-width: 720px) {
    .sheet { width: min(540px, 60vw); height: 100dvh; max-height: none; margin: 0 0 0 auto; padding: 0 0 0 8px; translate: 60px 0; }
    .sheet .page { padding: 20px 36px 36px; }
    .over, .crown { display: none; }
    .beside { display: block; }
    @starting-style { .sheet[open] { translate: 60px 0; } }
  }
</style>
