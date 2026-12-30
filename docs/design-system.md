# Hestia: design system

Run `npm run dev -- --port 5178`, then open `/` for the app, `/?sample` for a lived-in sample book and `/studio.html` for every component in every state. The last two exist only on the dev server. Add `court=amethyst` or `court=obsidian` to either of the last two, as in `/?sample&court=obsidian#/today`.

## Where things live

| Folder | Holds |
|---|---|
| `src/design` | Tokens, fonts, base styles, icons, `Metal`, `OrnateFrame`, `Band`, one generated art manifest per court in `art/` |
| `src/ui` | Components |
| `src/screens` | One file per screen |
| `src/scene` | WebGL: `stage` (canvas that sleeps when idle), `relief` (rose, medallion), `elixir` (the flask), `nave` (the hall), `light` (what each court gives them) |
| `src/motion` | The spark layer |
| `src/domain` | Dates, schedules, streaks, moon, sigils, backups. No interface code; unit tested |
| `src/state` | The open book, `keeper` (saving), settings, route, floating interface, `court` (the theme on screen), `edition` (offline and updates), `install`. See [offline.md](offline.md) |
| `src/data` | The database. See [data.md](data.md) |

## Rules

- **Save first, then celebrate.** `book.toggle` journals the change before any animation, and nothing waits for one to finish.
- **Three motion modes.** `data-motion` on the root element is `full`, `gentle` or `still`. Reduced motion on the device selects `still`. New motion must read `settings.motion` or use the `--t-*` durations.
- **Every canvas has a picture beneath it.** Without WebGL the rose, flask and medallion still show the right state.
- **Function speaks plainly.** Lyrical words belong in headings, never in controls or errors.
- **Targets are 48 px, text is 13 px or more.** The seven calendar columns are the only exception, at 41 px wide on a 320 px screen.
- **Figures are always lining.** The `font` shorthand resets this, so `base.css` enforces it.
- **Large titles are capped by `vw`**, so doubling the text size never pushes a page sideways.

## Courts

A court is a theme: its own metal, glass, light and air. The hall, the borders and every measurement are the same in all three.

| | Crimson Court | Amethyst Crown | Obsidian Gold |
|---|---|---|---|
| Metal | Antique gold | Champagne gold | Burnished gold |
| Glass | Ruby | Violet, milky where thick | Amber |
| Hall | Candlelit stone | Moonlit stone | Black marble, gold veins |
| In the air | Embers rising | Star dust | Flakes of gold leaf |
| In the flask | Blood | Violet poison | Molten gold |

- **Colours in the page** come from `tokens.css`, one block per court. Never write a colour into a component. Any element can carry `data-court`, which is how each card in Settings wears its own court.
- **Colours drawn live** come from `scene/light.ts`, through `court.light`.
- **Pictures** come from `court.art[...]`, never from a manifest directly. Keep them in `$derived`, or they stay behind when the court changes.
- `court.choose()` fetches the new version of every picture on the page before anything changes, then crossfades. If a fetch fails the old court stays and the reader is told.
- Only the chosen court is downloaded, plus three small previews when the cards are shown.
- To add a court: a row in `COURTS` in `kit.py` and in `process.py`, a block in `tokens.css`, an entry in `light.ts`, and a card in `Courts.svelte`.

## Brand

| Piece | Where |
|---|---|
| Carved emblem with the name | `Emblem.svelte`: welcome and the foot of Settings |
| Simple mark | `Mark.svelte`, in the court's colours: desktop side rail. `public/favicon.svg` is the same drawing in Crimson |
| Wax seal | `brand-seal`, broken by `Threshold.svelte` at the first launch |
| Icons and social picture | `public/icons`, made by `art/scripts/icons.mjs` |

The mark is a hearth flame in a pointed arch. Below 24 px the favicon drops the inner flame. Icons stay Crimson in every court, because an installed app cannot reliably change its icon. The name is set in Grenze Gotisch.

"Hestia" is the app. "Rituals" are the habits in it. The database, the journal and `rituals-opened` keep their first names: renaming them would make existing books look empty.

## How a day is counted

- A petal is a ritual that counts today. Weekly rituals wait under "Any day this week" and join the window when kept, or when every remaining day is needed to reach the target.
- Today stays open: an unkept ritual does not break a run or lower a percentage until the day is over.
- A changed schedule applies from its day on. The past keeps the old one.

## Tests

`npm test` covers the rules. `npm run test:e2e` runs the app in Chromium, WebKit and Firefox plus iPhone and Pixel profiles: layout at five widths, target and text sizes, axe, contrast read from real pixels, border painting, choosing courts, offline use, updates, and the main journeys. Accessibility and contrast run in all three courts.

## Carved gold

Every border and button is carved gold acanthus, not a line. Four pieces cover the app:

| Piece | Use it for |
|---|---|
| `Metal` | Carved border on any positioned box. `size` m, s or b, `crest` none, top or both, `k` to scale |
| `OrnateFrame` | A panel with `Metal` and its own padding: ritual rows (s), pages and dialogs (m) |
| `PlaqueButton` | The main button: coloured or black enamel set in gold |
| `Band` | The vine rail alone, for navigation, headers and sheets |

Plain lines remain only as dividers between list rows, under text fields and around small calendar days, where carving would blur.

## The flask

`Elixir.svelte` shows 30-day consistency. The gold mount and the stopper are rendered; the glass and liquid are drawn live behind them by `elixir.ts`, whose `GLASS`, `NECK` and `LIP` must match `objects.py`. The liquid climbs the neck only above 94%, and from 90% the stopper rattles. Gentle slows the bubbles and drops the vapour; Still shows the level and nothing moves.

## Atmosphere and ceremony

| Part | Where | Notes |
|---|---|---|
| The hall | `src/scene/nave.ts`, `Backdrop.svelte` | One shader over the rendered scene and its guide map. It brightens as the day is kept |
| Stirring it | `src/scene/air.ts` | `gust` on page turns, `blaze` for the day's end, `lean` and `walk` for depth |
| Glint | `src/motion/glint.ts` | One border at a time, every 9 to 17 seconds |
| Rest | `src/motion/rest.ts` | After a minute untouched, the hall and the rose stop drawing |
| Ceremonies | `Ceremony.svelte` | Under 3 seconds. The page steps back; any press ends it and goes no further. They wait for open sheets |
| Sound | `src/sound` | Synthesised, no audio files. Off by default and not downloaded until wanted |

| Movement | Hall | Embers, leaning, glints, runes |
|---|---|---|
| Full | Alive | Yes |
| Gentle | Candles and mist only | No |
| Still | The picture | No |

- The live hall needs a graphics chip. Without one, or if frames stay slow after two steps down in sharpness, the picture takes over.
- The hall draws at 30 frames a second while calm and at full rate while something moves.
- Its shader carries its own dark veil so words stay readable. If you brighten it, measure contrast again with every ritual kept.
- Shaders compile in the background (`PatientProgram` in `stage.ts`), because asking for the result at once froze the page on a device's first visit. Keep a picture in place until `compiled` resolves.
- A canvas cannot be reused once its WebGL context is released. Remount it instead.
