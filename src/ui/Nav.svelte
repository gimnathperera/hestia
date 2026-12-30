<script lang="ts">
  import Band from '../design/Band.svelte';
  import Icon, { type IconName } from '../design/Icon.svelte';
  import { court } from '../state/court.svelte';
  import { pick } from '../design/pick';
  import { route } from '../state/route.svelte';
  import { ui } from '../state/ui.svelte';
  import Mark from './Mark.svelte';
  const items: { to: IconName; label: string }[] = [
    { to: 'today', label: 'Today' }, { to: 'calendar', label: 'Calendar' }, { to: 'history', label: 'History' }, { to: 'rituals', label: 'Rituals' },
  ];
  const crown = $derived(court.art['crest-m-top']);
  const at = $derived(route.screen === 'reliquary' ? 'history' : route.screen === 'ritual' ? 'rituals' : route.screen);
</script>

<nav aria-label="Main">
  <span class="mark"><Mark size={46} /></span>
  <span class="over"><Band edge="top" /></span><span class="beside"><Band edge="right" /></span>
  <i class="crown" aria-hidden="true" style:background-image={`url("${pick(crown)}")`} style:width="{crown.w}px" style:height="{crown.h}px" style:top="{-1 - crown.line}px"></i>
  {#each items as { to, label } (to)}
    <a href="#/{to}" class={to} aria-current={at === to ? 'page' : undefined} onclick={() => { if (to === 'today') ui.day = null; }}>
      <Icon name={to} size={26} /><span>{label}</span>
    </a>
  {/each}
  <button type="button" aria-label="New ritual" title="New ritual" onclick={() => (ui.inscribing = 'new')} style:background-image={`url("${pick(court.art['seal-plus'], 72)}")`}></button>
  <a href="#/settings" class="settings" aria-current={at === 'settings' ? 'page' : undefined}><Icon name="settings" size={26} /><span>Settings</span></a>
</nav>

<style>
  nav {
    position: fixed; z-index: 20; inset: auto 0 0; height: calc(var(--bar) + env(safe-area-inset-bottom)); padding: 0 4px env(safe-area-inset-bottom);
    display: grid; grid-template: 'today calendar new history rituals' 1fr / 1fr 1fr 84px 1fr 1fr; align-items: stretch;
    background: linear-gradient(var(--cloth-2), var(--cloth-4) 40%, var(--cloth-5));
    box-shadow: 0 -14px 30px rgb(0 0 0 / 0.65);
  }
  nav::before { content: ''; position: absolute; z-index: -1; inset: -56px 0 100%; background: linear-gradient(transparent, rgb(var(--shade) / 0.85)); pointer-events: none; }
  .crown { position: absolute; z-index: 1; left: 50%; translate: -50% 0; background-size: 100% 100%; pointer-events: none; filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.7)); }
  .beside, .mark { display: none; }
  a {
    position: relative; display: grid; place-content: center; justify-items: center; gap: 3px; color: var(--ink-soft); text-decoration: none;
    font-size: min(var(--f13), 4.1vw); line-height: 1.2; transition: color var(--t-small);
  }
  a::before {
    content: ''; position: absolute; z-index: 2; top: -6px; left: 50%; width: 9px; height: 9px; margin-left: -4.5px; rotate: 45deg; scale: 0;
    background: var(--glass-lit); border: 1px solid var(--gold-light); box-shadow: 0 0 10px rgb(var(--glow) / 0.8); transition: scale var(--t-reveal) var(--stamp);
  }
  a[aria-current] { color: var(--gold-light); font-weight: 700; }
  a[aria-current]::before { scale: 1; }
  a:active { color: var(--gold-light); }
  a:focus-visible { outline-offset: -4px; }
  @media (hover: hover) { a:hover { color: var(--gold-light); } }
  .today { grid-area: today; } .calendar { grid-area: calendar; } .history { grid-area: history; } .rituals { grid-area: rituals; }
  .settings { display: none; }
  button {
    position: relative; z-index: 2; grid-area: new; justify-self: center; width: 72px; height: 72px; margin-top: -20px; border: 0; border-radius: 50%; background: none center / 100% no-repeat;
    filter: drop-shadow(0 4px 8px rgb(0 0 0 / 0.8)); transition: scale var(--t-press), filter var(--t-small);
  }
  button:active { scale: 0.93; }
  button:focus-visible { border-radius: 50%; }
  @media (hover: hover) { button:hover { filter: brightness(1.15) drop-shadow(0 4px 10px rgb(var(--glow) / 0.5)); } }

  @media (min-width: 720px) {
    nav {
      inset: 0 auto 0 0; width: calc(var(--rail-w) + env(safe-area-inset-left)); height: auto; padding: calc(22px + env(safe-area-inset-top)) 0 20px env(safe-area-inset-left);
      grid-template: 'mark' 74px 'new' 100px 'today' 80px 'calendar' 80px 'history' 80px 'rituals' 80px 'settings' 1fr / 1fr;
      background: linear-gradient(90deg, var(--cloth-5), var(--cloth-3) 80%, var(--cloth-2));
      box-shadow: 14px 0 30px rgb(0 0 0 / 0.5);
    }
    .over, .crown, nav::before { display: none; }
    .beside { display: block; }
    .mark { grid-area: mark; display: grid; justify-items: center; align-content: start; filter: drop-shadow(0 3px 6px rgb(0 0 0 / 0.7)); }
    a::before { top: 50%; left: auto; right: -5px; margin: -4.500px 0 0; }
    button { margin: 0; }
    .settings { grid-area: settings; display: grid; align-self: end; height: 72px; }
  }
  @media (min-width: 720px) and (max-height: 600px) {
    nav { grid-template-rows: 0 84px 60px 60px 60px 60px 1fr; padding-block: 8px; }
    .mark { display: none; }
    .settings { height: 60px; }
  }
</style>
