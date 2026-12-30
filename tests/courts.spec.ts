import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Three courts: chosen, remembered, fetched alone, and readable. */
const OTHERS = ['amethyst', 'obsidian'];
const SCREENS = ['today', 'calendar', 'history', 'reliquary', 'rituals', 'ritual/meditate', 'settings'];
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('rituals-opened', '1'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
const begin = async (page: Page, card?: string) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open the book' }).click();
  if (card) await page.getByText(card).click();
  if (card) await expect(page.locator('html')).toHaveAttribute('data-court', card.split(' ')[0].toLowerCase());
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: /Move your body/ }).click();
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByRole('img', { name: '0 of 1 rituals kept' })).toBeVisible();
};
/** Which courts' art the page has asked for. */
const watch = (page: Page) => {
  const seen = new Set<string>();
  page.on('request', (r) => { const m = new URL(r.url()).pathname.match(/^\/art\/(\w+)\//); if (m) seen.add(m[1]); });
  return seen;
};

test('a court chosen at the welcome is remembered, and only its art is fetched', async ({ page }) => {
  await begin(page, 'Amethyst Crown');
  const seen = watch(page);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-court', 'amethyst');
  await expect(page.getByRole('img', { name: '0 of 1 rituals kept' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect([...seen].sort()).toEqual(['amethyst', 'shared']);
  expect(await page.locator('meta[name=theme-color]').getAttribute('content')).toBe('#06050b');
  // the device's own store kept its first name, or every older book would seem empty
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).toContain('rituals');
});

test('the saved court wins over the copy used for the first paint', async ({ page }) => {
  await begin(page, 'Obsidian Gold');
  await page.evaluate(() => localStorage.setItem('hestia-court', 'crimson'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-court', 'obsidian');
  await page.evaluate(() => localStorage.setItem('hestia-court', 'nonsense'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-court', 'obsidian');
});

test('courts change in place, by pointer and by keyboard', async ({ page }) => {
  await page.goto('/?sample#/settings');
  const card = (name: string) => page.getByRole('radio', { name: new RegExp(name) });
  await expect(card('Crimson Court')).toBeChecked();
  await page.getByText('Obsidian Gold').click();
  await expect(page.locator('html')).toHaveAttribute('data-court', 'obsidian');
  await expect(card('Obsidian Gold')).toBeChecked();
  await card('Obsidian Gold').focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('html')).toHaveAttribute('data-court', 'amethyst');
  // nothing of the old court is left on the page, but for the cards that show it
  const left = await page.evaluate(() => [...document.querySelectorAll('[style*="/art/"], img')].filter((el) => !el.closest('label')).map((el) => (el as HTMLImageElement).src || el.getAttribute('style')!).filter((s) => /art\/(crimson|obsidian)\//.test(s)));
  expect(left).toEqual([]);
});

test('with full motion the hall changes its light and stays alive', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?sample#/settings');
  await page.waitForTimeout(900);
  const halls = await page.locator('.nave canvas').count();
  for (const name of ['Amethyst Crown', 'Obsidian Gold', 'Crimson Court']) await page.getByText(name).click(); // the last one wins
  await expect(page.getByRole('radio', { name: /Crimson Court/ })).toBeChecked();
  await page.getByText('Obsidian Gold').click();
  await expect(page.locator('html')).toHaveAttribute('data-court', 'obsidian');
  await page.waitForTimeout(1300);
  expect(await page.locator('.nave canvas').count()).toBe(halls);
  expect(errors).toEqual([]);
});

test('a court that cannot be fetched leaves the old one in place', async ({ page }) => {
  await page.goto('/?sample#/settings');
  await expect(page.getByText('Amethyst Crown')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.route('**/art/amethyst/**', (r) => r.abort());
  await page.getByText('Amethyst Crown').click();
  await expect(page.getByText('That court could not be fetched')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-court', 'crimson');
  await expect(page.getByRole('radio', { name: /Crimson Court/ })).toBeChecked();
});

for (const court of OTHERS) for (const screen of SCREENS) {
  test(`${court}, ${screen}: accessibility rules`, async ({ page }) => {
    await page.goto(`/?sample&court=${court}#/${screen}`);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-court', court);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}

test('the icons and the manifest are whole', async ({ page, request }) => {
  await page.goto('/');
  const m = await (await request.get('/manifest.webmanifest')).json();
  expect(m.name).toBe('Hestia');
  expect(m.icons.map((i: { purpose: string }) => i.purpose)).toEqual(expect.arrayContaining(['any', 'maskable', 'monochrome']));
  const links = await page.locator('link[rel~=icon], link[rel=apple-touch-icon]').evaluateAll((els) => els.map((e) => [e.getAttribute('href'), e.getAttribute('sizes')]));
  const wanted = [...[...m.icons, ...m.screenshots].map((i: { src: string; sizes: string }) => [i.src, i.sizes]), ...links, ['/icons/social.jpg', '1200x630']];
  for (const [src, sizes] of wanted) {
    const size = await page.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); return `${im.naturalWidth}x${im.naturalHeight}`; }, src);
    if (sizes) expect(size, src).toBe(sizes);
  }
  await expect(page).toHaveTitle(/Hestia/);
});
