import type { Light } from './light';
import { createStage } from './stage';

/** The canvas in Blender units: the mount's picture (FRAME in art/scripts/objects.py) and one unit of air above it. GLASS, NECK and LIP match too. */
const VIEW = { w: 2.4, h: 4.2, y: 0.74 };

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uLevel, uTilt, uTime, uSlosh, uBoil, uAir;
uniform vec3 uDeep, uBody, uHot, uInk;
const float R = .80, NECK = .175, LIP = 1.20;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p){ return .55 * noise(p) + .29 * noise(p * 2.1 + 7.) + .16 * noise(p * 4.3 + 3.); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }

void main(){
  vec2 p = (vUv - .5) * vec2(${VIEW.w.toFixed(1)}, ${VIEW.h.toFixed(1)}) + vec2(0., ${VIEW.y});
  float t = uTime;
  vec2 q = abs(p - vec2(0., .95)) - vec2(NECK, LIP - .95);
  float d = smin(length(p) - R, length(max(q, 0.)) + min(max(q.x, q.y), 0.), .12);
  float inside = smoothstep(.008, -.008, d);
  float round_ = sqrt(max(0., 1. - dot(p, p) / (R * R)));
  float pipe = sqrt(max(0., 1. - p.x * p.x / (NECK * NECK)));
  float z = mix(round_, pipe, smoothstep(.66, .80, p.y));

  // where the liquid stands: it fills the belly, and only a full flask climbs the neck
  float top = mix(-.80, .60, uLevel) + .36 * smoothstep(.94, 1., uLevel);
  float w = max(.10, top < .72 ? sqrt(R * R - top * top) : NECK);
  float wave = (.003 + .018 * uSlosh) * sin(p.x * 5.2 + t * 2.3) + (.003 + .007 * uBoil + .010 * uSlosh) * sin(p.x * 13. - t * 3.7);
  float y0 = top + p.x * uTilt + wave * min(1., w * 2.);
  float ell = w * .19;
  float x = p.x / w;
  float front = y0 - ell * sqrt(max(0., 1. - x * x));
  float body = smoothstep(.008, -.008, p.y - front);
  float disc = 1. - smoothstep(.96, 1.02, length(vec2(x, (p.y - y0) / ell)));

  // two inks that never quite mix
  float n1 = fbm(p * 1.9 + vec2(t * .05, -t * .10));
  vec2 warp = p * 2.6 + 2.6 * vec2(n1, fbm(p * 2.1 - t * .07 + 9.));
  float n2 = fbm(warp + vec2(t * .06, -t * .17));
  float deep = clamp((top - p.y) / 1.5, 0., 1.);
  vec3 c = mix(uBody, uDeep, smoothstep(.05, 1., deep * .75 + (1. - z) * .55));
  c = mix(c, uInk, smoothstep(.46, .70, n2) * .78);
  c += uHot * pow(1. - abs(n2 * 2. - .92), 9.) * .42;                             // bright threads between them
  c += uHot * exp(-length((p - vec2(0., -.72)) * vec2(.8, 1.)) * 3.) * (.42 + .40 * uBoil) * (.75 + .5 * noise(vec2(t * 1.3, 3.)));
  c += uHot * exp((p.y - front) * 7.) * .26;
  c *= .42 + .74 * z;

  // bubbles: they swell and wobble as they climb
  for (int i = 0; i < 20; i++) {
    float f = float(i), s = hash(vec2(f, 4.7));
    if (f > 5. + 15. * uBoil) break;
    float k = fract(t * (.075 + .11 * s + .10 * uBoil) + s * 7.3);
    float by = mix(-.77, top, k);
    float room = sqrt(max(.01, R * R - by * by)) * .86;
    float size = (.010 + .034 * hash(vec2(f, 1.3)) * hash(vec2(f, 1.3))) * (.55 + .75 * k);
    vec2 b = p - vec2((hash(vec2(f, 9.1)) * 2. - 1.) * min(room, .22 + .62 * k) + .022 * sin(t * (2. + 3. * s) + f), by);
    b.x *= 1. + .10 * sin(t * 7. + f);
    float r = length(b) / size;
    float ring = smoothstep(1., .86, r) * smoothstep(.45, .97, r);
    c = mix(c, c * .72 + uHot * .16, smoothstep(1., .9, r) * body);
    c += (uHot * .95 + .10) * ring * (.45 + .55 * smoothstep(-.8, .8, -b.y / size)) * body;
    c += vec3(1., .96, .9) * smoothstep(.34, .10, length(b / size - vec2(-.34, .38))) * .9 * body;
  }

  // empty glass above, with a breath of mist lying on the liquid
  vec3 air = uDeep * .16 + vec3(.012, .008, .010);
  float mist = fbm(vec2(p.x * 3.2 + n1, p.y * 3.4 - t * .32)) * exp(-max(0., p.y - y0) * 2.4);
  air += mix(uBody, uHot, .55) * mist * (.20 + .45 * uAir) * step(.02, uLevel);
  vec3 col = mix(air, c, body);
  float a = mix(.62 + .2 * mist, 1., body);

  // the surface, seen from a little above, with froth gathering at its edge
  vec2 s2 = vec2(x, (p.y - y0) / ell);
  vec3 skin = mix(uBody, uHot, .42 + .30 * n2) * (.62 + .30 * s2.y);
  vec2 g = vec2(p.x, p.y - y0) * 17. + vec2(3., t * .12);
  vec2 id = floor(g);
  float froth = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 o = id + vec2(mod(float(i), 2.), floor(float(i) / 2.)) - vec2(step(fract(g.x), .5), step(fract(g.y), .5));
    float h1 = hash(o), life = fract(h1 * 5. + t * (.22 + .5 * h1));
    float r = length(g - o - .5 - .75 * vec2(h1 - .5, hash(o + 3.) - .5)) / (.12 + .46 * hash(o + 8.) * life);
    float edge = smoothstep(.45, .95, length(s2)) * .75 + .55 * uBoil;
    froth += smoothstep(1., .84, r) * (.30 + .70 * smoothstep(.5, .95, r)) * step(h1, edge) * (1. - smoothstep(.92, 1., life));
  }
  skin += (uHot * .7 + .16) * min(1., froth) * .75;
  skin += uHot * smoothstep(.82, 1., length(s2)) * .55;
  col = mix(col, skin, disc);
  a = max(a, disc);

  // the glass itself: bright at its edges, with a gothic window mirrored in its shoulder
  float rim = pow(1. - z, 2.6);
  col += (mix(vec3(.95, .90, .86), uHot, .35)) * rim * .42;
  float belly = smoothstep(.70, .60, p.y);
  vec2 at = vec2(atan(p.x, round_ * R), asin(clamp(p.y / R, -1., 1.)));
  vec2 v = (at - vec2(-.66, .42)) / vec2(.24, .36);
  float head = 1. - .9 * pow(abs(v.x), 1.7) * smoothstep(0., 1., v.y + .4);
  float pane = smoothstep(1., .90, abs(v.x)) * smoothstep(-1., -.94, v.y) * smoothstep(head, head - .08, v.y);
  pane *= smoothstep(.05, .10, abs(v.x)) * smoothstep(.04, .09, abs(v.y + .15));
  col += vec3(1., .95, .88) * pane * .34 * belly;
  col += mix(vec3(1., .8, .6), uHot, .5) * smoothstep(.10, .0, abs(length(p - vec2(-.05, .04)) - .69)) * smoothstep(.2, .9, dot(normalize(p + .001), normalize(vec2(.75, -.62)))) * .30 * belly;
  col += vec3(1., .95, .9) * smoothstep(.030, .0, abs(p.x + .095)) * smoothstep(.72, .84, p.y) * .42;
  a = max(a, clamp(rim * .9 + pane * .4, 0., 1.));
  col *= inside; a *= inside;

  // light and vapour escape
  col += uHot * exp(-max(d, 0.) * 6.5) * (1. - inside) * (.04 + .30 * uLevel * uLevel) * (.85 + .15 * sin(t * 1.7));
  float up = p.y - LIP + .02;
  float smoke = 0.;
  for (int i = 0; i < 2; i++) {                                                  // it seeps out on both sides of the stopper
    float sd = i == 0 ? -1. : 1.;
    float sway = (.13 * sin(p.y * 3.1 - t * .80 + sd * 1.3) + .06 * sin(p.y * 7.3 - t * 1.45 + sd * 2.1)) * smoothstep(0., .5, up);
    float drift = p.x - sd * (.23 + .05 * up) + sway;
    float wide = .045 + .20 * max(0., up);
    smoke += exp(-drift * drift / (wide * wide)) * smoothstep(.25, .75, fbm(vec2(drift * 5.5 + sd * 5., p.y * 2.7 - t * .62)) + .12);
  }
  smoke *= smoothstep(-.03, .05, up) * smoothstep(1.55, .25, up) * uAir;
  col += mix(uBody, uHot, .45) * smoke * .62;
  a = max(a, min(.4, smoke * .34));
  col += (hash(gl_FragCoord.xy + fract(t)) - .5) / 220. * a;
  gl_FragColor = vec4(col, a);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export type Pace = 'full' | 'gentle' | 'still';

/** Glass and liquid behind the flask's gold mount. It settles at `level` (0 to 1), sways when nudged and boils when full. */
export function createElixir(canvas: HTMLCanvasElement, lost: () => void) {
  let level = 0;
  let goal = 0;
  let tilt = 0;
  let speed = 0;
  let pace: Pace = 'full';
  let awake = true;
  let time = 20 + Math.random() * 60;
  let drawn = 0;
  const u = {
    uLevel: { value: 0 }, uTilt: { value: 0 }, uTime: { value: time }, uSlosh: { value: 0 }, uBoil: { value: 0 }, uAir: { value: 0 },
    uDeep: { value: [0, 0, 0] }, uBody: { value: [0, 0, 0] }, uHot: { value: [0, 0, 0] }, uInk: { value: [0, 0, 0] },
  };
  const stage = createStage(canvas, fragment, u, (dt) => {
    const still = pace === 'still';
    const energy = Math.min(1, Math.abs(speed) * 0.4 + Math.abs(goal - level) * 2);
    const now = performance.now();
    if (!still && energy < 0.02 && now - drawn < 30) return 'skip'; // simmering needs no more than 30 frames a second
    drawn = now;
    speed += (-46 * tilt - 2.2 * speed) * dt;
    tilt += speed * dt;
    level = still ? goal : level + (goal - level) * (1 - Math.exp(-dt * 1.8));
    if (still) tilt = speed = 0;
    else time += dt * (pace === 'gentle' ? 0.4 : 1);
    u.uTime.value = time;
    u.uLevel.value = level;
    u.uTilt.value = tilt;
    u.uSlosh.value += (energy - u.uSlosh.value) * (1 - Math.exp(-dt * 3));
    u.uBoil.value = Math.max(0, level - 0.55) / 0.45 * (pace === 'full' ? 1 : 0.35);
    u.uAir.value = pace === 'full' ? 0.25 + 0.75 * level : 0;
    return !still && awake;
  }, lost, { fill: true, density: Math.min(devicePixelRatio, 2) });
  return {
    /** The first drawing is on the canvas. */
    poured: stage.compiled.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))),
    pour(brew: Light['brew']) { [u.uDeep.value, u.uBody.value, u.uHot.value, u.uInk.value] = brew.map(rgb); stage.wake(); },
    set(to: number, how: Pace) { goal = to; pace = how; stage.wake(); },
    nudge(v: number) { speed = Math.max(-1.7, Math.min(1.7, speed + v)); stage.wake(); },
    /** A resting page simmers no longer. */
    rest(on: boolean) { awake = !on; if (!on) stage.wake(); },
    destroy: stage.destroy,
  };
}
