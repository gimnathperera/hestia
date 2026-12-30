<script lang="ts">
  import { read, type Backup } from '../domain/backup';
  import { book } from '../state/book.svelte';
  import { settings } from '../state/settings.svelte';
  import { ui } from '../state/ui.svelte';
  import PlaqueButton from './PlaqueButton.svelte';
  import Sheet from './Sheet.svelte';
  import TextButton from './TextButton.svelte';

  let found = $state.raw<Backup | null>(null);
  let failed = $state('');
  let file: HTMLInputElement;
  const days = $derived(found ? Object.values(found.log).reduce((a, d) => a + d.size, 0) : 0);
  const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

  async function open() {
    const f = file.files?.[0];
    file.value = '';
    if (!f) return;
    failed = '';
    try { found = read(await f.text(), book.today); } catch (e) { failed = (e as Error).message; }
  }
  function restore() {
    const had = book.rituals.length > 0;
    const undo = book.replace(found!.rituals, found!.log, found!.won);
    settings.begun = true;
    settings.reminded = book.today; // the file just used is a copy
    found = null;
    ui.say('Your backup is restored.', had ? { label: 'Undo', run: undo } : undefined);
  }
</script>

<TextButton icon="open" onclick={() => file.click()}>Restore a backup</TextButton>
<input bind:this={file} type="file" accept="application/json,.json" onchange={open} hidden aria-label="Backup file" />
{#if failed}<p class="error" role="alert">{failed} Choose a file saved from this app.</p>{/if}

<Sheet kind="card" open={found !== null} title="Restore this backup?" onclose={() => (found = null)}>
  <p class="ask num">{count(found?.rituals.length ?? 0, 'ritual')} and {count(days, 'kept day')}{found?.from === 'first version' ? ', from the first version of the app' : ''}.{book.rituals.length ? ' They will replace the book that is open now.' : ''}</p>
  <ul class="ask soft">{#each found?.rituals.slice(0, 5) ?? [] as r (r.id)}<li>{r.name}</li>{/each}{#if (found?.rituals.length ?? 0) > 5}<li>and {found!.rituals.length - 5} more</li>{/if}</ul>
  <div class="acts"><PlaqueButton onclick={restore}>Restore backup</PlaqueButton><TextButton onclick={() => (found = null)}>Cancel</TextButton></div>
</Sheet>

<style>
  .ask { padding-top: 14px; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 12px; margin: 10px 0; }
  .error { flex-basis: 100%; color: var(--danger); font-size: var(--f15); }
</style>
