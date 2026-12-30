import { toDate, type Day } from './dates';

const SYNODIC = 29.530588853;
/** Mean elongation plus its largest periodic terms (Meeus, ch. 48): good to a few hours. */
export function moonAge(day: Day): number {
  const jd = toDate(day).getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545) / 36525;
  const rad = Math.PI / 180;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = (357.5291092 + 35999.0502909 * T) * rad;
  const N = (134.9633964 + 477198.8675055 * T) * rad;
  const d = D * rad;
  const angle = D + 6.289 * Math.sin(N) - 2.1 * Math.sin(M) + 1.274 * Math.sin(2 * d - N) + 0.658 * Math.sin(2 * d);
  return ((((angle % 360) + 360) % 360) / 360) * SYNODIC;
}

const NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];

export function moon(day: Day) {
  const phase = moonAge(day) / SYNODIC; // 0 new, 0.5 full
  // principal phases last about a day either side; the rest fill the gaps
  const near = Math.round(phase * 4) / 4;
  const exact = Math.abs(phase - near) < 0.75 / SYNODIC;
  const name = exact ? NAMES[(near * 8) % 8] : NAMES[Math.floor(phase * 4) * 2 + 1];
  return { phase, lit: (1 - Math.cos(phase * 2 * Math.PI)) / 2, name };
}

/** Outline of the lit part of a disc of radius 1, as an SVG path. */
export function moonPath(phase: number, south = false): string {
  const waxing = phase < 0.5;
  const k = Math.cos(phase * 2 * Math.PI);
  const right = waxing !== south ? 1 : 0;
  const bulge = (k > 0) === (right === 1) ? 0 : 1;
  return `M0,-1 A1,1 0 0 ${right} 0,1 A${Math.abs(k).toFixed(4)},1 0 0 ${bulge} 0,-1Z`;
}
