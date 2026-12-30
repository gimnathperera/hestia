/** A page left alone grows still, so the battery rests too. Any touch wakes it. */
const AFTER = 60_000;
let last = performance.now();
const sleepers = new Set<() => void>();
export const resting = () => performance.now() - last > AFTER;
export const stir = () => {
  const slept = resting();
  last = performance.now();
  if (slept) sleepers.forEach((f) => f());
};
/** Called when the reader comes back to a resting page. */
export const onStir = (f: () => void) => { sleepers.add(f); return () => void sleepers.delete(f); };
for (const e of ['pointermove', 'pointerdown', 'scroll', 'keydown']) addEventListener(e, stir, { passive: true });
