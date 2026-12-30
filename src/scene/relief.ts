import type { Texture } from 'ogl';
import { onStir, resting } from '../motion/rest';
import type { Light } from './light';
import { createStage } from './stage';

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tDark, tLit, tNormal;
uniform float uPetal[12], uCount, uTime, uBloom;
uniform vec3 uLight, uGlass, uHeat, uShine;
uniform vec2 uRange;
const float TAU = 6.2831853;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 p = vUv * 2. - 1.;
  vec4 dark = texture2D(tDark, vUv), lit = texture2D(tLit, vUv);
  float reveal = 0., heat = 0.;
  if (uCount > 0.) {
    // clockwise from twelve o'clock, matching the order of the list
    float a = fract(atan(p.x, p.y) / TAU + 1.) * uCount;
    float r = length(p);
    for (int i = 0; i < 12; i++) {
      if (float(i) >= uCount) break;
      float d = abs(a - float(i) - .5);
      d = min(d, uCount - d);
      float inside = uCount < 1.5 ? 1. : 1. - smoothstep(.485, .515, d);
      // light floods outward from the boss, white-hot at its edge, then settles
      float edge = uPetal[i] * 1.25;
      reveal = max(reveal, inside * smoothstep(r - .12, r + .12, edge));
      float young = uPetal[i] * (1. - uPetal[i]) * 4.;
      heat = max(heat, inside * young * (exp(-pow((r - edge) / .10, 2.)) + .35 * step(r, edge)));
    }
  }
  vec4 c = mix(dark, lit, reveal);
  float glass = smoothstep(uRange.x, uRange.y, dot(lit.rgb, uGlass));
  c.rgb += uHeat * heat * (.18 + .95 * glass) * c.a;
  c.rgb += c.rgb * uBloom * (.25 + .75 * glass);
  vec3 n = normalize(texture2D(tNormal, vUv).xyz * 2. - 1.);
  vec3 toLight = vec3(uLight.xy - p, .55);
  float fall = 1. / (1. + 1.6 * dot(toLight.xy, toLight.xy));
  vec3 h = normalize(normalize(toLight) + vec3(0., 0., 1.));
  float s = pow(max(dot(n, h), 0.), 46.);
  float flame = .92 + .08 * sin(uTime * 7.3) * sin(uTime * 3.1 + 1.7);
  float metal = smoothstep(.02, .22, c.g) * (1. - .8 * glass);
  c.rgb += uShine * s * fall * uLight.z * flame * (.10 + .75 * metal) * c.a;
  c.rgb += (hash(gl_FragCoord.xy) - .5) / 255.;
  gl_FragColor = vec4(c.rgb * c.a, c.a);
}`;

export interface Art { dark: string; lit?: string; normal: string; light: Light }
export interface Relief {
  /** Swap the artwork; resolves once the new pieces are on screen. */
  show(art: Art, petals: number, lit: readonly boolean[]): Promise<void>;
  setPetals(state: readonly boolean[], instant?: boolean): void;
  setLight(x: number, y: number, power: number, instant?: boolean): void;
  bloom(): void;
  destroy(): void;
}

/** Draws a pre-rendered relief with a moving light. */
export function createRelief(canvas: HTMLCanvasElement, lost: () => void): Relief {
  const goal = new Array<number>(12).fill(0);
  const now = new Array<number>(12).fill(0);
  const light = [0, 0.4, 0];
  const aim = [0, 0.4, 0];
  let held: Texture[] = [];
  let turn = 0;
  let swell = 0;
  let drawn = 0;
  const u = {
    tDark: { value: null as Texture | null }, tLit: { value: null as Texture | null }, tNormal: { value: null as Texture | null },
    uPetal: { value: now }, uCount: { value: 0 }, uTime: { value: 0 }, uLight: { value: light }, uBloom: { value: 0 },
    uGlass: { value: [0, 0, 0] }, uRange: { value: [0, 1] }, uHeat: { value: [0, 0, 0] }, uShine: { value: [0, 0, 0] },
  };
  const stage = createStage(canvas, fragment, u, (dt, time) => {
    if (!u.tDark.value) return null;
    const at = performance.now();
    let busy = swell > 0 || aim.some((v, i) => Math.abs(v - light[i]) > 0.01);
    for (let i = 0; i < 12; i++) {
      const d = goal[i] - now[i];
      now[i] = Math.abs(d) < 0.002 ? goal[i] : now[i] + d * (1 - Math.exp(-dt * (d > 0 ? 3.4 : 6)));
      busy ||= now[i] !== goal[i];
    }
    // a flame alone needs no more than 30 frames a second
    if (!busy && at - drawn < 30) return 'skip';
    drawn = at;
    for (let i = 0; i < 3; i++) light[i] += (aim[i] - light[i]) * (1 - Math.exp(-dt * 7));
    swell = Math.max(0, swell - dt / 2.4);
    u.uBloom.value = 0.55 * Math.sin(Math.PI * Math.min(1, swell) ** 1.6);
    u.uTime.value = time;
    return busy || (light[2] > 0.01 && !resting());
  }, lost);
  const off = onStir(stage.wake);
  const setPetals: Relief['setPetals'] = (state, instant = false) => {
    for (let i = 0; i < 12; i++) { goal[i] = state[i] ? 1 : 0; if (instant) now[i] = goal[i]; }
    stage.wake();
  };
  return {
    async show(art, petals, state) {
      const mine = ++turn;
      const next = await Promise.all([art.dark, art.lit ?? art.dark, art.normal].map(stage.texture));
      if (mine !== turn) return;
      held.forEach(stage.free);
      held = next;
      [u.tDark.value, u.tLit.value, u.tNormal.value] = next;
      u.uCount.value = petals;
      const { glass, range, heat, shine } = art.light.relief;
      u.uGlass.value = glass; u.uRange.value = range; u.uHeat.value = heat; u.uShine.value = shine;
      setPetals(state, true);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    },
    setPetals,
    setLight(x, y, power, instant = false) {
      aim[0] = x; aim[1] = y; aim[2] = power;
      if (instant) light.splice(0, 3, x, y, power);
      stage.wake();
    },
    bloom() { swell = 1; stage.wake(); },
    destroy() { turn++; off(); stage.destroy(); },
  };
}
