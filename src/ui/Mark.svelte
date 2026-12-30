<script lang="ts">
  /** The sign of Hestia in the colours of the court. public/favicon.svg is the same drawing in Crimson. */
  let { size = 44 }: { size?: number } = $props();
  const id = $props.id();
</script>

<svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
  <linearGradient id="g{id}" x2=".7" y2="1"><stop stop-color="var(--leaf-1)" /><stop offset=".45" stop-color="var(--leaf-2)" /><stop offset="1" stop-color="var(--gold-dim)" /></linearGradient>
  <radialGradient id="r{id}" cy=".68" r=".75"><stop stop-color="var(--glass-lit)" /><stop offset=".55" stop-color="var(--glass)" /><stop offset="1" stop-color="var(--glass-dark)" /></radialGradient>
  <path d="M9 61V32C9 19 19 8 32 2c13 6 23 17 23 30v29z" fill="url(#r{id})" stroke="url(#g{id})" stroke-width="6" stroke-linejoin="round" />
  <path d="M35 14c1 8 11 14 11 26 0 8-6 14-14 14s-14-6-14-14c0-6 3-9 4-14 2 3 4 4 5 7 4-5 8-10 8-19z" fill="var(--leaf-1)" />
  <path d="M33 34c1 4 6 6 6 12 0 4-3 6-7 6s-7-2-7-6c0-5 6-7 8-12z" fill="var(--glass)" />
</svg>
