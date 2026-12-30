<script lang="ts">
  import { tick } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import Rule from '../ui/Rule.svelte';
  import { say, shift, weekOf } from '../domain/dates';
  import { moon } from '../domain/moon';
  import { consistency, streak, type Ritual } from '../domain/rituals';
  import { centre, embers, fly } from '../motion/sparks';
  import { hear } from '../sound/hear';
  import { book } from '../state/book.svelte';
  import { buzz, settings } from '../state/settings.svelte';
  import { ui } from '../state/ui.svelte';
  import Band from '../design/Band.svelte';
  import Candles from '../ui/Candles.svelte';
  import GemDay from '../ui/GemDay.svelte';
  import MiniDial from '../ui/MiniDial.svelte';
  import MoonPhase from '../ui/MoonPhase.svelte';
  import PlaqueButton from '../ui/PlaqueButton.svelte';
  import RitualRow from '../ui/RitualRow.svelte';
  import RoseWindow from '../ui/RoseWindow.svelte';
  import TextButton from '../ui/TextButton.svelte';
  import Elixir from '../ui/Elixir.svelte';

  const day = $derived(ui.day ?? book.today);
  const isToday = $derived(day === book.today);
  const isFuture = $derived(day > book.today);
  const vows = $derived(book.vows(day));
  const optional = $derived(book.optional(day));
  const phase = $derived(moon(day));
  const level = $derived(consistency(book.rituals, book.log, book.today));

  /** Saved already, but the spark has not reached the glass yet. */
  const inFlight = new SvelteSet<string>();
  const lit = $derived(vows.map((r) => book.isKept(r.id, day) && !inFlight.has(r.id)));
  const done = $derived(vows.filter((r) => book.isKept(r.id, day)).length);

  let rose: RoseWindow;
  let mini: HTMLElement;
  let hero: HTMLElement;
  let roseSeen = $state(true);
  $effect(() => {
    const eye = new IntersectionObserver(([e]) => (roseSeen = e.isIntersecting), { rootMargin: '-90px 0px 0px' });
    eye.observe(hero);
    return () => eye.disconnect();
  });

  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async function press(r: Ritual, el: HTMLElement) {
    const on = day;
    const { kept: now, struck } = book.toggle(r.id, on); // saved first: nothing below can lose it
    buzz(now ? [12, 40, 18] : 8);
    hear(now ? 'seal' : 'unseal');
    const i = book.vows(on).findIndex((v) => v.id === r.id);
    if (now && settings.motion === 'full') {
      inFlight.add(r.id);
      await tick();
      await pause(170); // wax spreads
      if (day === on && el.isConnected && i >= 0) await fly(centre(el), roseSeen ? rose.petalAt(i) : centre(mini));
      inFlight.delete(r.id);
    }
    if (now && book.isKept(r.id, on)) hear('light', Math.max(0, i));
    if (!now) return;
    const sigils = () => { for (const id of struck) if (book.won[id]) ui.celebrate({ kind: 'sigil', id }); };
    if (on !== book.today) return sigils();
    const score = book.score(on);
    if (score.total && score.done === score.total && !inFlight.size && settings.honoured !== on) {
      settings.honoured = on;
      if (settings.motion === 'full') await pause(520);
      if (book.score(on).done < score.total) return;
      if (settings.motion === 'full' && ui.screenIsToday) { rose?.bloom(); embers(roseSeen ? centre(rose.element()) : { x: innerWidth / 2, y: innerHeight * 0.6 }); }
      ui.celebrate({ kind: 'day' });
    }
    sigils();
  }

  const open = (d: string) => { ui.day = d === book.today ? null : d; };
  let grab: { x: number; y: number } | null = null;
  function release(e: PointerEvent) {
    if (!grab) return;
    const dx = e.clientX - grab.x;
    if (Math.abs(dx) > 56 && Math.abs(dx) > 1.6 * Math.abs(e.clientY - grab.y)) open(shift(day, dx > 0 ? -1 : 1));
    grab = null;
  }
</script>

<svelte:head><title>{isToday ? 'Today' : say(day, { day: 'numeric', month: 'long' })} · Hestia</title></svelte:head>

<div class={['condensed', { show: !roseSeen }]} aria-hidden="true">
  <Band edge="bottom" />
  <span bind:this={mini}><MiniDial {lit} /></span>
  <strong>{say(day, { weekday: 'long' })}</strong>
  <span class="num soft">{done} of {vows.length}</span>
</div>

<div class="book">
  <header>
    <b class="numeral">{say(day, { day: 'numeric' })}</b>
    <div>
      <h1>{isToday ? 'Today' : say(day, { weekday: 'long' })}</h1>
      <p class="soft small">{isToday ? say(day, { weekday: 'long' }) + ', ' : ''}{say(day, day.slice(0, 4) === book.today.slice(0, 4) ? { month: 'long' } : { month: 'long', year: 'numeric' })}</p>
    </div>
    <span class="moon"><MoonPhase phase={phase.phase} size={44} /><small>{phase.name}</small></span>
  </header>

  <section class="hero" aria-label="Progress" bind:this={hero} onpointerdown={(e) => (grab = { x: e.clientX, y: e.clientY })} onpointerup={release} onpointercancel={() => (grab = null)}>
    <TextButton icon="left" label="Previous day" onclick={() => open(shift(day, -1))} />
    <div class="window"><RoseWindow bind:this={rose} {lit} /></div>
    <TextButton icon="right" label="Next day" onclick={() => open(shift(day, 1))} />
    {#if !isToday}<div class="back"><TextButton onclick={() => open(book.today)}>Return to today</TextButton></div>{/if}
  </section>

  <section class="vows" aria-labelledby="vows">
    {#if vows.length || optional.length}
      <div class="head">
        <h2 id="vows">{isToday ? 'Today’s vows' : 'The day’s vows'}</h2>
        <p class="num soft" aria-live="polite">{done} of {vows.length} kept</p>
      </div>
      <ul>
        {#each vows as r, i (r.id)}
          <RitualRow ritual={r} {i} kept={book.isKept(r.id, day)} streak={streak(r, book.log, book.today)} onpress={(el) => (isFuture ? ui.say('This day has not come yet.') : press(r, el))} />
        {/each}
      </ul>
      {#if optional.length}
        <h3>Any day this week</h3>
        <ul>
          {#each optional as r, i (r.id)}
            <RitualRow ritual={r} i={i + vows.length} kept={false} streak={streak(r, book.log, book.today)} onpress={(el) => (isFuture ? ui.say('This day has not come yet.') : press(r, el))} />
          {/each}
        </ul>
      {/if}
    {:else if book.active.length}
      <div class="empty"><h2 id="vows">A day of rest</h2><p class="soft">Nothing is asked of this day.</p></div>
    {:else}
      <div class="empty">
        <h2 id="vows">The page is blank</h2>
        <p class="soft">Write your first ritual and a petal will appear in the window.</p>
        <PlaqueButton onclick={() => (ui.inscribing = 'new')}>New ritual</PlaqueButton>
      </div>
    {/if}
  </section>

  <section class="week" aria-label="This week">
    <Rule />
    <ol>
      {#each weekOf(day, settings.weekStart) as d (d)}
        {const s = $derived(book.score(d))}
        <li>
          <button type="button" aria-current={d === day ? 'date' : undefined} onclick={() => open(d)}>
            <span class="unseen">{say(d, { weekday: 'long', day: 'numeric', month: 'long' })}, {d > book.today ? 'still to come' : s.total ? `${s.done} of ${s.total} kept` : 'nothing asked'}</span><span aria-hidden="true">{say(d, { weekday: 'short' })}</span><GemDay ratio={d > book.today || !s.total ? null : s.ratio} size={30} /><span class="num" aria-hidden="true">{say(d, { day: 'numeric' })}</span>
          </button>
        </li>
      {/each}
    </ol>
  </section>

  <section class="keep" aria-label="Last 30 days">
    <Elixir {level} size={184} />
    <div>
      <h2>Constancy</h2>
      <p class="soft">You kept <b class="num">{Math.round(level * 100)}%</b> of your vows over the last 30 days.</p>
      <a href="#/history">See your history</a>
    </div>
  </section>

  {#if vows.length}<section class="altar" aria-hidden="true"><Candles {lit} /></section>{/if}
</div>

<style>
  .book { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; }
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; }
  .numeral { font: 500 min(4.25rem, 21vw) / 0.9 var(--gothic); color: var(--gold-light); text-shadow: 0 2px 0 var(--cloth-1), 0 0 26px rgb(var(--flame) / 0.4); }
  header div { flex: 1 1 min-content; min-width: 0; }
  .moon { display: grid; justify-items: center; gap: 4px; text-align: center; }
  .moon small { font-size: var(--f13); line-height: 1.1; color: var(--ink-soft); max-width: 11ch; }

  .hero { position: relative; display: flex; align-items: end; justify-content: center; touch-action: pan-y; margin-top: 4px; }
  .window { width: min(38svh, 74vw, 460px); min-width: 210px; margin-inline: -26px; }
  .hero > :global(button) { z-index: 1; }
  .back { position: absolute; bottom: -10px; left: 50%; translate: -50% 100%; white-space: nowrap; z-index: 1; }
  .hero:has(.back) { margin-bottom: 44px; }

  .head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; margin: 6px 2px 20px; }
  ul { display: grid; gap: 18px; }
  .vows h3 { margin: 30px 2px 24px; }
  .empty { display: grid; justify-items: center; gap: 12px; text-align: center; padding: 28px 0; }

  .week { margin-top: 32px; }
  ol { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); margin-top: 8px; }
  ol button { position: relative; width: 100%; min-height: 86px; display: grid; justify-items: center; align-content: center; gap: 5px; padding: 0; border: 0; border-radius: 12px; background: none; font-size: var(--f13); line-height: 1.2; color: var(--ink-soft); transition: background-color var(--t-small); }
  ol button[aria-current] { color: var(--gold-light); font-weight: 700; background: rgb(var(--flame) / 0.1); box-shadow: inset 0 0 0 1px var(--gold); }
  ol button:active { background: rgb(var(--flame) / 0.18); }
  @media (hover: hover) { ol button:hover { background-color: rgb(var(--flame) / 0.1); } }

  .keep { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 20px; margin: 44px -6px 0; } /* room for the vapour */
  .keep :global(.flask) { width: min(184px, 48vw) !important; }
  .keep > div:last-child { flex: 1 1 9rem; min-width: 0; }
  .keep p { margin-top: 6px; }
  .keep b { color: var(--ink); }
  .keep a { display: inline-block; padding: 12px 0; }
  .altar { margin-top: 24px; border-bottom: 1px solid var(--gold-shadow); }

  .condensed {
    position: fixed; z-index: 15; inset: 0 0 auto; display: flex; align-items: center; gap: 12px; padding: calc(8px + env(safe-area-inset-top)) 16px 8px; pointer-events: none;
    background: linear-gradient(var(--cloth-2), var(--cloth-4)); box-shadow: 0 14px 26px rgb(0 0 0 / 0.55);
    translate: 0 calc(-100% - 40px); transition: translate var(--t-reveal) var(--metal);
  }
  .condensed.show { translate: 0 0; }
  .condensed strong { flex: 1; font: 700 var(--f21) / 1 var(--title); color: var(--gold-light); }

  @media (min-width: 720px) {
    .condensed { left: var(--rail-w); padding-inline: 32px; }
    .window { width: min(46svh, 420px); margin-inline: 0; }
  }
  @media (min-width: 1100px) {
    .condensed { display: none; }
    .book { grid-template: 'head vows' auto 'hero vows' auto 'week vows' auto 'keep vows' 1fr / minmax(0, 1fr) minmax(0, 1fr); column-gap: 64px; align-items: start; }
    header { grid-area: head; }
    .hero { grid-area: hero; }
    .window { width: min(100%, 50svh, 460px); }
    .week { grid-area: week; margin-top: 12px; }
    .keep { grid-area: keep; margin-top: 12px; }
    .vows { grid-area: vows; }
    .altar { grid-column: 1 / -1; }
    .head { margin-top: 18px; }
  }
</style>
