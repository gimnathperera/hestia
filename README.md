# Hestia

A ritual tracker in the form of an enchanted royal grimoire. Each ritual is a petal of stained glass, and keeping it lights the window. Everything is stored on the reader's own device: no account, no server.

- Three courts, each with its own metal, glass and light: Crimson Court, Amethyst Crown and Obsidian Gold
- Works offline and installs like an app
- Three levels of movement, screen reader support and full keyboard use

Built with Svelte 5, Vite and TypeScript. The live scenes use WebGL, and the ornament is rendered in Blender from scripts.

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
- [Original design plan](docs/design-plan.md)
