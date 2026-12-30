<script lang="ts">
  import OrnateFrame from '../design/OrnateFrame.svelte';
  import type { Ritual, Streak } from '../domain/rituals';
  import Medallion from './Medallion.svelte';
  import SealButton from './SealButton.svelte';
  let { ritual, kept, streak, onpress, i = 0 }: { ritual: Ritual; kept: boolean; streak: Streak; onpress: (el: HTMLElement) => void; i?: number } = $props();
  const run = $derived(streak.current > 1 ? `${streak.current} ${streak.unit}s running` : streak.current === 1 && kept ? 'A new run begins' : '');
</script>

<li class={['rise', { kept }]} style:--i={i}>
  <OrnateFrame size="s" crest="top">
    <div class="row">
      <a href="#/ritual/{ritual.id}">
        <Medallion symbol={ritual.symbol} size={58} lit={kept} />
        <span class="words"><strong>{ritual.name}</strong><small class="num">{run || ritual.note || ritual.category}</small></span>
      </a>
      <SealButton {kept} {onpress} label="{ritual.name}, kept" />
    </div>
  </OrnateFrame>
</li>

<style>
  li { --row: linear-gradient(90deg, var(--cloth-3), var(--cloth-4)); }
  li.kept { --row: radial-gradient(70% 160% at 92% 50%, rgb(var(--tint) / 0.46), transparent), linear-gradient(90deg, var(--cloth-1), var(--cloth-2)); }
  .row { display: flex; align-items: center; gap: 8px; }
  a { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; min-height: 60px; color: inherit; text-decoration: none; }
  .words { min-width: 0; display: grid; gap: 3px; padding-block: 13px 10px; }
  strong { font: 700 min(var(--f21), 7vw) / 1.08 var(--title); color: var(--ink); text-wrap: balance; overflow-wrap: anywhere; }
  .kept strong { color: var(--gold-light); }
  small { font-size: var(--f13); line-height: 1.25; color: var(--ink-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
