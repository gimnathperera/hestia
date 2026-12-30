<script lang="ts">
  import { keeper } from '../state/keeper.svelte';
  import { ui } from '../state/ui.svelte';
  import Mark from '../ui/Mark.svelte';
  import PlaqueButton from '../ui/PlaqueButton.svelte';
  import TextButton from '../ui/TextButton.svelte';
  function goOn() {
    keeper.mode = 'off';
    ui.say('Nothing is being saved in this window.', undefined, true);
  }
</script>

<svelte:head><title>Your book did not open · Hestia</title></svelte:head>
<div class="page">
  <Mark size={72} />
  <h1>Your book did not open</h1>
  <p class="soft">This browser did not let Hestia reach its storage. Anything you saved before has not been changed. Closing other Hestia tabs, or leaving private browsing, often helps.</p>
  <PlaqueButton onclick={() => location.reload()}>Try again</PlaqueButton>
  <TextButton onclick={goOn}>Continue without saving</TextButton>
</div>

<style>
  .page { min-height: calc(100svh - 48px); display: grid; align-content: center; justify-items: center; gap: 14px; max-width: 440px; margin: auto; text-align: center; }
</style>
