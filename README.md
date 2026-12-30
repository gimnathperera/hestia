<div align="center">

<img src="public/icons/icon-512.png" width="112" alt="Hestia's emblem: a hearth flame in a gothic arch">

# Hestia

**Keep your daily rituals in an enchanted royal grimoire.**

Each ritual is a petal of stained glass. Keep it, and the window lights.

### [Open Hestia](https://hestia-live.netlify.app)

Free, no account, works offline. Your book stays on your own device.

<br>

<img src="docs/screens/hero.webp" alt="Hestia on a desktop and a phone: a golden rose window four fifths lit in ruby glass, beside the day's rituals in carved gold frames">

</div>

## Seal a ritual, light the glass

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/screens/sealing-still.webp">
  <source type="image/avif" srcset="docs/screens/sealing.avif">
  <img src="docs/screens/sealing-still.webp" alt="Two rituals are sealed in wax. Each sends a spark to the rose window, and more of its glass lights up">
</picture>

- **A rose window for every day.** It fills as you keep your rituals, and is whole when the day is done
- **Rituals that fit your life.** Every day, chosen weekdays, or a number of times a week on any days
- **A calendar of gems, under the real moon.** See each day at a glance, with the true phase of the moon
- **A history drawn in stars.** 30 days, 90 days or a year, and how well each ritual was kept
- **An elixir that rises with constancy.** The flask holds your last 30 days
- **Sigils to earn**, kept in the Reliquary
- **Yours alone.** Nothing leaves your device, and backups are a file you own

## Three courts

Each has its own metal, glass, light and elixir.

| Crimson Court | Amethyst Crown | Obsidian Gold |
|:---:|:---:|:---:|
| <img src="docs/screens/today-crimson.webp" alt="Today in the Crimson Court: antique gold and ruby glass in a candlelit cathedral"> | <img src="docs/screens/today-amethyst.webp" alt="Today in the Amethyst Crown: champagne gold and violet glass in a moonlit chapel"> | <img src="docs/screens/today-obsidian.webp" alt="Today in Obsidian Gold: burnished gold and amber glass in a hall of black marble"> |
| Antique gold, ruby glass, rising embers | Champagne gold, violet glass, star dust | Burnished gold, amber glass, flakes of gold leaf |

## In your pocket

Made for the phone first. Install it from the browser and it opens like any other app, with or without a connection.

| | | |
|:---:|:---:|:---:|
| <img src="docs/screens/phone-today-framed.webp" alt="Today on a phone, with the rose window above the day's rituals"> | <img src="docs/screens/phone-calendar-framed.webp" alt="The calendar on a phone: a month of violet gems under a nearly full moon"> | <img src="docs/screens/phone-history-framed.webp" alt="History on a phone: thirty days drawn as a constellation"> |
| **Today** | **Calendar** | **History** |
| <img src="docs/screens/phone-rituals-framed.webp" alt="The list of rituals on a phone, each in a carved gold frame"> | <img src="docs/screens/phone-ritual-framed.webp" alt="One ritual on a phone: its medallion, its longest run and its last thirteen weeks"> | <img src="docs/screens/phone-themes-framed.webp" alt="Choosing between the three courts in Settings on a phone"> |
| **Rituals** | **One ritual** | **Courts** |

## On the desktop

<img src="docs/screens/calendar.webp" alt="The calendar on a desktop, with the chosen day open beside the month in an ornate gold frame">

<img src="docs/screens/history.webp" alt="History on a desktop: a constellation of days beside the record of each ritual">

## How it is made

- **Svelte 5, Vite and TypeScript**, with no server behind it
- **Real carved ornament.** The metal, glass and medallions are modelled and rendered in [Blender from scripts](docs/art-pipeline.md), then cut into borders that stay crisp at any size
- **Live light.** The hall, the glass and the flask are drawn in WebGL, and each has a still picture for browsers without it
- **Offline by its own service worker**, with updates that wait for you to accept them
- **For everyone.** Three levels of movement, keyboard use throughout and names for screen readers. Automated tests run in Chromium, WebKit and Firefox

## Run

Needs Node 24.

```bash
npm install
```

```bash
npm run dev -- --port 5178
```

| Address | Shows |
|---|---|
| `/` | The app |
| `/?sample` | A lived-in sample book. Add `&court=amethyst` or `&court=obsidian` |
| `/studio.html` | Every component in every state |

The last two exist only on the dev server.

## Check

| Command | Does |
|---|---|
| `npm run check` | Types |
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser tests. Run `npx playwright install` once first |
| `npm run build`, then `npm run preview` | The release, with offline use and installing |

## Publish

Netlify publishes every push to `main`, unless only notes, tests or art scripts changed. See [docs/offline.md](docs/offline.md).

## More

- [Design system](docs/design-system.md)
- [How the book is saved](docs/data.md)
- [Offline, installing and updates](docs/offline.md)
- [Art pipeline](docs/art-pipeline.md)

## Credits

- Fonts: [Cormorant](https://github.com/CatharsisFonts/Cormorant), [Alegreya Sans](https://github.com/huertatipografica/Alegreya-Sans) and [Grenze Gotisch](https://github.com/Omnibus-Type/Grenze-Gotisch), under the [SIL Open Font License](art/fonts/OFL.txt)
- Libraries: [Svelte](https://svelte.dev), [Dexie](https://dexie.org) and [OGL](https://github.com/oframe/ogl)
