import { devicePixelRatio } from 'svelte/reactivity/window';

type Sources = { w: number; src: Record<string, string> };

/**
 * One file for the current screen density and drawn width. Border images must
 * not use image-set(): WebKit scales its slices wrongly above 1x.
 */
export function pick({ w, src }: Sources, width = w, most = 3): string {
  const want = Math.min(most, Math.max(1, Math.ceil(((devicePixelRatio.current ?? 1) * width) / w - 0.25)));
  for (const s of [want, want - 1, want - 2, want + 1, want + 2]) if (src[`avif${s}`]) return src[`avif${s}`];
  throw new Error('Asset has no usable source');
}
