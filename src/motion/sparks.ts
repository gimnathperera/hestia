import type { Light } from '../scene/light';
import { court } from '../state/court.svelte';

export interface Point { x: number; y: number }
interface Bit { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; lift: number }
interface Flight { from: Point; mid: Point; to: Point; t: number; time: number; land: () => void }

let canvas: HTMLCanvasElement | null = null;
let raf = 0;
let last = 0;
let glow: HTMLCanvasElement;
let dyed: Light['spark'] | undefined;
const bits: Bit[] = [];
const flights: Flight[] = [];
const phone = () => matchMedia('(max-width: 719px)').matches;

/** The spark layer exists only while something is burning. */
function open() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100lvh;z-index:70;pointer-events:none;mix-blend-mode:screen';
  const k = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * k;
  canvas.height = document.documentElement.clientHeight * k;
  canvas.style.height = `${document.documentElement.clientHeight}px`;
  canvas.getContext('2d')!.scale(k, k);
  document.body.append(canvas);
  if (dyed !== court.light.spark) {
    dyed = court.light.spark;
    glow = document.createElement('canvas');
    glow.width = glow.height = 64;
    const g = glow.getContext('2d')!;
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    [0, 0.18, 0.45, 1].forEach((at, i) => r.addColorStop(at, dyed![i]));
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  }
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function frame(now: number) {
  const g = canvas!.getContext('2d')!;
  const real = (now - last) / 1000;
  const dt = Math.min(0.04, real); // embers may dawdle on a slow device; the spark keeps time
  last = now;
  g.clearRect(0, 0, innerWidth, innerHeight);
  g.globalCompositeOperation = 'lighter';
  const dot = (x: number, y: number, s: number, a: number) => { g.globalAlpha = a; g.drawImage(glow, x - s, y - s, 2 * s, 2 * s); };
  for (let i = flights.length - 1; i >= 0; i--) {
    const f = flights[i];
    f.t = Math.min(1, f.t + real / f.time);
    const e = f.t * f.t * (3 - 2 * f.t);
    const at = (a: number, b: number, c: number) => (1 - e) ** 2 * a + 2 * (1 - e) * e * b + e * e * c;
    const x = at(f.from.x, f.mid.x, f.to.x);
    const y = at(f.from.y, f.mid.y, f.to.y);
    for (let k = 0; k < 2; k++) bits.push(bit(x, y, 26, 0.35 + Math.random() * 0.4, 3 + Math.random() * 3));
    dot(x, y, 20, 1);
    dot(x, y, 9, 1);
    if (f.t === 1) {
      flights.splice(i, 1);
      for (let k = 0; k < (phone() ? 14 : 24); k++) bits.push(bit(x, y, 190, 0.4 + Math.random() * 0.6, 3 + Math.random() * 4));
      f.land();
    }
  }
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.age += dt;
    if (b.age > b.life) { bits.splice(i, 1); continue; }
    b.vx *= 1 - 2.2 * dt;
    b.vy = b.vy * (1 - 2.2 * dt) + b.lift * dt;
    b.x += b.vx * dt + Math.sin(b.age * 5 + b.size * 9) * 0.35;
    b.y += b.vy * dt;
    const k = 1 - b.age / b.life;
    dot(b.x, b.y, b.size * (0.6 + 0.6 * k), k * Math.min(1, b.age * 14));
  }
  if (flights.length || bits.length) raf = requestAnimationFrame(frame);
  else close();
}

const bit = (x: number, y: number, push: number, life: number, size: number, lift = -30): Bit => {
  const a = Math.random() * Math.PI * 2;
  const v = Math.random() * push;
  return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life, size, lift };
};

function close() {
  cancelAnimationFrame(raf);
  canvas?.remove();
  canvas = null;
}

/** Sends one spark along an arc. Resolves when it lands. */
export const fly = (from: Point, to: Point): Promise<void> => new Promise((land) => {
  if (document.hidden) return land(); // no frames while hidden
  open();
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const side = from.x > innerWidth / 2 ? 1 : -1;
  const mid = { x: (from.x + to.x) / 2 + side * Math.min(90, far * 0.28), y: Math.min(from.y, to.y) + Math.abs(from.y - to.y) * 0.35 };
  const time = Math.min(0.72, 0.36 + far / 2200);
  flights.push({ from, mid, to, t: 0, time, land });
  setTimeout(land, time * 1000 + 250); // the petal lights even if no frame is drawn
});

/** Sparks thrown out by a blow. */
export function burst(at: Point) {
  if (document.hidden) return;
  open();
  for (let i = 0; i < (phone() ? 46 : 90); i++) bits.push(bit(at.x, at.y, 620, 0.35 + Math.random() * 0.7, 2 + Math.random() * 4, 130));
}

/** Embers lifting from a point for the end of the day. */
export function embers(at: Point) {
  if (document.hidden) return;
  open();
  for (let i = 0; i < (phone() ? 60 : 150); i++) {
    const b = bit(at.x + (Math.random() - 0.5) * 220, at.y + Math.random() * 160, 60, 1 + Math.random() * 1.6, 2 + Math.random() * 4, -120);
    b.age = -Math.random() * 0.5;
    b.life += 0.2;
    bits.push(b);
  }
}

export const centre = (el: Element): Point => {
  const b = el.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
};
