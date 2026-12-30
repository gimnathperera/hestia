import { settings } from './settings.svelte';

type Hear = (x: number, y: number, by: 'pointer' | 'tilt') => void;
const ears = new Set<Hear>();
const tell: Hear = (x, y, by) => ears.forEach((f) => f(x, y, by));
/** Where the reader leans, -1 to 1 either way: the mouse, or the phone itself if they allow it. */
export const onLean = (f: Hear) => { ears.add(f); return () => void ears.delete(f); };

type Asks = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };
export const canTilt = () => 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches;
/** iPhones ask the reader first, and only straight after a press. */
export const askTilt = async (): Promise<boolean> => {
  const ask = (DeviceOrientationEvent as Asks).requestPermission;
  try { return !ask || (await ask.call(DeviceOrientationEvent)) === 'granted'; } catch { return false; }
};

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
let rest: [number, number] | null = null;
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') tell((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, 'pointer');
}, { passive: true });
addEventListener('deviceorientation', (e) => {
  if (!settings.tilt || settings.motion !== 'full' || e.gamma === null || e.beta === null) return;
  const side = screen.orientation?.angle ?? 0;
  const [across, up] = side === 90 ? [e.beta, -e.gamma] : side === 270 ? [-e.beta, e.gamma] : [e.gamma, e.beta];
  // however the phone is held becomes level, slowly
  rest ??= [across, up];
  rest[0] += (across - rest[0]) * 0.008;
  rest[1] += (up - rest[1]) * 0.008;
  tell(clamp((across - rest[0]) / 16), clamp((up - rest[1]) / 16), 'tilt');
});
// permission lasts only as long as the page on an iPhone
if ('DeviceOrientationEvent' in window && (DeviceOrientationEvent as Asks).requestPermission)
  addEventListener('pointerup', () => { if (settings.tilt) void askTilt(); }, { once: true });
