<script lang="ts">
  import { flip } from 'svelte/animate';
  import { tick } from 'svelte';
  import OrnateFrame from '../design/OrnateFrame.svelte';
  import Icon from '../design/Icon.svelte';
  import { say } from '../domain/dates';
  import { ruleOn, sayRule, type Ritual } from '../domain/rituals';
  import { book } from '../state/book.svelte';
  import { settings } from '../state/settings.svelte';
  import { ui } from '../state/ui.svelte';
  import Medallion from '../ui/Medallion.svelte';
  import PlaqueButton from '../ui/PlaqueButton.svelte';
  import Sheet from '../ui/Sheet.svelte';
  import TextButton from '../ui/TextButton.svelte';

  let ordering = $state(false);
  let doomed = $state<Ritual | null>(null);
  let list = $state<HTMLElement>();
  let held = $state<{ id: string; y: number; dy: number } | null>(null);
  let said = $state('');

  function move(id: string, by: number, focus = '') {
    const at = book.active.findIndex((r) => r.id === id);
    book.place(id, at + by);
    said = `${book.find(id)!.name}, position ${book.active.findIndex((r) => r.id === id) + 1} of ${book.active.length}`;
    if (focus) void tick().then(() => {
      const row = list?.querySelector(`[data-id="${CSS.escape(id)}"]`);
      (row?.querySelector<HTMLButtonElement>(`${focus}:not(:disabled)`) ?? row?.querySelector<HTMLButtonElement>('.grip'))?.focus();
    });
  }
  function drag(e: PointerEvent) {
    if (!held || !list) return;
    held.dy = e.clientY - held.y;
    const id = held.id;
    const rows = [...list.querySelectorAll<HTMLElement>('[data-id]')];
    const at = rows.findIndex((r) => r.dataset.id === id);
    const step = rows.length > 1 ? rows[1].offsetTop - rows[0].offsetTop : 1;
    const by = held.dy > step * 0.6 && at < rows.length - 1 ? 1 : held.dy < -step * 0.6 && at > 0 ? -1 : 0;
    if (by) { move(id, by); held.y += by * step; held.dy -= by * step; }
  }
  function destroy() {
    const r = doomed!;
    doomed = null;
    ui.say(`“${r.name}” and its history are deleted.`, { label: 'Undo', run: book.remove(r.id) });
  }
</script>

<svelte:head><title>Rituals · Hestia</title></svelte:head>
<header>
  <div><h1>Your rituals</h1><p class="soft small num">{book.active.length} active{book.archived.length ? `, ${book.archived.length} archived` : ''}</p></div>
  <span>
    {#if book.active.length > 1}<TextButton aria-pressed={ordering} onclick={() => (ordering = !ordering)}>{ordering ? 'Done' : 'Reorder'}</TextButton>{/if}
    <a class="gear" href="#/settings" aria-label="Settings" title="Settings"><Icon name="settings" /></a>
  </span>
</header>
<p class="unseen" aria-live="polite">{said}</p>

<ul bind:this={list} class={{ ordering }}>
  {#each book.active as r, i (r.id)}
    <li data-id={r.id} class={['rise', { held: held?.id === r.id }]} style:--i={i} style:--dy="{held?.id === r.id ? held.dy : 0}px" animate:flip={{ duration: held || settings.motion === 'still' ? 0 : 240 }}>
      <OrnateFrame size="s" crest="top">
        <div class="row">
          {#if ordering}
            <button type="button" class="grip" aria-label="Drag {r.name}, or use the arrow keys"
              onpointerdown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); held = { id: r.id, y: e.clientY, dy: 0 }; }} onpointermove={drag} onpointerup={() => (held = null)} onpointercancel={() => (held = null)}
              onkeydown={(e) => { const by = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (by) { e.preventDefault(); move(r.id, by, '.grip'); } }}><Icon name="grip" /></button>
            <span class="words"><strong>{r.name}</strong></span>
            <TextButton class="u" icon="up" label="Move {r.name} up" disabled={i === 0} onclick={() => move(r.id, -1, '[aria-label$=" up"]')} />
            <TextButton class="d" icon="down" label="Move {r.name} down" disabled={i === book.active.length - 1} onclick={() => move(r.id, 1, '[aria-label$=" down"]')} />
          {:else}
            <a href="#/ritual/{r.id}"><Medallion symbol={r.symbol} size={58} /><span class="words"><strong>{r.name}</strong><small class="soft">{sayRule(ruleOn(r, book.today))} · {r.category}</small></span></a>
            <TextButton icon="edit" label="Edit {r.name}" onclick={() => (ui.inscribing = r.id)} />
          {/if}
        </div>
      </OrnateFrame>
    </li>
  {/each}
</ul>
{#if !book.active.length}<p class="none soft">No active rituals. Write one to begin.</p>{/if}
{#if !ordering}<div class="new"><PlaqueButton onclick={() => (ui.inscribing = 'new')}>New ritual</PlaqueButton></div>{/if}

{#if book.archived.length}
  <h2>Archived</h2>
  <ul class="old">
    {#each book.archived as r (r.id)}
      <li><Medallion symbol={r.symbol} size={48} lit={false} /><span class="words"><strong>{r.name}</strong><small class="soft num">Archived {say(r.archivedOn!, { day: 'numeric', month: 'long' })}</small></span>
        <TextButton icon="restore" label="Restore {r.name}" onclick={() => { book.restore(r.id); ui.say(`“${r.name}” is back in your day.`); }} />
        <TextButton icon="trash" danger label="Delete {r.name}" onclick={() => (doomed = r)} /></li>
    {/each}
  </ul>
{/if}

<Sheet kind="card" open={doomed !== null} title="Delete this ritual?" onclose={() => (doomed = null)}>
  <p class="ask">“{doomed?.name}” and every day you kept it will be removed from your book.</p>
  <div class="actions"><PlaqueButton onclick={destroy}>Delete ritual</PlaqueButton><TextButton onclick={() => (doomed = null)}>Keep it</TextButton></div>
</Sheet>

<style>
  header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; margin-bottom: 18px; }
  header span { display: flex; align-items: center; }
  h2 { margin: 36px 0 6px; }
  .gear { display: grid; place-items: center; width: 48px; height: 48px; }
  ul { display: grid; gap: 18px; }
  ul:not(.old) { margin-top: 30px; }
  li { position: relative; }
  .held { z-index: 3; filter: drop-shadow(0 16px 18px #000) brightness(1.150); transform: translateY(var(--dy)) rotate(-0.500deg) scale(1.015) !important; }
  .row { display: flex; align-items: center; gap: 4px; min-height: 60px; }
  .row a { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; min-height: 60px; color: inherit; text-decoration: none; }
  .words { flex: 1; min-width: 0; display: grid; gap: 2px; padding-block: 13px 10px; }
  strong { font: 700 var(--f21) / 1.100 var(--title); overflow-wrap: anywhere; }
  small { font-size: var(--f13); line-height: 1.300; }
  .grip { width: 48px; height: 48px; flex: none; display: grid; place-items: center; border: 0; background: none; color: var(--gold); touch-action: none; cursor: grab; }
  .grip:active { cursor: grabbing; }
  .new { display: grid; justify-items: center; margin-top: 20px; }
  .none { padding: 24px 0; text-align: center; }
  .old { gap: 0; }
  .old li { display: flex; align-items: center; gap: 10px; min-height: 68px; border-bottom: 1px solid var(--hair); }
  .ask { padding: 16px 0; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 12px; }
  @media (min-width: 720px) { .gear { display: none; } }
  @media (min-width: 1100px) { ul:not(.old) { grid-template-columns: 1fr; max-width: 760px; } .old { max-width: 760px; } .new { max-width: 760px; } header { max-width: 760px; } }
</style>
