# Art pipeline

All ornament is generated from scripts in `art/scripts` and rendered in Blender 5.3 (Cycles, GPU).

1. **Render** raw PNGs to `art/out` (ignored by Git, reproducible):

   ```bash
   art/render.sh "frame.py L 240 64" "medallion.py sun 200 64 normals" "rose.py 5 lit 165 64" "rose.py 5 dark 165 64 normals"
   ```

   Jobs run one at a time on purpose. Two Cycles jobs together run a 16 GB Mac out of GPU memory.

   Every script takes `court=amethyst` or `court=obsidian`. Without it you get Crimson. Other courts render to `art/out/<court>`.

2. **Process** into `public/art/<court>` and one typed manifest per court in `src/design/art`:

   ```bash
   art/.venv/bin/python art/scripts/process.py
   ```

3. **Icons**, only after changing the emblem, `brand.py icon` or the wide hall in Crimson:

   ```bash
   node art/scripts/icons.mjs
   ```

## Courts

`COURTS` in `kit.py` holds every material and light of each court. Shapes never read it, so measurements hold everywhere. Surface maps (`normals`), the hall's `guide` maps and the moon do not depend on the court: they are rendered in Crimson only and shipped once, in `shared`.

`process.py` stops if a court lacks a piece that Crimson has, if a rail shows a seam, or if one device would have to fetch more than 4 MB for a court.

## Rules that keep the borders clean

- **Light depends on direction only** (`build_world` in `kit.py`). Never add positioned lamps: a repeating rail tile would then shade differently at each end and show a seam.
- **Rails use the `even` gold.** Random wear would leave a brightness step at each join.
- **Corners are fixed size.** Flowers and leaves belong in corners or crests. The rail carries only a vine that makes one full wave per tile, so it meets itself at every join.
- **Keep foliage and its shadow inside the corner piece.** `process.py` compares each join with the slice that sat there in the unbroken render and stops if the mean difference exceeds 12/255. A leaf that crosses the join fails this check.
- Frames render with three rail tiles. `process.py` keeps corner + the middle tile + corner. `border-image-repeat: round` fits a whole number of tiles.
- **Foliage grows past the box.** The `out` value is how far. Leave at least that much room around a frame, and keep text clear of the leaves: `tests/borders.spec.ts` reads the artwork and fails if a word touches metal.

## Measurements

Units are 100 CSS px in the render. `out` is in CSS px.

| Sculpt | Corner w x h | Tile | Rail centre | Radius | Shipped as |
|---|---|---|---|---|---|
| L: flowered acanthus corner | 2.00 x 2.00 | 0.48 | 0.70 | 0 | `frame-m` at 50 px per unit (out 22) |
| S: rounded, leaf-wrapped end with a flower | 0.84 x 0.54 | 0.24 | 0.19 | 0.33 | `frame-s` at 100 (out 12), at least 84 px high |
| B: the same without flower or vine | 0.58 x 0.37 | 0.16 | 0.13 | 0.22 | `frame-b` at 100 (out 8), at least 58 px high |

These live in both `frame.py` (`SPEC`) and `process.py` (`SCULPT`, `FRAMES`). Change them together. `band` and `band-v` are one tile of the L rail, for edges without corners.

- **Never use `image-set()` for a border image.** WebKit mis-scales it above 1x and breaks every iPhone. Use `pick()`. `tests/pixels.spec.ts` guards this.

## What each script makes

| Script | Output | Final settings |
|---|---|---|
| `foliage.py` | Leaves, scrolls and flowers used by `frame.py` | not run directly |
| `frame.py <L, S or B>` | Frames | 240, 450 and 600 ppu, 64 samples |
| `frame.py <crest-top, crest-bottom, crest-s-top or crest-s-bottom>` | Palmette crests | 240 ppu (small: 200), 64 samples |
| `frame.py socket` | The beaded seat of a wax seal | 420 ppu, 64 samples |
| `medallion.py <symbol>` | 15 ritual medallions, shapes in `symbols.py` | 200 ppu, 64 samples, normals |
| `scene.py <tall or wide> <height> <samples> guide` | What the live hall needs to know about the scene: nearness in red, polished floor in green, flame or glass in blue | 1300 to 1500 px high, one size |
| `medallion.py sigil-<name>` | 7 milestone sigils | 200 ppu, 64 samples |
| `rose.py <1-12> <lit or dark>` | Rose windows | 165 ppu, 64 samples, normals on dark |
| `objects.py <name>` | `seal`, `seal-plus`, `candle-1` to `candle-3`, `moon` | 180 to 300 ppu, 64 samples |
| `objects.py <flask or flask-stopper>` | Gold mount and stopper of the elixir | 300 ppu, 64 samples |
| `brand.py <emblem, seal or icon>` | The sign of Hestia. `icon` in Crimson only | 300 ppu (seal 200), 64 samples |
| `scene.py <wide or tall>` | The nave behind the app | 1300 or 1500 px high, 72 samples |

`process.py` rebuilds only what changed. A new asset family needs a line in its `FAMILIES` table.

## Rose window

`rose.py <N> lit` and `rose.py <N> dark` render the same window fully lit and fully dark. The app reveals the lit image one sector per ritual, so the glow each petal throws on the gold is rendered, not faked.

## The gallery

`node art/scripts/gallery.mjs` photographs the running dev server for the README into `docs/screens`. Add `stills` or `moving` to retake only one kind. `article` makes the GIFs and cover in `docs/article` instead, through `gif.py`. It uses the sample book on a fixed day, so only a change in the app changes the pictures. Look at every picture before committing it.
