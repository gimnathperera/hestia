export const COURTS = ['crimson', 'amethyst', 'obsidian'] as const;
export type CourtId = (typeof COURTS)[number];
type RGB = [number, number, number];

/** What falls through the air of the hall: embers rise, star dust hangs and sinks, gold leaf tumbles down. */
export const EMBERS = 0, STARS = 1, LEAF = 2;

/** The colours a court gives to everything drawn live. Page colours are in design/tokens.css. */
export interface Light {
  /** The liquid in the flask: deep, body, bright, and the second ink. */
  brew: [string, string, string, string];
  hall: {
    /** Tells candlelight from window light: 0 compares green with red, 1 red with blue; then where the change begins and ends. */
    split: RGB;
    fire: RGB; flame: RGB; glass: RGB; shaft: RGB; mist: RGB;
    air: 0 | 1 | 2; core: RGB; halo: RGB;
  };
  relief: {
    /** Weights that pick the glass out of the picture, and the range over which it counts. */
    glass: RGB; range: [number, number];
    heat: RGB; shine: RGB;
  };
  /** Sparks, from their heart outwards. */
  spark: [string, string, string, string];
}

export const LIGHTS: Record<CourtId, Light> = {
  crimson: {
    brew: ['#26020a', '#a30b1e', '#ff4632', '#3a0008'],
    hall: {
      split: [0, 0.3, 0.6], fire: [1.08, 0.7, 0.36], flame: [1, 0.66, 0.3], glass: [1, 0.13, 0.1], shaft: [1, 0.2, 0.11], mist: [0.52, 0.17, 0.09],
      air: EMBERS, core: [1, 0.8, 0.48], halo: [1, 0.3, 0.1],
    },
    relief: { glass: [1, -1.6, 0], range: [0.1, 0.45], heat: [1, 0.62, 0.3], shine: [1, 0.74, 0.4] },
    spark: ['rgb(255 246 218)', 'rgb(255 196 104 / .95)', 'rgb(255 92 40 / .34)', 'rgb(200 20 20 / 0)'],
  },
  amethyst: {
    brew: ['#13042f', '#5c17b5', '#cf86ff', '#0f6f78'],
    hall: {
      split: [1, 1, 2.4], fire: [1.04, 0.82, 0.62], flame: [1, 0.78, 0.5], glass: [0.42, 0.2, 1], shaft: [0.46, 0.34, 1], mist: [0.2, 0.16, 0.42],
      air: STARS, core: [0.95, 0.93, 1], halo: [0.5, 0.36, 1],
    },
    relief: { glass: [0, -1.2, 1], range: [0.06, 0.34], heat: [0.86, 0.66, 1], shine: [1, 0.88, 0.76] },
    spark: ['rgb(255 252 255)', 'rgb(222 196 255 / .95)', 'rgb(140 84 255 / .34)', 'rgb(70 20 190 / 0)'],
  },
  obsidian: {
    brew: ['#6a2200', '#e07c08', '#ffdc7a', '#7a2a02'],
    hall: {
      split: [0, 0.44, 0.68], fire: [1.08, 0.78, 0.42], flame: [1, 0.72, 0.34], glass: [1, 0.42, 0.06], shaft: [1, 0.52, 0.14], mist: [0.36, 0.2, 0.07],
      air: LEAF, core: [1, 0.86, 0.46], halo: [1, 0.56, 0.12],
    },
    relief: { glass: [1, -1.35, 0], range: [0.06, 0.3], heat: [1, 0.78, 0.36], shine: [1, 0.82, 0.46] },
    spark: ['rgb(255 252 228)', 'rgb(255 214 110 / .95)', 'rgb(255 150 24 / .34)', 'rgb(190 90 0 / 0)'],
  },
};
