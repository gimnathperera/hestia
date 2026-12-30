import { Geometry, Mesh, type Texture } from 'ogl';
import { onStir, resting } from '../motion/rest';
import type { Light } from './light';
import { createStage, PatientProgram } from './stage';

const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}`;

/** The guide holds nearness (red), polished floor (green), flame or glass (blue); see art/scripts/scene.py. */
const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tScene, tGuide;
uniform vec2 uFit, uAt, uRose, uLean;
uniform float uShape, uTime, uKept, uWalk, uGust, uBlaze;
uniform vec3 uSplit, uFire, uFlame, uGlass, uShaft, uMist;
${NOISE}
void main(){
  vec2 at = (vUv - .5) * uFit + uAt;
  // near stone moves more than far stone: walk forward, or lean
  float near = texture2D(tGuide, at).r;
  vec2 uv = uRose + (at - uRose) * (1. - uWalk * .13 * near) - uLean * (near - .10) * .026;
  vec4 g = texture2D(tGuide, uv);
  // reflections tremble on the floor, wider towards the feet
  float grain = 1. / (.22 + g.r);
  float r1 = noise(vec2(uv.x * 14., uv.y * 95. * grain + uTime * .55)) - .5;
  float r2 = noise(vec2(uv.x * 31. - uTime * .3, uv.y * 210. * grain - uTime * .8)) - .5;
  uv += g.g * vec2((r1 + .5 * r2) * .020, r2 * .004) * (.35 + g.r) * (1. + 1.5 * abs(uGust));
  vec3 c = texture2D(tScene, uv).rgb;

  // the picture holds two lights: amber from the candles, the court's colour from the window
  float amber = smoothstep(uSplit.y, uSplit.z, mix(c.g / (c.r + .02), c.r / (c.b + .02), uSplit.x));
  c *= mix(vec3(1.), uFire, amber * smoothstep(.30, .95, c.b + .15)); // firelight, never white
  float breath = noise(vec2(uv.x * 2.6 + 7., uTime * 1.5)) - .5;
  float quick = noise(vec2(uv.x * 8. + g.r * 5., uTime * 5.2)) - .5;
  c *= 1. + amber * (.46 * breath + .24 * quick - .38 * abs(uGust));
  c *= 1. + (1. - amber) * (.75 * uKept + .70 * uBlaze);
  float flame = smoothstep(.62, .85, g.b);
  float glass = smoothstep(.30, .45, g.b) * (1. - flame);
  c += uFlame * flame * (.35 + .9 * noise(vec2(uv.x * 70., uTime * 6.5)));
  c += uGlass * glass * (.10 + .40 * uKept + .9 * uBlaze) * (.7 + .6 * noise(uv * 26. + uTime * .35));

  // shafts of coloured light fall from the rose
  vec2 p = (at - uRose) * vec2(uShape, 1.);
  float a = atan(p.x, -p.y), r = length(p);
  float ray = .6 * noise(vec2(a * 6. + 20., uTime * .11)) + .4 * noise(vec2(a * 15. + 60., uTime * .19));
  ray = smoothstep(.34, .74, ray) * smoothstep(1.7, .2, abs(a)) * exp(-r * 1.5) * smoothstep(.05, .20, r);
  c += uShaft * ray * (.42 + .75 * uKept + 2.2 * uBlaze) * (.35 + .65 * (1. - g.r));

  // mist, thicker far off and low down
  vec2 q = at * vec2(uShape, 1.) * 3.2;
  float mist = .6 * noise(q + vec2(uTime * .06 + uGust * .4, -uTime * .02)) + .4 * noise(q * 2.4 - vec2(uTime * .08, uTime * .03));
  mist = smoothstep(.25, .95, mist) * (.20 + .80 * (1. - g.r)) * (.22 + .40 * smoothstep(.60, .05, at.y));
  c = mix(c, uMist * (.55 + .75 * uKept + uBlaze), mist);

  c *= .34 + .20 * uKept + .16 * uBlaze;
  // dark where words are read; the veil lifts while the window blazes
  float down = 1. - vUv.y;
  c *= 1. - mix(mix(.35, .08, smoothstep(0., .30, down)), .60, smoothstep(.42, .95, down)) * (1. - .55 * uBlaze);
  c = c / (1. + .25 * c);
  // never brighter than small print can bear (4.5 to 1), except while the window blazes
  float glow = dot(pow(max(c, 0.), vec3(2.2)), vec3(.2126, .7152, .0722));
  c *= mix(pow(1. + glow / .056, -.4545), 1., min(1., uBlaze * 1.6));
  c += (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 200.;
  gl_FragColor = vec4(c, 1.);
}`;

const emberVertex = /* glsl */ `
precision highp float;
attribute vec4 seed;
uniform float uTime, uDrift, uKept, uBlaze, uPx, uShow, uAir;
uniform vec2 uLean;
varying float vGlow, vSpin;
void main(){
  float near = seed.z * seed.z;
  bool falls = uAir > .5;
  float life = fract(seed.x + uTime * (.016 + .030 * seed.y) * (falls ? .55 + .5 * step(1.5, uAir) : 1.));
  float x = fract(seed.w + uDrift * (.25 + near) + .02 * sin(uTime * (.4 + seed.y) + seed.x * 40.) * (1. + 2. * life)) * 2.3 - 1.15;
  float y = falls ? mix(1.08, -1.08 + .9 * seed.y, life) : mix(-1.08, -.1 + 1.1 * seed.y, life);
  x += uLean.x * near * .10;
  y += uLean.y * near * .06;
  float beat = sin(uTime * (2.5 + 4. * seed.y) * (falls ? .5 : 1.) + seed.w * 60.);
  float twinkle = falls ? .30 + 1.1 * pow(.5 + .5 * beat, 5.) : .65 + .35 * beat;
  vSpin = beat * 1.5 + seed.w * 6.;
  vGlow = pow(sin(3.1416 * life), .8) * twinkle * mix(.95, .42, near) * (.70 + .30 * uKept + .9 * uBlaze) * uShow;
  gl_Position = vec4(x, y, 0., 1.);
  gl_PointSize = mix(5., 20., near) * uPx * (uAir > 1.5 ? .72 : 1.);
}`;
const emberFragment = /* glsl */ `
precision highp float;
uniform float uAir;
uniform vec3 uCore, uHalo;
varying float vGlow, vSpin;
void main(){
  vec2 p = (gl_PointCoord - .5) * 2.;
  float d = length(p);
  float halo = pow(max(0., 1. - d), 2.2), core = smoothstep(.42, .0, d);
  if (uAir > 1.5) {                                                       // a scrap of leaf, turning over as it falls
    vec2 q = mat2(cos(vSpin), -sin(vSpin), sin(vSpin), cos(vSpin)) * p;
    q.y /= .18 + .82 * abs(sin(vSpin * 1.7));
    core = smoothstep(.62, .50, max(abs(q.x + .2 * q.y), abs(q.y)));
    core *= .62;
    halo *= .35;
  } else if (uAir > .5) {                                                 // a star with four points
    core = smoothstep(.26, .0, d) + .8 * smoothstep(.05, .0, abs(p.x * p.y)) * pow(max(0., 1. - d), 3.);
  }
  gl_FragColor = vec4((uCore * core + uHalo * halo * .55) * vGlow, 0.);
}`;

export interface View { /** the window's radius as a share of the picture's width */ round: number; scene: string; guide: string; /** width over height */ shape: number; /** the rose window, from the top left */ rose: [number, number]; light: Light }
export type Nave = ReturnType<typeof createNave>;

const DENSITY = [1.25, 0.9, 0.6];

/** The hall behind the book: depth, mist, shafts, candles and embers. Throws where only a still picture is wise. */
export function createNave(canvas: HTMLCanvasElement, embers: number, quit: () => void) {
  const goal = { kept: 0, walk: 0, lean: [0, 0] };
  const lean = [0, 0];
  let time = Math.random() * 500;
  let gust = 0;
  let blaze = 0;
  let blazing = 0;
  let pace = 1;
  let free = false; // Full motion: the eye may lean and walk
  let shape = 1;
  let round = 0;
  let rose: [number, number] = [0.5, 0.5];
  let held: Texture[] = [];
  let turn = 0;
  const u = {
    tScene: { value: null as Texture | null }, tGuide: { value: null as Texture | null },
    uFit: { value: [1, 1] }, uAt: { value: [0.5, 0.5] }, uRose: { value: [0.5, 0.5] }, uLean: { value: lean }, uShape: { value: 1 },
    uTime: { value: time }, uKept: { value: 0 }, uWalk: { value: 0 }, uGust: { value: 0 }, uBlaze: { value: 0 }, uShow: { value: 0 },
    uDrift: { value: 0 }, uPx: { value: DENSITY[0] },
    uSplit: { value: [0, 0, 0] }, uFire: { value: [1, 1, 1] }, uFlame: { value: [1, 1, 1] }, uGlass: { value: [1, 1, 1] }, uShaft: { value: [1, 1, 1] }, uMist: { value: [0, 0, 0] },
    uAir: { value: 0 }, uCore: { value: [1, 1, 1] }, uHalo: { value: [1, 1, 1] },
  };

  // Steps sharpness down while frames run late, and gives way to the picture as a last resort.
  let level = 0;
  let count = 0;
  let sum = 0;
  let slow = 0;
  let steady = false;
  let before = 0;
  function judge(now: number) {
    const gap = now - before;
    before = now;
    if (steady || gap > 250) return;
    sum += gap;
    if (++count < 60) return;
    const mean = sum / count;
    count = sum = 0;
    if (mean < 24) { slow = 0; return; }
    // no faster at half the work: this screen simply runs at 30, as phones do to save power
    if (slow && mean < 37 && mean > slow * 0.85) { steady = true; level = 0; density(0); return; }
    slow = mean;
    if (++level < DENSITY.length) density(level);
    else quit();
  }

  let drawn = 0;
  const density = (i: number) => { stage.setDensity(DENSITY[i]); u.uPx.value = DENSITY[i]; };
  const stage = createStage(canvas, fragment, u, (dt) => {
    if (!u.tScene.value) return null;
    const now = performance.now();
    judge(now);
    const moving = Math.abs(goal.walk - u.uWalk.value) > 0.002 || Math.hypot(goal.lean[0] - lean[0], goal.lean[1] - lean[1]) > 0.004 || blaze > 0.01 || Math.abs(gust) > 0.02;
    if (!moving && now - drawn < 30) return 'skip'; // candlelight needs no more than 30 frames a second
    drawn = now;
    const ease = (k: number) => 1 - Math.exp(-dt * k);
    // left alone, the air grows still and the battery rests
    pace += ((resting() ? 0 : 1) - pace) * ease(1.2);
    time += dt * pace;
    gust *= Math.exp(-dt * 1.7);
    blaze += ((now < blazing ? 1 : 0) - blaze) * ease(now < blazing ? 5 : 1.1);
    for (const i of [0, 1]) lean[i] += (goal.lean[i] - lean[i]) * ease(3.2);
    u.uTime.value = time;
    u.uKept.value += (goal.kept - u.uKept.value) * ease(1.4);
    u.uWalk.value += (goal.walk - u.uWalk.value) * ease(5);
    u.uShow.value += (1 - u.uShow.value) * ease(2.2);
    u.uGust.value = gust;
    u.uDrift.value += gust * dt * 0.5;
    u.uBlaze.value = blaze;
    return pace > 0.01 || moving;
  }, quit, {
    fill: true, solid: true, swift: true, density: DENSITY[0],
    over: (gl) => {
      if (!embers) return [];
      const seed = Float32Array.from({ length: embers * 4 }, Math.random);
      const program = new PatientProgram(gl, { vertex: emberVertex, fragment: emberFragment, uniforms: u, transparent: true, depthTest: false, depthWrite: false });
      program.setBlendFunc(gl.ONE, gl.ONE);
      return [new Mesh(gl, { mode: gl.POINTS, geometry: new Geometry(gl, { seed: { size: 4, data: seed } }), program })];
    },
  });

  const fit = () => {
    const box = canvas.parentElement!;
    const b = box.clientWidth / Math.max(1, box.clientHeight);
    const zoom = 1.07; // room at the edges to lean into
    const w = (b > shape ? 1 : b / shape) / zoom;
    const h = (b > shape ? shape / b : 1) / zoom;
    u.uFit.value = [w, h];
    u.uAt.value = [0.5, 1 - ((1 - h) * 0.35 + h / 2)];
    u.uRose.value = [rose[0], 1 - rose[1]];
    u.uShape.value = shape;
    stage.wake();
  };
  const size = new ResizeObserver(fit);
  size.observe(canvas.parentElement!);
  const off = onStir(stage.wake);

  return {
    async show(v: View) {
      const mine = ++turn;
      const next = await Promise.all([v.scene, v.guide].map(stage.texture));
      if (mine !== turn) return;
      held.forEach(stage.free);
      held = next;
      [u.tScene.value, u.tGuide.value] = next;
      ({ shape, rose, round } = v);
      const { split, fire, flame, glass, shaft, mist, air, core, halo } = v.light.hall;
      Object.entries({ uSplit: split, uFire: fire, uFlame: flame, uGlass: glass, uShaft: shaft, uMist: mist, uAir: air, uCore: core, uHalo: halo }).forEach(([k, value]) => { (u as Record<string, { value: unknown }>)[k].value = value; });
      fit();
    },
    /** Where the great window is on screen, in CSS pixels. */
    window() {
      const box = canvas.parentElement!;
      const [w, h] = u.uFit.value;
      return { x: ((u.uRose.value[0] - u.uAt.value[0]) / w + 0.5) * box.clientWidth, y: (0.5 - (u.uRose.value[1] - u.uAt.value[1]) / h) * box.clientHeight, r: (round / w) * box.clientWidth };
    },
    setFree(on: boolean) { free = on; if (!on) { goal.walk = 0; goal.lean = [0, 0]; } stage.wake(); },
    /** How much of the day is kept: the window warms with it. */
    setKept(v: number) { goal.kept = v; stage.wake(); },
    /** Steps into the hall as the page is read, 0 to 1. */
    walk(v: number) { if (free) goal.walk = v; },
    /** -1 to 1 either way, from the pointer or the tilt of the phone. */
    lean(x: number, y: number) { if (free) { goal.lean = [x, y]; stage.wake(); } },
    /** A page turning stirs the flames; the sign is its direction. */
    gust(v: number) { if (free) { gust = v; stage.wake(); } },
    /** The whole window blazes for a while. */
    blaze(ms: number) { blazing = performance.now() + ms; stage.wake(); },
    destroy() {
      turn++;
      size.disconnect();
      off();
      stage.destroy();
    },
  };
}
