import { expect, test, type Page } from '@playwright/test';

/** The hall, turning pages, ceremonies and sound: everything that must bow to the reader's choice of movement. */
const open = async (page: Page, motion: 'full' | 'gentle' | 'still', screen = 'today') => {
  await page.addInitScript(() => sessionStorage.setItem('rituals-opened', '1'));
  await page.emulateMedia({ reducedMotion: motion === 'still' ? 'reduce' : 'no-preference' });
  await page.goto('/?sample#/settings');
  if (motion === 'gentle') await page.getByText('Gentle', { exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', motion);
  await page.evaluate((s) => { location.hash = `#/${s}`; }, screen);
  await expect(page.locator('main h1').first()).toBeVisible();
};
const seal = (page: Page, name: string) => page.getByRole('button', { name: `${name}, kept` });
const finish = async (page: Page) => { for (const n of ['Move your body', 'Deep work', 'Evening journal']) await seal(page, n).click(); };

test('the hall keeps its picture, and is never animated in stillness', async ({ page }) => {
  await open(page, 'still');
  await page.waitForTimeout(700);
  await expect(page.locator('.nave img')).toBeVisible();
  await expect(page.locator('.nave canvas')).toHaveCount(0);
  await expect(page.locator('.glint')).toHaveCount(0);
});

test('pages turn forward and back', async ({ page }) => {
  await open(page, 'full');
  const nav = page.getByRole('navigation');
  await nav.getByRole('link', { name: 'History' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-turn', 'on');
  await expect(page.locator('main h1')).toHaveText('History');
  await nav.getByRole('link', { name: 'Calendar' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-turn', 'back');
});

for (const motion of ['full', 'gentle', 'still'] as const) {
  test(`${motion}: the end of the day is honoured, then the page returns`, async ({ page }) => {
    await open(page, motion);
    await finish(page);
    const words = page.getByText('The window is whole');
    await expect(words).toBeVisible();
    await expect(page.locator('.stage svg')).toHaveCount(motion === 'full' ? 1 : 0);
    await expect(page.locator('main')).toHaveCSS('opacity', '0');
    const inside = await words.evaluate((el) => { const b = el.parentElement!.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; });
    expect(inside).toBe(true);
    await expect(words).toHaveCount(0, { timeout: 6000 });
    await expect(page.locator('main')).toHaveCSS('opacity', '1');
  });
}

test('crossing between phone and desk keeps the hall alive', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, 'full');
  await page.locator('.nave canvas.ready').waitFor({ timeout: 4000 }).catch(() => {});
  const before = await page.locator('.nave canvas').count(); // none where only software could draw it
  for (const width of [1000, 500, 1000]) { await page.setViewportSize({ width, height: 800 }); await page.waitForTimeout(250); }
  expect(await page.locator('.nave canvas').count()).toBe(before);
  expect(errors).toEqual([]);
});

test('a key ends the ceremony without pressing what lies beneath', async ({ page }) => {
  await open(page, 'still');
  await finish(page);
  await expect(page.getByText('The window is whole')).toBeVisible();
  await page.keyboard.press('Enter'); // the last seal still has focus
  await expect(page.getByText('The window is whole')).toHaveCount(0);
  await expect(seal(page, 'Evening journal')).toHaveAttribute('aria-pressed', 'true');
});

test('sound is silent and unfetched until asked for', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => { if (/instrument/.test(r.url())) asked.push(r.url()); });
  await open(page, 'still', 'settings');
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
  const choice = (name: string) => page.getByRole('group', { name: 'Sound', exact: true }).getByRole('button', { name, exact: true });
  await expect(choice('Off')).toHaveAttribute('aria-pressed', 'true');
  await choice('On').click();
  await expect(choice('On')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => asked.length).toBeGreaterThan(0);
});
