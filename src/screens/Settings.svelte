<script lang="ts">
  import Metal from '../design/Metal.svelte';
  import { say } from '../domain/dates';
  import { book } from '../state/book.svelte';
  import { saveCopy } from '../state/copy';
  import { edition } from '../state/edition.svelte';
  import { install } from '../state/install.svelte';
  import { keeper } from '../state/keeper.svelte';
  import { go } from '../state/route.svelte';
  import { settings, type Motion } from '../state/settings.svelte';
  import { hear, tune } from '../sound/hear';
  import { askTilt, canTilt } from '../state/lean';
  import { ui } from '../state/ui.svelte';
  import Courts from '../ui/Courts.svelte';
  import Emblem from '../ui/Emblem.svelte';
  import InstallButton from '../ui/InstallButton.svelte';
  import PlaqueButton from '../ui/PlaqueButton.svelte';
  import Restore from '../ui/Restore.svelte';
  import Segments from '../ui/Segments.svelte';
  import Sheet from '../ui/Sheet.svelte';
  import TextButton from '../ui/TextButton.svelte';

  let erasing = $state(false);
  const tilts = canTilt();
  async function setTilt(on: boolean) {
    settings.tilt = on;
    if (on && !(await askTilt())) { settings.tilt = false; ui.say('Your phone did not allow it. You can change this in the browser’s settings for this site.'); }
  }
  async function setSound(on: boolean) {
    settings.sound = on;
    if (on) { await tune(); hear('light', 3); }
  }
  const buzzes = 'vibrate' in navigator;
  function erase() {
    erasing = false;
    book.replace([], {});
    settings.begun = false;
    go('today');
  }
</script>

<svelte:head><title>Settings · Hestia</title></svelte:head>
<h1>Settings</h1>
<div class="cols">
  <div>
    <h2>Court</h2>
    <Courts />
    <h2>Movement</h2>
    <Segments label="Movement" bind:value={() => settings.motion, (v: Motion) => (settings.choice = v)} options={[['full', 'Full'], ['gentle', 'Gentle'], ['still', 'Still']]} />
    <p class="soft small">{{ full: 'Sparks, page turns and drifting candlelight.', gentle: 'Soft fades. No sparks, no parallax.', still: 'Changes appear at once. Nothing moves.' }[settings.motion]}</p>
    {#if tilts && settings.motion === 'full'}<div class="line top"><span>Light follows the phone</span><Segments label="Light follows the phone" bind:value={() => settings.tilt, setTilt} options={[[true, 'On'], [false, 'Off']]} /></div>{/if}
  </div>
  <div>
    <h2>Sound and touch</h2>
    <div class="line"><span>Sound<small class="soft">Wax, glass and distant bells</small></span><Segments label="Sound" bind:value={() => settings.sound, setSound} options={[[true, 'On'], [false, 'Off']]} /></div>
    {#if buzzes}<div class="line"><span>Vibration</span><Segments label="Vibration" bind:value={settings.haptics} options={[[true, 'On'], [false, 'Off']]} /></div>{/if}
    <h2>Time</h2>
    <div class="line"><span>Week begins on</span><Segments label="Week begins on" bind:value={settings.weekStart} options={[[0, 'Monday'], [6, 'Sunday']]} /></div>
    <div class="line"><span>Moon seen from</span><Segments label="Moon seen from" bind:value={settings.south} options={[[false, 'North'], [true, 'South']]} /></div>
    <h2>Your book</h2>
    {#if keeper.mode === 'sample'}<p class="note"><Metal size="b" />This is the sample book for trying the design. Changes last until you reload the page.</p>
    {:else if keeper.mode === 'off'}<p class="note"><Metal size="b" />Nothing is being saved in this window. Save a backup before you close it.</p>
    {:else}<p class="soft">Saved on this device as you go, and nowhere else. {keeper.safe ? 'This browser has promised to keep it.' : 'This browser may clear it if space runs low or you stay away for long, so save a copy now and then.'}</p>{/if}
    <p class="soft small num">{settings.backedUp ? `Last backup: ${say(settings.backedUp, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'No backup saved yet'}</p>
    <div class="acts"><PlaqueButton dark onclick={saveCopy}>Save a backup</PlaqueButton><Restore /></div>
    <TextButton icon="trash" danger onclick={() => (erasing = true)}>Erase everything</TextButton>
    {#if install.way || edition.whole || edition.ready}
      <h2>The app</h2>
      {#if install.way}<p class="soft">Open Hestia like any other app: full screen, with no browser around it.</p>{/if}
      {#if edition.whole}<p class="soft">It is all on this device, and opens without a connection.</p>{/if}
      {#if edition.ready}<p>A new version is ready. Your book stays as it is.</p>{/if}
      <div class="acts">{#if edition.ready}<PlaqueButton onclick={() => edition.turn()}>Update Hestia</PlaqueButton>{/if}<InstallButton /></div>
    {/if}
  </div>
</div>
<footer><Emblem width={150} /><p class="soft">Keep the flame</p></footer>

<Sheet kind="card" open={erasing} title="Erase everything?" onclose={() => (erasing = false)}>
  <p class="ask">Every ritual and every kept day will be removed from this device. Without a backup they cannot be brought back.</p>
  <div class="acts mid"><PlaqueButton onclick={erase}>Erase everything</PlaqueButton><TextButton onclick={() => (erasing = false)}>Keep my book</TextButton></div>
</Sheet>

<style>
  .cols { display: grid; gap: 0 72px; }
  h2 { margin: 30px 0 12px; }
  .cols > div > h2:first-child { margin-top: 18px; }
  p.small { margin-top: 10px; }
  .line { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 16px; padding: 8px 0; border-bottom: 1px solid var(--hair); }
  .line small { display: block; font-size: var(--f13); line-height: 1.3; }
  .top { margin-top: 6px; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin: 10px 0; }
  .note { position: relative; isolation: isolate; margin: 18px 6px 14px; padding: 18px 28px; }
  .note::before { content: ''; position: absolute; z-index: -1; inset: 5px; border-radius: 22px; background: linear-gradient(var(--cloth-1), var(--cloth-3)); }
  footer { display: grid; justify-items: center; gap: 2px; margin: 56px 0 12px; font: 700 var(--f21) / 1.2 var(--title); }
  .mid { justify-content: center; }
  .ask { padding-top: 14px; }
  @media (min-width: 1100px) { .cols { grid-template-columns: 1fr 1fr; } }
</style>
