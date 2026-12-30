/**
 * Serves Hestia without a connection. The build fills in the two constants
 * (`offline()` in vite.config.ts), so every release is a different file and the
 * browser notices it by itself. See docs/offline.md.
 */
const sw = self as unknown as ServiceWorkerGlobalScope;
const VERSION = '__VERSION__';
const FILES: string[] = JSON.parse('__FILES__');

const SHELL = `hestia-shell-${VERSION}`;
/** Filled by the page, which knows its court and screen: src/state/edition.svelte.ts */
const ART = 'hestia-art';

sw.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(SHELL);
  // names under /assets carry a hash and never change; the rest must come fresh
  await cache.addAll(FILES.map((f) => new Request(f, { cache: f.startsWith('/assets/') ? 'default' : 'reload' })));
  // caught between two releases on the server: better no copy than one that cannot start
  const page = await (await cache.match('/'))!.text();
  if (FILES.some((f) => /\/main-[^/]+\.js$/.test(f) && !page.includes(f))) { await caches.delete(SHELL); throw new Error('The page and its files are from different releases'); }
})()));

sw.addEventListener('activate', (e) => e.waitUntil((async () => {
  // another window may still be on the last release and need its files; the next release clears them
  const windows = await sw.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (windows.length < 2) for (const k of await caches.keys()) if (k.startsWith('hestia-shell-') && k !== SHELL) await caches.delete(k);
  await sw.clients.claim();
})()));

/** Sent when the reader chooses to update. */
sw.addEventListener('message', (e) => { if (e.data === 'turn') void sw.skipWaiting(); });

sw.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== sw.location.origin) return;
  if (request.mode === 'navigate') { if (url.pathname === '/' || url.pathname === '/index.html') e.respondWith(shell('/', request)); }
  else if (url.pathname.startsWith('/art/')) e.respondWith(art(url.pathname, request, e));
  else if (url.pathname.startsWith('/assets/') || FILES.includes(url.pathname)) e.respondWith(shell(url.pathname, request));
});

const LOOK = { ignoreVary: true, ignoreSearch: true };

async function shell(path: string, request: Request) {
  return (await (await caches.open(SHELL)).match(path, LOOK)) ?? (await caches.match(path, LOOK)) ?? fetch(request);
}

async function art(path: string, request: Request, e: FetchEvent) {
  const cache = await caches.open(ART);
  const kept = await cache.match(path, LOOK);
  if (kept) return kept;
  try {
    const got = await fetch(request);
    // the page stores what it fetches itself
    if (got.ok && request.destination) e.waitUntil(cache.put(path, got.clone()).catch(() => {}));
    return got;
  } catch (lost) {
    // the same piece at another sharpness, or from the last release, beats a hole in the page
    const piece = path.slice(0, path.indexOf('@') + 1);
    const near = piece && (await cache.keys()).filter((r) => new URL(r.url).pathname.startsWith(piece)).at(-1);
    const stand = near && (await cache.match(near, LOOK));
    if (stand) return stand;
    throw lost;
  }
}
