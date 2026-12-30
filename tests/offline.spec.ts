import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

/** A real release on its own server, which can go away or publish a newer one while the app is open. */
interface Site { url: string; up: boolean; release: 'first' | 'second' | 'torn'; asked: string[] }
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const test = base.extend<{ site: Site }>({
  site: async ({}, use) => {
    const site: Site = { url: '', up: true, release: 'first', asked: [] };
    const server = createServer(async (q, r) => {
      if (!site.up) return void q.socket.destroy();
      const path = decodeURIComponent(new URL(q.url!, 'http://x').pathname);
      const file = path === '/' ? '/index.html' : path;
      site.asked.push(path);
      try {
        let body: Buffer | string = await readFile(join(process.env.HESTIA_RELEASE!, file));
        if (site.release !== 'first') {
          if (file === '/sw.js') body = body.toString().replace(/hestia-shell-\w+/, `hestia-shell-${site.release}`);
          if (file === '/index.html') body = body.toString().replace('<head>', `<head><meta name="release" content="${site.release}">`);
          if (file === '/index.html' && site.release === 'torn') body = body.toString().replace(/\/assets\/main-[^"]+\.js/, '/assets/main-elsewhere.js');
        }
        r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': path.startsWith('/assets/') || path.startsWith('/art/') ? 'max-age=31536000, immutable' : 'no-cache' }).end(body);
      } catch { r.writeHead(404).end(); }
    });
    await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
    site.url = `http://localhost:${(server.address() as AddressInfo).port}/`;
    await use(site);
    server.closeAllConnections();
    server.close();
  },
});
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => sessionStorage.setItem('rituals-opened', '1'));
});
const calm = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' });
const row = (page: Page) => page.getByRole('button', { name: 'Move your body, kept' });
async function begin(page: Page, site: Site, court?: string) {
  await calm(page);
  await page.goto(site.url);
  await page.getByRole('button', { name: 'Open the book' }).click();
  if (court) { await page.getByText(court).click(); await expect(page.locator('html')).toHaveAttribute('data-court', court.split(' ')[0].toLowerCase()); }
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: /Move your body/ }).click();
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(row(page)).toBeVisible();
}
const visit = (page: Page, screen: string) => page.evaluate((s) => { location.hash = `#/${s}`; }, screen);
/** Waits until Settings says the whole app is on the device. */
async function kept(page: Page) {
  await visit(page, 'settings');
  await expect(page.getByText('opens without a connection')).toBeVisible({ timeout: 15_000 });
}
const stored = (page: Page) => page.evaluate(async () => (await (await caches.open('hestia-art')).keys()).map((r) => new URL(r.url).pathname));
const shells = (page: Page) => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('hestia-shell-')).length);
const release = (page: Page) => page.evaluate(() => document.querySelector('meta[name=release]')?.getAttribute('content') ?? 'first');
const OFFER = 'A new version of Hestia is ready.';

test('everything works with no connection, from launch to every screen', async ({ page, site }) => {
  await begin(page, site);
  await kept(page);
  site.up = false;
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.reload();
  await expect(page.locator('main h1')).toHaveText('Settings');
  for (const screen of ['today', 'calendar', 'history', 'reliquary', 'rituals', 'settings']) {
    await visit(page, screen);
    await expect(page.locator('main h1, main h2').first()).toBeVisible();
    const holes = await page.evaluate(async () => {
      const urls = new Set([...document.querySelectorAll('img')].map((i) => i.src));
      for (const e of document.querySelectorAll('*')) { const s = getComputedStyle(e); for (const m of `${s.backgroundImage} ${s.borderImageSource}`.matchAll(/url\("([^"]+)"\)/g)) if (!m[1].startsWith('data:')) urls.add(m[1]); }
      const out = await Promise.all([...urls].map(async (u) => { const im = new Image(); im.src = u; return im.decode().then(() => '', () => u); }));
      return out.filter(Boolean);
    });
    expect(holes, screen).toEqual([]);
  }
  expect(await page.evaluate(() => ['Grenze Gotisch', 'Cormorant', 'Alegreya Sans'].filter((f) => ![...document.fonts].some((x) => x.family.replaceAll('"', '').startsWith(f) && x.status === 'loaded')))).toEqual([]);
  await visit(page, 'today');
  await row(page).click();
  await expect(row(page)).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(row(page)).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('a device keeps one court at its own sharpness', async ({ page, site }) => {
  await begin(page, site, 'Amethyst Crown');
  await kept(page);
  const files = await stored(page);
  expect(files.filter((u) => u.startsWith('/art/amethyst/')).length).toBeGreaterThan(60);
  expect(files.filter((u) => u.startsWith('/art/obsidian/')).length).toBeLessThanOrEqual(3); // its card in Settings
  const bytes = await page.evaluate(async () => { const c = await caches.open('hestia-art'); let n = 0; for (const r of await c.keys()) n += (await (await c.match(r))!.blob()).size; return n; });
  expect(bytes).toBeLessThan(4.4 * 1024 * 1024);
  // offline, the chosen court returns and one never fetched says so
  site.up = false;
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-court', 'amethyst');
  await page.getByText('Obsidian Gold').click();
  await expect(page.getByText('That court could not be fetched')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-court', 'amethyst');
});

test('an update waits to be asked, keeps the book and clears the old release', async ({ page, site }) => {
  await begin(page, site);
  await kept(page);
  await visit(page, 'today');
  await page.getByRole('button', { name: 'New ritual' }).click();
  await page.getByPlaceholder('What do you vow to do?').fill('Water the garden');
  site.release = 'second';
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r!.update(); });
  await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())!.waiting)).toBe(true);
  await page.waitForTimeout(300);
  await expect(page.getByText(OFFER)).toHaveCount(0); // never over a half-written ritual
  await page.getByRole('button', { name: 'Inscribe' }).click();
  await expect(page.getByText(OFFER)).toBeVisible();
  expect(await release(page)).toBe('first');
  await row(page).click();
  await page.getByRole('status').getByRole('button', { name: 'Update' }).click();
  await expect.poll(() => release(page).catch(() => '')).toBe('second');
  await expect(row(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Water the garden, kept' })).toBeVisible();
  await expect(page.getByText(OFFER)).toHaveCount(0);
  expect(await shells(page)).toBe(1);
  site.up = false;
  await page.reload();
  expect(await release(page)).toBe('second');
  await expect(row(page)).toHaveAttribute('aria-pressed', 'true');
});

test('a second window stays whole while the first one updates', async ({ page, context, site }) => {
  await begin(page, site);
  await kept(page);
  const other = await context.newPage();
  await calm(other);
  await other.goto(site.url);
  await expect(row(other)).toBeVisible();
  site.release = 'second';
  await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
  await expect(page.getByText(OFFER)).toBeVisible();
  await page.getByRole('status').getByRole('button', { name: 'Update' }).click();
  await expect.poll(() => release(page).catch(() => '')).toBe('second');
  expect(await release(other)).toBe('first');
  await expect(other.getByText(OFFER)).toBeVisible();
  site.up = false; // its own files are still at hand
  await visit(other, 'history');
  await expect(other.locator('main h1')).toHaveText('History');
  await visit(page, 'today');
  await row(page).click(); // what one window keeps, the other shows, old release or not
  await visit(other, 'today');
  await expect(row(other)).toHaveAttribute('aria-pressed', 'true');
  site.up = true;
  await other.getByRole('status').getByRole('button', { name: 'Update' }).click();
  await expect.poll(() => release(other).catch(() => '')).toBe('second');
});

test('a half-published release is refused', async ({ page, site }) => {
  await begin(page, site);
  await kept(page);
  site.release = 'torn';
  await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update().catch(() => {}); });
  await expect.poll(() => page.evaluate(async () => { const r = (await navigator.serviceWorker.getRegistration())!; return !r.installing && !r.waiting; })).toBe(true);
  await expect(page.getByText(OFFER)).toHaveCount(0);
  site.up = false;
  await page.reload();
  await expect(page.locator('main h1')).toHaveText('Settings');
});

test('installing: the browser’s own prompt, used once', async ({ page, site, browserName }) => {
  test.skip(browserName !== 'chromium', 'only these browsers offer a prompt');
  await begin(page, site);
  await visit(page, 'settings');
  const button = page.getByRole('main').getByRole('button', { name: 'Install Hestia' });
  await page.evaluate(() => { const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { document.title = 'asked'; return { outcome: 'accepted' }; } }); dispatchEvent(e); });
  await button.click();
  await expect(page).toHaveTitle('asked');
  await expect(button).toHaveCount(0);
  await page.evaluate(() => dispatchEvent(new Event('appinstalled')));
  await expect(page.getByText('Hestia is installed.')).toBeVisible();
});

test('installing: Safari readers are shown how, before they begin', async ({ page, site, browserName, isMobile }) => {
  test.skip(browserName !== 'webkit', 'Safari only');
  await calm(page);
  await page.goto(site.url);
  const name = isMobile ? 'Add to home screen' : 'Install Hestia';
  await page.getByRole('button', { name }).click();
  const sheet = page.getByRole('dialog', { name });
  await expect(sheet.getByRole('listitem')).toHaveCount(3);
  await expect(sheet.getByText('begin your book there')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await sheet.getByRole('button', { name: 'Close' }).click();
  // with a book already begun, it says to carry a backup across
  await begin(page, site);
  await visit(page, 'settings');
  await page.getByRole('main').getByRole('button', { name }).click();
  await expect(sheet.getByText('Save a backup here first')).toBeVisible();
});

test('inside the installed app there is nothing to install', async ({ page, site }) => {
  await page.addInitScript(() => { const real = matchMedia.bind(window); window.matchMedia = (q) => (q.includes('standalone') ? ({ matches: true } as MediaQueryList) : real(q)); });
  await calm(page);
  await page.goto(site.url);
  await expect(page.getByRole('button', { name: 'Open the book' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Install Hestia|Add to home screen/ })).toHaveCount(0);
});

test('in the installed iPhone app a backup goes through the share sheet', async ({ page, site, browserName, isMobile }) => {
  test.skip(browserName !== 'webkit' || !isMobile, 'iPhone only');
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { const t = JSON.parse(await d.files![0].text()); if ((window as unknown as { no?: boolean }).no) throw new DOMException('', 'AbortError'); document.title = `${d.files![0].name} ${t.app}`; } });
  });
  await begin(page, site);
  await visit(page, 'settings');
  await page.evaluate(() => { (window as unknown as { no?: boolean }).no = true; });
  await page.getByRole('main').getByRole('button', { name: 'Save a backup' }).click();
  await expect(page.getByText('No backup saved yet')).toBeVisible(); // closed without choosing: nothing was saved
  await page.evaluate(() => { (window as unknown as { no?: boolean }).no = false; });
  await page.getByRole('main').getByRole('button', { name: 'Save a backup' }).click();
  await expect(page).toHaveTitle(/^hestia-\d{4}-\d\d-\d\d\.json hestia$/);
  await expect(page.getByText(/^Last backup/)).toBeVisible();
});
