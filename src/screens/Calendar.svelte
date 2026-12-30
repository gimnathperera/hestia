<script lang="ts">
  import { innerWidth } from 'svelte/reactivity/window';
  import OrnateFrame from '../design/OrnateFrame.svelte';
  import { dayKey, monthGrid, say, toDate, weekOf } from '../domain/dates';
  import { moon } from '../domain/moon';
  import { book } from '../state/book.svelte';
  import { settings } from '../state/settings.svelte';
  import DaySummary from '../ui/DaySummary.svelte';
  import GemDay from '../ui/GemDay.svelte';
  import MoonPhase from '../ui/MoonPhase.svelte';
  import Sheet from '../ui/Sheet.svelte';
  import TextButton from '../ui/TextButton.svelte';

  let picked = $state(book.today);
  let sheet = $state(false);
  let first = $state(book.today.slice(0, 8) + '01');
  const wide = $derived((innerWidth.current ?? 0) >= 1100);
  const month = $derived(first.slice(0, 7));
  const grid = $derived(monthGrid(toDate(first).getFullYear(), toDate(first).getMonth(), settings.weekStart));
  const weeks = $derived([0, 1, 2, 3, 4, 5].map((w) => grid.slice(w * 7, w * 7 + 7)).filter((w) => w.some((d) => d.startsWith(month))));
  const days = $derived(grid.filter((d) => d.startsWith(month)));
  const f = $derived(Math.max(0, days.indexOf(picked)) / (days.length - 1));
  const shown = $derived(picked.startsWith(month) ? picked : first);
  const m = $derived(moon(shown));
  const perfect = $derived(days.filter((d) => d <= book.today && book.score(d).total && book.score(d).ratio === 1).length);

  function turn(by: number) {
    const d = toDate(first);
    first = dayKey(new Date(d.getFullYear(), d.getMonth() + by, 1, 12));
  }
  function choose(d: string) { picked = d; first = d.slice(0, 8) + '01'; if (!wide) sheet = true; }
  /** Principal phases only: the first day the phase is named. */
  const turning = (d: string) => { const p = moon(d); const near = (Math.round(p.phase * 4) % 4) / 4; const off = Math.min(Math.abs(p.phase - near), 1 - Math.abs(p.phase - near)); return off * 29.53 < 0.5 ? p : null; };
</script>

<svelte:head><title>Calendar · Hestia</title></svelte:head>

<div class="spread">
  <section>
    <div class="sky" aria-hidden="true" style:--f={f}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 40Q50 -38 100 40" /></svg>
      <span><MoonPhase phase={m.phase} size={64} /></span>
    </div>
    <div class="title">
      <TextButton icon="left" label="Previous month" onclick={() => turn(-1)} />
      <div>
        <h1>{say(first, { month: 'long' })} <span class="num">{say(first, { year: 'numeric' })}</span></h1>
        <p class="soft small num" aria-live="polite">{perfect} {perfect === 1 ? 'day' : 'days'} fully kept</p>
      </div>
      <TextButton icon="right" label="Next month" onclick={() => turn(1)} />
    </div>
    <table>
      <thead><tr>{#each weekOf(book.today, settings.weekStart) as d (d)}<th scope="col"><abbr title={say(d, { weekday: 'long' })}>{say(d, { weekday: 'short' })}</abbr></th>{/each}</tr></thead>
      <tbody>
        {#each weeks as w (w[0])}
          <tr>
            {#each w as d, i (d)}
              {const s = $derived(book.score(d))}
              {const p = $derived(turning(d))}
              <td>
                <button type="button" class={{ out: !d.startsWith(month), today: d === book.today, picked: d === picked, rise: true }} style:--i={i} aria-pressed={d === picked} onclick={() => choose(d)}
                  aria-label="{say(d, { weekday: 'long', day: 'numeric', month: 'long' })}{d === book.today ? ', today' : ''}, {d > book.today ? 'still to come' : s.total ? `${s.done} of ${s.total} kept` : 'nothing asked'}{p ? `, ${p.name.toLowerCase()}` : ''}">
                  <span class="num">{say(d, { day: 'numeric' })}{#if p}<MoonPhase plain phase={p.phase} size={13} />{/if}</span>
                  <GemDay ratio={d > book.today || !s.total ? null : s.ratio} size={wide ? 34 : 27} />
                </button>
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
    <p class="key soft"><GemDay ratio={0.5} size={20} /> Partly kept <GemDay ratio={1} size={20} /> Fully kept <GemDay ratio={null} size={20} /> Nothing asked</p>
  </section>

  {#if wide}
    <aside><OrnateFrame size="m" crest="both"><h2>{say(picked, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><DaySummary day={picked} /></OrnateFrame></aside>
  {/if}
</div>
<Sheet open={sheet && !wide} title={say(picked, { weekday: 'long', day: 'numeric', month: 'long' })} onclose={() => (sheet = false)}><DaySummary day={picked} /></Sheet>

<style>
  .sky { position: relative; height: 128px; margin: 0 20px; container-type: inline-size; }
  .sky svg { position: absolute; inset: 34px 32px auto; width: calc(100% - 64px); height: 60px; overflow: visible; }
  path { fill: none; stroke: var(--gold-shadow); stroke-width: 1; vector-effect: non-scaling-stroke; stroke-dasharray: 2 5; }
  .sky span { position: absolute; top: 62px; left: 0; translate: calc(var(--f) * (100cqw - 64px)) calc(-240px * var(--f) * (1 - var(--f))); transition: translate 900ms var(--metal); }
  .title { display: flex; align-items: center; justify-content: space-between; text-align: center; margin-bottom: 8px; }
  h1 { font-size: min(var(--f36), 7.5vw); }
  table { width: calc(100% + 8px); margin: 0 -4px; border-collapse: collapse; table-layout: fixed; }
  th { padding: 6px 0; font-size: var(--f13); font-weight: 400; color: var(--ink-soft); }
  abbr { text-decoration: none; }
  td { padding: 0; }
  button { width: 100%; min-height: 62px; padding: 5px 0; border: 0; border-radius: 10px; background: none; display: grid; justify-items: center; align-content: center; gap: 4px; font-size: var(--f15); line-height: 1.100; transition: background-color var(--t-small); }
  button span { display: flex; align-items: center; gap: 3px; }
  .out { color: var(--ink-dim); }
  .out :global(svg) { opacity: 0.4; }
  .today { color: var(--gold-light); font-weight: 700; box-shadow: inset 0 0 0 1px var(--gold); }
  .picked { background: rgb(var(--flame) / 0.16); }
  button:active { background: rgb(var(--flame) / 0.22); }
  @media (hover: hover) { button:hover { background-color: rgb(var(--flame) / 0.12); } }
  .key { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 8px; margin-top: 14px; font-size: var(--f13); }
  .key :global(svg:not(:first-child)) { margin-left: 8px; }
  @media (min-width: 720px) { button { min-height: 78px; } }
  @media (min-width: 1100px) { .spread { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(360px, 1fr); gap: 56px; align-items: start; } aside { margin-top: 64px; } }
</style>
