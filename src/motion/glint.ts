import { settings } from '../state/settings.svelte';
import { resting } from './rest';

/** Now and then a light passes over one carved border: never two at once, never while nobody is there. */
export function startGlints() {
  let t: ReturnType<typeof setTimeout>;
  const next = () => { t = setTimeout(() => { if (settings.motion === 'full' && !document.hidden && !resting()) pass(); next(); }, 9000 + Math.random() * 8000); };
  next();
  return () => clearTimeout(t);
}

let before: Element | null = null;
export function pass(only?: Element) {
  const inside = document.querySelector('dialog[open]') ?? document;
  const seen = only ? [only] : [...inside.querySelectorAll('.metal')].filter((m) => {
    const b = m.getBoundingClientRect();
    return m !== before && b.top > 0 && b.bottom < innerHeight && b.width > 0 && !m.closest('[aria-hidden="true"]:not(.metal), :disabled');
  });
  const metal = seen[Math.floor(Math.random() * seen.length)] as HTMLElement | undefined;
  if (!metal) return;
  before = metal;
  const light = document.createElement('b');
  light.className = 'glint';
  light.style.borderImage = metal.style.borderImage;
  metal.append(light);
  light.animate([{ maskPosition: '125% 0', webkitMaskPosition: '125% 0' }, { maskPosition: '-25% 0', webkitMaskPosition: '-25% 0' }] as Keyframe[], { duration: 1500 + metal.offsetWidth, easing: 'cubic-bezier(.4,0,.5,1)' })
    .finished.catch(() => {}).then(() => light.remove());
}
