export type Cue = 'seal' | 'unseal' | 'light' | 'turn' | 'day' | 'sigil' | 'glug';

/** How long the hall answers, in seconds. */
const HALL = 2.4;
/** D dorian over two octaves: any petals, in any order, sound well together. */
const SCALE = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880, 1046.5, 1174.66, 1396.91];

let grain: AudioBuffer | undefined;
const noise = (ctx: BaseAudioContext) => {
  if (grain?.sampleRate === ctx.sampleRate) return grain;
  grain = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = grain.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return grain;
};

/** A stone hall made of fading noise that loses its brightness as it goes. */
function hall(ctx: BaseAudioContext) {
  const n = Math.round(ctx.sampleRate * HALL);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let soft = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      soft += (Math.random() * 2 - 1 - soft) * (0.55 * (1 - k) ** 2 + 0.05);
      d[i] = soft * (1 - k) ** 3.2 * Math.min(1, i / (ctx.sampleRate * 0.012));
    }
  }
  const c = ctx.createConvolver();
  c.buffer = b;
  return c;
}

/** Wires the instrument to any context, so it can also be rendered to a buffer and measured. */
export function build(ctx: BaseAudioContext) {
  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -14;
  out.ratio.value = 5;
  const master = ctx.createGain();
  master.gain.value = 0.55;
  out.connect(master).connect(ctx.destination);
  const dry = ctx.createGain();
  dry.connect(out);
  const send = ctx.createGain();
  send.gain.value = 0.5;
  dry.connect(send);
  send.connect(hall(ctx)).connect(out);

  const tone = (at: number, hz: number, gain: number, fall: number, to = hz, rise = 0.004) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(hz, at);
    if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, at + fall * 0.6);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, at + rise + fall);
    o.connect(g).connect(dry);
    o.start(at);
    o.stop(at + rise + fall + 0.02);
  };
  /** Noise through a moving filter; `shape` is [seconds, gain] points. */
  const rustle = (at: number, from: number, to: number, q: number, shape: [number, number][]) => {
    const s = ctx.createBufferSource();
    s.buffer = noise(ctx);
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    const end = shape.at(-1)![0];
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + end);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    for (const [t, v] of shape) g.gain.linearRampToValueAtTime(v, at + t);
    s.connect(f).connect(g).connect(dry);
    s.start(at, Math.random() * 0.5);
    s.stop(at + end + 0.02);
  };
  const glass = (at: number, hz: number, gain: number) => {
    tone(at, hz, gain, 1.5);
    tone(at, hz * 2.756, gain * 0.34, 0.75);
    tone(at, hz * 5.404, gain * 0.14, 0.3);
  };
  const bell = (at: number, hz: number, gain: number, long: number) => {
    for (const [r, g, d] of [[0.5, 0.45, 1], [1, 1, 0.8], [1.183, 0.62, 0.62], [1.506, 0.34, 0.5], [2, 0.7, 0.45], [2.514, 0.22, 0.3], [3.011, 0.2, 0.24], [4.166, 0.12, 0.14]])
      tone(at, hz * r, gain * g, long * d, hz * r, 0.006);
  };

  return (cue: Cue, at: number, i = 0) => {
    if (cue === 'seal') {
      tone(at, 168, 0.55, 0.2, 58);
      rustle(at, 700, 1500, 0.8, [[0.004, 0.32], [0.05, 0.05], [0.09, 0]]);
      for (let k = 0; k < 3; k++) rustle(at + 0.05 + k * 0.03 + Math.random() * 0.02, 2600, 3200, 3, [[0.002, 0.1], [0.012, 0]]);
    } else if (cue === 'unseal') {
      tone(at, 440, 0.09, 0.5, 392, 0.02);
      tone(at + 0.09, 329.63, 0.08, 0.6, 293.66, 0.02);
    } else if (cue === 'light') glass(at, SCALE[i % SCALE.length], 0.2);
    else if (cue === 'turn') rustle(at, 1100, 3600, 0.7, [[0.05, 0.1], [0.11, 0.045], [0.2, 0.14], [0.36, 0]]);
    else if (cue === 'glug') { // three bubbles, each a rising chirp
      [0, 0.085, 0.19].forEach((t, k) => { const hz = 190 + k * 46 + Math.random() * 40; tone(at + t + Math.random() * 0.02, hz, 0.3 - k * 0.07, 0.1, hz * 2.1, 0.012); });
    } else if (cue === 'day') {
      bell(at, 146.83, 0.3, 3.4);
      bell(at + 0.62, 220, 0.2, 2.6);
      bell(at + 1.24, 293.66, 0.17, 2.4);
      [5, 7, 8, 10].forEach((n, k) => glass(at + 1.3 + k * 0.11, SCALE[n], 0.06));
    } else {
      tone(at, 120, 0.7, 0.28, 46);
      rustle(at, 3200, 1800, 0.9, [[0.003, 0.3], [0.07, 0]]);
      for (const [r, g, d] of [[1, 0.3, 1.3], [1.483, 0.2, 1], [2.09, 0.17, 0.8], [2.56, 0.12, 0.6], [3.39, 0.08, 0.4]]) tone(at, 523.25 * r, g * 0.7, d);
      [5, 8, 10, 11].forEach((n, k) => glass(at + 0.3 + k * 0.1, SCALE[n], 0.09));
    }
  };
}

let ctx: AudioContext | undefined;
let strike: ReturnType<typeof build>;
let sleep: ReturnType<typeof setTimeout>;

export async function play(cue: Cue, i = 0) {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    // do not stop the reader's own music
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
    strike = build(ctx);
  }
  const asked = performance.now();
  try { if (ctx.state !== 'running') await ctx.resume(); } catch { return; }
  if (performance.now() - asked > 400) return; // too late to belong to the press
  strike(cue, ctx.currentTime + 0.005, i);
  clearTimeout(sleep);
  sleep = setTimeout(() => void ctx!.suspend(), 9000);
}
