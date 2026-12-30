<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import { innerHeight } from 'svelte/reactivity/window';
  import Icon from '../design/Icon.svelte';
  import { sayRule } from '../domain/rituals';
  import { book, type Draft } from '../state/book.svelte';
  import { keeper } from '../state/keeper.svelte';
  import { go } from '../state/route.svelte';
  import { settings } from '../state/settings.svelte';
  import { ui } from '../state/ui.svelte';
  import Courts from '../ui/Courts.svelte';
  import InstallButton from '../ui/InstallButton.svelte';
  import Emblem from '../ui/Emblem.svelte';
  import Medallion from '../ui/Medallion.svelte';
  import PlaqueButton from '../ui/PlaqueButton.svelte';
  import Restore from '../ui/Restore.svelte';
  import TextButton from '../ui/TextButton.svelte';

  const IDEAS: Draft[] = [
    { name: 'Morning meditation', note: 'Ten quiet minutes', category: 'Mind', symbol: 'sun', rule: { kind: 'daily' } },
    { name: 'Read before bed', note: 'Any book, no screens', category: 'Mind', symbol: 'moon', rule: { kind: 'daily' } },
    { name: 'Move your body', note: 'A walk counts', category: 'Body', symbol: 'swords', rule: { kind: 'daily' } },
    { name: 'Drink enough water', note: '', category: 'Body', symbol: 'chalice', rule: { kind: 'daily' } },
    { name: 'Deep work', note: 'One hour, door closed', category: 'Craft', symbol: 'tower', rule: { kind: 'weekdays', days: [0, 1, 2, 3, 4] } },
    { name: 'Write three lines', note: '', category: 'Reflection', symbol: 'quill', rule: { kind: 'daily' } },
    { name: 'Call someone you love', note: '', category: 'Daily life', symbol: 'flame', rule: { kind: 'weekly', times: 2 } },
  ];
  let step = $state(0);
  let heading: HTMLElement | undefined = $state();
  const chosen = new SvelteSet<number>();
  const lit = $derived([...chosen].map(() => true));
  $effect(() => { if (step) heading?.focus(); });

  function begin(own = false) {
    [...chosen].sort((a, b) => a - b).forEach((i) => book.add(IDEAS[i]));
    settings.begun = true;
    ui.day = null;
    void keeper.protect();
    go('today');
    if (own) ui.inscribing = 'new';
  }
</script>

<svelte:head><title>Welcome · Hestia</title></svelte:head>
<div class="page">
  {#key step}
    <div class="leaf">
      {#if step === 0}
        <Emblem width={Math.max(132, Math.min(220, Math.round((innerHeight.current ?? 844) * 0.24)))} />
        <h1>A window lit by the promises you keep</h1>
        <p class="soft">Each ritual is a petal of coloured glass. Keep it, and it burns. Your book stays on this device: no account, no server.</p>
        <PlaqueButton onclick={() => (step = 1)}>Open the book</PlaqueButton>
        <div class="also"><Restore /><InstallButton plain /></div>
      {:else if step === 1}
        <h1 tabindex="-1" bind:this={heading}>Choose your court</h1>
        <p class="soft">The metal, the glass and the light. You can change it whenever you like.</p>
        <Courts />
        <PlaqueButton onclick={() => (step = 2)}>Continue</PlaqueButton>
      {:else}
        <h1 tabindex="-1" bind:this={heading}>Make your first vows</h1>
        <p class="soft">Choose up to three. Small ones last longest.</p>
        <ul>
          {#each IDEAS as d, i (d.name)}
            <li><button type="button" aria-pressed={chosen.has(i)} disabled={!chosen.has(i) && chosen.size >= 3} onclick={() => (chosen.has(i) ? chosen.delete(i) : chosen.add(i))}>
              <Medallion symbol={d.symbol} size={48} lit={chosen.has(i)} /><span><strong>{d.name}</strong><small class="soft">{sayRule(d.rule)}</small></span><i>{#if chosen.has(i)}<Icon name="check" size={20} />{/if}</i></button></li>
          {/each}
        </ul>
        <p class="unseen" aria-live="polite">{lit.length} chosen</p>
        <PlaqueButton disabled={!chosen.size} onclick={() => begin()}>Begin</PlaqueButton>
        <TextButton icon="edit" onclick={() => begin(true)}>Write my own instead</TextButton>
      {/if}
    </div>
  {/key}
  <ol aria-label="Step {step + 1} of 3">{#each [0, 1, 2] as i (i)}<li class={{ on: i <= step }}></li>{/each}</ol>
</div>

<style>
  .page { min-height: calc(100svh - 48px); display: grid; align-content: center; justify-items: center; gap: 22px; max-width: 480px; margin: auto; text-align: center; }
  .leaf { width: 100%; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 14px; animation: rise var(--t-page) var(--metal); }
  .also { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 8px; }
  .leaf > :global(fieldset) { width: 100%; margin: 8px 0; }
  ul { width: 100%; }
  ul button { width: 100%; min-height: 66px; display: flex; align-items: center; gap: 12px; padding: 4px 6px; border: 0; border-bottom: 1px solid var(--hair); background: none; text-align: left; transition: background-color var(--t-small); }
  ul button[aria-pressed='true'] { background: linear-gradient(90deg, transparent, rgb(var(--tint) / 0.350)); }
  ul button:disabled { opacity: 0.550; }
  ul span { flex: 1; display: grid; }
  strong { font: 700 var(--f21) / 1.150 var(--title); }
  small { font-size: var(--f13); }
  i { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; border: 1.500px solid var(--gold); color: var(--on-glass); }
  [aria-pressed='true'] i { background: var(--glass); border-color: var(--gold-light); }
  ol { display: flex; gap: 16px; }
  ol li { width: 10px; height: 10px; rotate: 45deg; border: 1px solid var(--gold); background: var(--glass-dark); transition: background-color var(--t-page); }
  ol .on { background: var(--glass-lit); box-shadow: 0 0 10px rgb(var(--glow) / 0.600); }
</style>
