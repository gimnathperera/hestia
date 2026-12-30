<script lang="ts">
  import OrnateFrame from '../design/OrnateFrame.svelte';
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { daysBetween, say, shift } from '../domain/dates';
  import { isDue, kept, ruleOn, streak } from '../domain/rituals';
  import { SIGILS } from '../domain/sigils';
  import { book } from '../state/book.svelte';
  import Constellation, { type Star } from '../ui/Constellation.svelte';
  import Medallion from '../ui/Medallion.svelte';
  import Segments from '../ui/Segments.svelte';

  let span = $state(30);
  // nothing was asked before the book began, so those days are not zeroes
  const began = $derived(book.rituals.reduce((a, r) => (r.createdOn < a ? r.createdOn : a), book.today));
  const from = $derived(((d) => (d > began ? d : began))(shift(book.today, 1 - span)));
  const length = $derived(daysBetween(from, book.today) + 1);
  const days = $derived(Array.from({ length }, (_, i) => { const d = shift(from, i); return { d, ...book.score(d) }; }));
  // a year of days is noise on a phone, so each star there is a week
  const stars = $derived<Star[]>(span < 365 ? days.filter((s) => s.d < book.today || s.done === s.total).map((s) => ({ from: s.d, to: s.d, done: s.done, total: s.total }))
    : Array.from({ length: Math.ceil(length / 7) }, (_, w) => { const g = days.slice(w * 7, w * 7 + 7); return { from: g[0].d, to: g[g.length - 1].d, done: g.reduce((a, s) => a + s.done, 0), total: g.reduce((a, s) => a + s.total, 0) }; }));
  // today is still open: what is not kept yet does not count against it
  const total = $derived(days.reduce((a, s) => ({ done: a.done + s.done, total: a.total + (s.d === book.today ? s.done : s.total), full: a.full + (s.total > 0 && s.done === s.total ? 1 : 0) }), { done: 0, total: 0, full: 0 }));
  const rows = $derived(book.active.map((r) => {
    let done = 0;
    let due = 0;
    for (const { d } of days) {
      const rule = ruleOn(r, d);
      if (kept(book.log, r).has(d)) done++;
      if (isDue(r, d) && (d < book.today || kept(book.log, r).has(d))) due += rule.kind === 'weekly' ? rule.times / 7 : 1;
    }
    due = Math.max(done, Math.round(due));
    return { r, done, due, ratio: due ? done / due : 0, s: streak(r, book.log, book.today) };
  }));
  const best = $derived(Math.max(0, ...rows.filter((x) => x.s.unit === 'day').map((x) => x.s.best)));
</script>

<svelte:head><title>History · Hestia</title></svelte:head>

<header><h1>History</h1><Segments label="Period" bind:value={span} options={[[30, '30 days'], [90, '90 days'], [365, 'Year']]} /></header>

<div class="spread">
  <section>
    <h2>{span < 365 ? 'Each star is a day' : 'Each star is a week'}</h2>
    <p class="soft small">Higher and brighter means more was kept.</p>
    {#if stars.length > 1}<Constellation {stars} />{:else}<p class="soft first">Your first stars appear here after two days.</p>{/if}
    <dl>
      <div><dt>Vows kept</dt><dd class="num">{total.total ? Math.round((total.done / total.total) * 100) : 0}<small>%</small></dd></div>
      <div><dt>Days fully kept</dt><dd class="num">{total.full}</dd></div>
      <div><dt>Longest run</dt><dd class="num">{best}<small>&nbsp;days</small></dd></div>
    </dl>
    <details>
      <summary>Show as a list</summary>
      <table><thead><tr><th scope="col">{span < 365 ? 'Day' : 'Week from'}</th><th scope="col">Kept</th></tr></thead>
        <tbody>{#each stars.toReversed() as s (s.from)}<tr><td>{say(s.from, { weekday: 'short', day: 'numeric', month: 'long' })}</td><td class="num">{s.done} of {s.total}</td></tr>{/each}</tbody></table>
    </details>
  </section>

  <section>
    <h2>Ritual by ritual</h2>
    <ul>
      {#each rows as { r, done, due, ratio } (r.id)}
        <li><a href="#/ritual/{r.id}"><Medallion symbol={r.symbol} size={46} />
          <span class="bar"><strong>{r.name}</strong><i style:--w={ratio}></i></span><span class="num count">{done}<small class="soft">&nbsp;of {due}</small></span></a></li>
      {/each}
    </ul>
    <a class="reliquary" href="#/reliquary">
      <OrnateFrame size="s" crest="top">
        <span class="case"><span><strong>Reliquary</strong><small class="soft">{Object.keys(book.won).length} of {SIGILS.length} sigils earned</small></span>
          <span class="few">{#each SIGILS.filter((s) => book.won[s.id]).slice(0, 3) as s (s.id)}<img src={pick(court.art[`sigil-${s.id}`], 56)} width="56" height="56" alt="" />{/each}</span></span>
      </OrnateFrame>
    </a>
  </section>
</div>

<style>
  header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; margin-bottom: 20px; }
  .spread { display: grid; grid-template-columns: minmax(0, 1fr); gap: 36px; }
  section > p { margin: 2px 0 12px; }
  dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 16px 0 4px; }
  dl div { display: flex; flex-direction: column-reverse; align-items: center; text-align: center; padding: 6px; }
  dl div + div { border-left: 1px solid var(--hair); }
  dt { font-size: var(--f13); line-height: 1.250; color: var(--ink-soft); }
  .first { padding: 40px 0; text-align: center; }
  dd { margin: 0; font: 500 min(var(--f52), 14vw) / 1 var(--gothic); color: var(--gold-light); }
  dd small { font: 400 var(--f15) / 1 var(--text); }
  summary { min-height: 48px; display: flex; align-items: center; color: var(--gold-light); font-weight: 700; cursor: pointer; }
  summary::before { content: ''; width: 7px; height: 7px; margin: 0 12px 0 4px; border: solid var(--gold-light); border-width: 0 2px 2px 0; rotate: -45deg; transition: rotate var(--t-small); }
  details[open] summary::before { rotate: 45deg; }
  table { width: 100%; border-collapse: collapse; font-size: var(--f15); }
  th { text-align: left; color: var(--ink-soft); }
  th, td { padding: 9px 4px; border-bottom: 1px solid var(--hair); }
  th:last-child, td:last-child { text-align: right; }
  ul { margin-top: 8px; }
  li a { display: flex; align-items: center; gap: 12px; min-height: 66px; color: inherit; text-decoration: none; border-bottom: 1px solid var(--hair); }
  .bar { flex: 1; min-width: 0; display: grid; gap: 7px; }
  .bar strong, .case strong { overflow-wrap: anywhere; font: 700 var(--f21) / 1.100 var(--title); }
  .bar i { height: 6px; border-radius: 3px; background: linear-gradient(90deg, var(--gold), var(--gold-light)) 0 / calc(var(--w) * 100%) 100% no-repeat, var(--glass-dark); box-shadow: 0 0 0 1px var(--gold-shadow); }
  .count { font-size: var(--f17); text-align: right; white-space: nowrap; }
  .reliquary { display: block; margin-top: 44px; color: inherit; text-decoration: none; }
  .case { display: flex; align-items: center; justify-content: space-between; min-height: 60px; padding: 0 6px 0 34px; }
  .case > span:first-child { display: grid; padding-block: 16px; }
  .few { display: flex; }
  .few img + img { margin-left: -12px; }
  @media (min-width: 1100px) { .spread { grid-template-columns: minmax(0, 1.200fr) minmax(0, 1fr); gap: 64px; } }
</style>
