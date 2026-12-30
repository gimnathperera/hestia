<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { innerHeight, innerWidth } from 'svelte/reactivity/window';
  import { court } from './state/court.svelte';
  import { pick } from './design/pick';
  import Calendar from './screens/Calendar.svelte';
  import History from './screens/History.svelte';
  import Reliquary from './screens/Reliquary.svelte';
  import Ritual from './screens/Ritual.svelte';
  import Rituals from './screens/Rituals.svelte';
  import Settings from './screens/Settings.svelte';
  import Today from './screens/Today.svelte';
  import Unopened from './screens/Unopened.svelte';
  import Welcome from './screens/Welcome.svelte';
  import { startGlints } from './motion/glint';
  import { tune } from './sound/hear';
  import { book } from './state/book.svelte';
  import { edition } from './state/edition.svelte';
  import { suggestCopy } from './state/copy';
  import { keeper } from './state/keeper.svelte';
  import { route } from './state/route.svelte';
  import { settings } from './state/settings.svelte';
  import { ui } from './state/ui.svelte';
  import Backdrop from './ui/Backdrop.svelte';
  import Ceremony from './ui/Ceremony.svelte';
  import InscribeSheet from './ui/InscribeSheet.svelte';
  import Nav from './ui/Nav.svelte';
  import Notices from './ui/Notices.svelte';
  import Threshold from './ui/Threshold.svelte';

  const screens = { today: Today, calendar: Calendar, history: History, rituals: Rituals, reliquary: Reliquary, ritual: Ritual, settings: Settings, welcome: Welcome, unopened: Unopened };
  /** A new or erased book always opens on the welcome, whatever the address says. */
  const at = $derived(keeper.mode === 'failed' ? 'unopened' : !settings.begun && !book.rituals.length ? 'welcome' : route.screen);
  const bare = $derived(at === 'welcome' || at === 'unopened');
  const Screen = $derived(screens[at]);
  const n = Math.min(12, Math.max(1, book.vows(book.today).length)) as 5;
  const tall = (innerWidth.current ?? 0) < (innerHeight.current ?? 0);
  const urls = [pick(court.art[tall ? 'scene-tall' : 'scene-wide'], undefined, 2), pick(court.art['frame-s']), pick(court.art['crest-s-top']), pick(court.art['brand-seal'], 180), pick(court.art[`rose-${n}-dark`], 320, 2), pick(court.art[`rose-${n}-lit`], 320, 2), pick(court.art[`rose-${n}-normal`], 320, 2)];
  const KEY = 'rituals-opened';
  // svelte-ignore state_referenced_locally
  let opening = $state(at === 'welcome' && !sessionStorage.getItem(KEY) && settings.motion !== 'still');

  $effect.pre(() => { document.documentElement.dataset.motion = settings.motion; });
  $effect(() => { ui.screenIsToday = at === 'today'; });
  // svelte-ignore state_referenced_locally
  let was = at;
  $effect(() => {
    if (bare !== (was === 'welcome' || was === 'unopened')) { scrollTo(0, 0); void tick().then(() => document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })); }
    was = at;
  });
  onMount(() => { book.settle(); suggestCopy(); void edition.start(); return startGlints(); });
  $effect(() => { if (court.id) void edition.stock(); }); // a new court is kept as soon as it is chosen
  /** Told once, and never over a form, a ceremony or a book that a reload would lose. */
  let told = false;
  $effect(() => {
    if (told || !edition.ready || opening || ui.sheets || ui.ceremonies.length || keeper.mode === 'off') return;
    told = true;
    untrack(() => ui.say('A new version of Hestia is ready.', { label: 'Update', run: () => void edition.turn() }, true));
  });
  $effect(() => { if (settings.sound) void tune().catch(() => {}); }); // at hand before the first press
</script>

<Backdrop ratio={book.score(book.today).ratio} />
{#if !bare}<Nav />{/if}
<main tabindex="-1" class={{ bare }}>
  <div>{#key bare ? at : route.screen + route.arg}<Screen />{/key}</div>
</main>
<InscribeSheet />
<Notices />
<Ceremony />
{#if opening}<Threshold {urls} ondone={() => { opening = false; sessionStorage.setItem(KEY, '1'); }} />{/if}

<style>
  main { padding: calc(14px + env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) calc(var(--bar) + env(safe-area-inset-bottom) + 44px) max(16px, env(safe-area-inset-left)); }
  main { overflow-x: clip; } /* the moon enters from beyond the page */
  main > div { max-width: 660px; margin: auto; }
  /* the page steps back while the hall itself speaks */
  main { transition: opacity 500ms; }
  :global(:root[data-ceremony]) main { opacity: 0; }
  .bare { padding-bottom: 32px; }
  @media (min-width: 720px) {
    main:not(.bare) { padding: calc(32px + env(safe-area-inset-top)) 40px 56px calc(var(--rail-w) + env(safe-area-inset-left) + 40px); }
  }
  @media (min-width: 1100px) { main:not(.bare) > div { max-width: 1160px; } main:not(.bare) { padding-inline: calc(var(--rail-w) + 56px) 56px; } }
</style>
