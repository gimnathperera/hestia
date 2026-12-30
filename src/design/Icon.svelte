<script lang="ts" module>
  const P = {
    today: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2zM12 3v6.4M12 14.6V21M4.2 7.5l5.5 3.2M14.3 13.3l5.5 3.2M4.2 16.5l5.5-3.2M14.3 10.7l5.5-3.2',
    calendar: 'M5 21V10c0-3.6 3-6 7-7 4 1 7 3.4 7 7v11zM5 12h14M5 16.5h14M9.7 12v9M14.3 12v9',
    history: 'M5 17.5l4.6-7 4.8 3.6L19 5.6M5 17.4v.2M9.6 10.4v.2M14.4 14v.2M19 5.5v.2M4 21h16',
    rituals: 'M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14M7 8.5c1 0 1.6.1 2.4.4M7 12c1 0 1.6.1 2.4.4',
    settings: 'M4 7h9M18 7h2M4 17h2M11 17h9M15.5 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8.5 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7',
    close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l5 5L19 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
    edit: 'M20 4C13 4 8 8 6 16l-2 4M20 4c0 7-4 12-12 14l-2-2M8.5 14.5L14 9',
    archive: 'M4 5h16v4H4zM6 9v10h12V9M10 13h4', restore: 'M4.6 9.5a8 8 0 1 1-.4 4.3M4 4.5v5h5',
    trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', grip: 'M9 6v.1M15 6v.1M9 12v.1M15 12v.1M9 18v.1M15 18v.1',
    home: 'M4 11.5L12 4l8 7.5M6.5 9.5V20h11V9.5M10 20v-5.5c0-1.200.8-2 2-2.500 1.200.5 2 1.300 2 2.500V20',
    save: 'M12 4v11M7 11l5 5 5-5M5 20h14', open: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  };
  export type IconName = keyof typeof P;
</script>

<script lang="ts">
  let { name, size = 24 }: { name: IconName; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={name === 'grip' ? 3 : 1.6}
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[name]} /></svg>
