# Offline, installing and updates

All of this runs only in a built release: `npm run build`, then `npm run preview`. The dev server has no service worker.

## What is kept on the device

| Cache | Holds | Filled by |
|---|---|---|
| `hestia-shell-<version>` | The page, scripts, styles, fonts and icons of one release, about 290 KB | `worker/sw.ts`, when it installs |
| `hestia-art` | Art of the court on screen, at this screen's sharpness, 1.3 to 3.7 MB | `src/state/edition.svelte.ts`, 2.5 seconds after launch |

- `offline()` in `vite.config.ts` writes the file list and version into `sw.js`. Any changed file makes a new version.
- Only the page knows its court and screen, so the page fetches the art. A newly chosen court is kept too, and earlier ones stay until their files leave the app.
- If an exact picture is missing offline, the worker gives the same piece at another sharpness or from the last release.
- If a screen starts asking `pick()` for a new size limit, update `forScreen` in `edition.svelte.ts` to match.
- With Data Saver on, only pictures that were seen are kept.

## Updates

1. The browser looks for a new `sw.js` at each launch. An app left open looks again on return, at most once an hour.
2. The new release installs beside the old one and waits. The reader sees "A new version of Hestia is ready", but never over an open form or a ceremony. Settings keeps the offer after the notice is closed.
3. "Update" finishes saving, switches release and reloads. Changes are in the journal the moment they are made, so none depend on this.
4. Other open windows stay on the old release, with its files, until they are updated too.

If nobody presses Update, the new release takes over once every window has been closed. A release whose page and scripts do not match, as when a visit falls in the middle of publishing, is refused and tried again later.

## Installing

| Where | What the reader sees |
|---|---|
| Chrome, Edge, Samsung Internet | "Install Hestia", using the browser's own prompt |
| iPhone and iPad | "Add to home screen", with the three steps |
| Safari on a Mac | "Install Hestia", with the steps for the Dock |
| Firefox on a desk, or already installed | Nothing |

Apple keeps an installed app's storage apart from Safari's. That is why the welcome page offers this before a book is begun, and why the steps say to carry a backup across when there already is one. In the installed iPhone app, backups go through the share sheet instead of a download.

The pictures in the install dialog come from `node art/scripts/shots.mjs`.

## Publishing

Netlify builds and publishes every push to `main`, following `netlify.toml`.

- A push that changes only notes, tests or art scripts is skipped. Each release costs credits, so group changes.
- `/assets/*` and `/art/*` are cached for a year, because their names change with their contents. Everything else is checked for a newer version on each visit.
- The previous release's files leave the server at once. Open windows keep working from their own copy, but cannot fetch a court they have never used until they update.
- The site's address is filled in for the social picture during the build.
- A reader's book belongs to the address. Changing the domain leaves every book behind, unless it is carried over with a backup.
- Service workers need HTTPS. Only `localhost` is exempt, so a phone cannot test this over the local network.

## Tests

`tests/offline.spec.ts` builds the app and serves it from its own small server, which the test can switch off or move to a newer release. It runs in all five browser profiles. Real iPhone installation cannot be tested this way.
