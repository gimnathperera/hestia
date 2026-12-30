<script lang="ts">
  import Icon from '../design/Icon.svelte';
  import OrnateFrame from '../design/OrnateFrame.svelte';
  import { SYMBOLS } from '../domain/rituals';
  import { SIGILS } from '../domain/sigils';
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { settings, type Motion } from '../state/settings.svelte';
  import Candles from '../ui/Candles.svelte';
  import Courts from '../ui/Courts.svelte';
  import Emblem from '../ui/Emblem.svelte';
  import Mark from '../ui/Mark.svelte';
  import GemDay from '../ui/GemDay.svelte';
  import Medallion from '../ui/Medallion.svelte';
  import MoonPhase from '../ui/MoonPhase.svelte';
  import NoticeCard from '../ui/NoticeCard.svelte';
  import PlaqueButton from '../ui/PlaqueButton.svelte';
  import RoseWindow from '../ui/RoseWindow.svelte';
  import Rule from '../ui/Rule.svelte';
  import SealButton from '../ui/SealButton.svelte';
  import Segments from '../ui/Segments.svelte';
  import TextButton from '../ui/TextButton.svelte';
  import Elixir from '../ui/Elixir.svelte';

  let petals = $state(6);
  let kept = $state([true, true, false, true, false, false, false, false, false, false, false, false]);
  let width = $state(720);
  let level = $state(64);
  let sealed = $state(true);
  const COLOURS = ['abyss', 'velvet', 'raised', 'gold-shadow', 'gold', 'gold-light', 'glass-dark', 'glass', 'glass-lit', 'ink', 'ink-soft'];
  $effect.pre(() => { document.documentElement.dataset.motion = settings.motion; });
</script>

<svelte:head><title>Hestia: design system</title></svelte:head>
<main>
  <header><h1>Design system</h1><p class="soft">Every component, in every state, in every court. <a href="/">Open the app</a></p></header>

  <section>
    <h2>Courts and sign</h2>
    <Courts />
    <div class="row"><Emblem width={220} /><Mark size={96} /><Mark size={48} /><Mark size={32} /><Mark size={16} /></div>
  </section>

  <section>
    <h2>Colour and type</h2>
    <ul class="colours">{#each COLOURS as c (c)}<li><i style:background="var(--{c})"></i><span>{c}</span></li>{/each}</ul>
    <p class="gothic">Grenze Gotisch 1234567890</p><p class="corm">Cormorant for titles and ritual names</p><p>Alegreya Sans for everything you read or press. 1234567890</p>
  </section>

  <section>
    <h2>Rose window</h2>
    <label>Rituals <input type="range" min="1" max="12" bind:value={petals} /> <output class="num">{petals}</output></label>
    <div class="rose"><RoseWindow lit={kept.slice(0, petals)} /></div>
    <div class="row">{#each { length: petals }, i (i)}<SealButton kept={kept[i]} label="Petal {i + 1}" onpress={() => (kept[i] = !kept[i])} />{/each}</div>
  </section>

  <section>
    <h2>Buttons</h2>
    <div class="row">
      <PlaqueButton>Primary</PlaqueButton><PlaqueButton disabled>Disabled</PlaqueButton><PlaqueButton dark>Secondary</PlaqueButton>
      <TextButton>Text</TextButton><TextButton icon="archive">With icon</TextButton><TextButton icon="trash" danger>Danger</TextButton><TextButton icon="edit" label="Edit" /><TextButton icon="left" label="Back" disabled />
      <SealButton kept={sealed} label="Press the seal" onpress={() => (sealed = !sealed)} /><SealButton kept={false} disabled label="Disabled seal" onpress={() => {}} />
      <Segments label="Movement" bind:value={() => settings.motion, (v: Motion) => (settings.choice = v)} options={[['full', 'Full'], ['gentle', 'Gentle'], ['still', 'Still']]} />
    </div>
    <div class="row">{#each ['today', 'calendar', 'history', 'rituals', 'settings', 'edit', 'archive', 'restore', 'trash', 'save', 'open', 'grip', 'check', 'plus', 'minus', 'close'] as const as n (n)}<Icon name={n} />{/each}</div>
  </section>

  <section>
    <h2>Light and time</h2>
    <div class="row">{#each [null, 0, 0.25, 0.5, 0.8, 1] as r (r)}<GemDay ratio={r} size={40} />{/each}</div>
    <div class="row">{#each [0, 0.08, 0.17, 0.25, 0.36, 0.5, 0.64, 0.75, 0.9] as p (p)}<MoonPhase phase={p} size={64} />{/each}</div>
    <Candles lit={[true, true, false, true, false, true]} />
    <label>Flask <input type="range" min="0" max="100" bind:value={level} /></label>
    <Elixir level={level / 100} size={260} />
  </section>

  <section>
    <h2>Medallions and sigils</h2>
    <div class="row">{#each SYMBOLS as s (s)}<Medallion symbol={s} size={96} />{/each}</div>
    <div class="row">{#each SIGILS as s (s.id)}<img src={pick(court.art[`sigil-${s.id}`], 120)} width="120" height="120" alt={s.name} loading="lazy" />{/each}</div>
  </section>

  <section>
    <h2>System states</h2>
    <NoticeCard text="You are offline. Everything still works, and stays on this device." ondismiss={() => {}} />
    <NoticeCard text="A new edition is ready." action="Turn the page" onaction={() => {}} ondismiss={() => {}} />
    <NoticeCard text="This browser will not keep your book. Leave private browsing, or save a backup before you close." action="Save backup" onaction={() => {}} />
    <NoticeCard text="“Evening journal” is archived. Its history is kept." action="Undo" onaction={() => {}} ondismiss={() => {}} />
    <div class="inset"><OrnateFrame size="m"><h3>Keep your book close</h3><p class="soft">Install Hestia to open it like any app and protect its storage. On iPhone: Share, then Add to Home Screen.</p></OrnateFrame></div>
  </section>

  <section>
    <h2>Frames at any width</h2>
    <label>Width <input type="range" min="320" max="1100" bind:value={width} /> <output class="num">{width} px</output></label>
    <div class="frames" style:width="{width}px">
      <OrnateFrame size="m" crest="both"><h3>Noble</h3><p>Panels, pages and dialogs. Corners hold their shape, the vine repeats, and the text keeps clear of the metal.</p></OrnateFrame>
      <OrnateFrame size="s" crest="top"><div class="inrow"><h3>Common</h3><p>Ritual rows and cards.</p></div></OrnateFrame>
    </div>
  </section>
  <Rule />
</main>

<style>
  main { max-width: 1160px; margin: auto; padding: 32px 16px 96px; display: grid; gap: 64px; overflow-x: clip; }
  section { min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; justify-items: start; }
  h1 { font-size: var(--f52); } h2 { font-size: var(--f36); }
  .colours { display: flex; flex-wrap: wrap; gap: 14px; font-size: var(--f13); }
  .colours i { display: block; width: 84px; height: 56px; border-radius: 6px; box-shadow: 0 0 0 1px var(--gold-shadow); }
  .gothic { font: 500 var(--f52) / 1 var(--gothic); color: var(--gold-light); }
  .corm { font: 700 var(--f27) / 1.200 var(--title); }
  .rose { width: min(100%, 460px); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
  label { display: flex; gap: 12px; align-items: center; min-height: 48px; }
  input { accent-color: var(--gold); width: min(300px, 45vw); }
  .frames { display: grid; gap: 72px; max-width: 100%; margin-top: 60px; padding: 0 24px; box-sizing: border-box; }
  .inset { width: 100%; box-sizing: border-box; padding: 14px; }
  .inrow { padding: 10px 60px; }
</style>
