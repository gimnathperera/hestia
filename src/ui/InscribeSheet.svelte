<script lang="ts">
  import Inscribe from '../screens/Inscribe.svelte';
  import { ui } from '../state/ui.svelte';
  import Sheet from './Sheet.svelte';
  let dirty = $state(false);
  let discarding = $state(false);
  let id = $state('new');
  $effect(() => { if (ui.inscribing) { id = ui.inscribing; discarding = false; } });
  const close = () => { ui.inscribing = null; dirty = false; };
</script>

<Sheet open={ui.inscribing !== null} title={(ui.inscribing ?? id) === 'new' ? 'New ritual' : 'Edit ritual'} onclose={() => (dirty ? (discarding = true) : close())}>
  {#key ui.inscribing ?? id}<Inscribe id={ui.inscribing ?? id} bind:dirty bind:discarding onclose={close} />{/key}
</Sheet>
