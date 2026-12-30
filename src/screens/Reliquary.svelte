<script lang="ts">
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { say } from '../domain/dates';
  import { SIGILS } from '../domain/sigils';
  import { book } from '../state/book.svelte';
</script>

<svelte:head><title>Reliquary · Hestia</title></svelte:head>
<a class="up" href="#/history">History</a>
<h1>Reliquary</h1>
<p class="soft">Sigils are struck when a promise holds. None is ever taken away.</p>
<ul>
  {#each SIGILS as s, i (s.id)}
    {const won = $derived(book.won[s.id])}
    <li class={['rise', { won: !!won }]} style:--i={i}>
      <span><img src={pick(court.art[`sigil-${s.id}`], 132)} width="132" height="132" alt="" loading="lazy" /></span>
      <h2>{s.name}</h2><p class="soft small">{s.rule}</p><p class="state">{won ? `Earned ${say(won, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Not yet earned'}</p>
    </li>
  {/each}
</ul>

<style>
  .up { display: inline-flex; align-items: center; min-height: 48px; }
  h1 { margin-bottom: 6px; }
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(150px, 100%), 1fr)); gap: 32px 16px; margin-top: 26px; }
  li { min-width: 0; overflow-wrap: anywhere; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; text-align: center; gap: 6px; }
  h2 { font-size: var(--f21); margin-top: 6px; }
  li span { border-radius: 50%; display: grid; place-items: center; width: 140px; height: 140px; }
  li:not(.won) span { background: radial-gradient(circle at 50% 30%, #030101 40%, var(--cloth-2)); box-shadow: inset 0 6px 14px #000, 0 1px 0 rgb(var(--shine) / 0.250); }
  li:not(.won) img { filter: grayscale(1) brightness(0.52) contrast(1.100); }
  .won img { filter: drop-shadow(0 6px 10px #000) drop-shadow(0 0 16px rgb(var(--flame) / 0.350)); }
  .state { font-size: var(--f13); color: var(--ink-soft); }
  .won .state { color: var(--gold-light); font-weight: 700; }
  @media (min-width: 720px) { ul { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); } }
</style>
