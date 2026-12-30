import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

const SCREENS = ['today', 'calendar', 'history', 'reliquary', 'rituals', 'ritual/meditate', 'settings', 'welcome'];

/** Every test fails on any page error, and starts past the launch sequence. */
const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => sessionStorage.setItem('rituals-opened', '1'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await use(page);
    expect(errors).toEqual([]);
  },
});
const seal = (page: Page, name: string) => page.getByRole('button', { name: `${name}, kept` });
const open = async (page: Page, screen: string) => { await page.goto(screen === 'welcome' ? '/' : `/?sample#/${screen}`); await expect(page.locator('main h1').first()).toBeVisible(); };

for (const screen of SCREENS) {
  test(`${screen}: fits, reads and can be pressed at every width`, async ({ page }) => {
    await open(page, screen);
    for (const width of [320, 375, 768, 1100, 1440]) {
      await page.setViewportSize({ width, height: 860 });
      await page.waitForTimeout(80);
      const bad = await page.evaluate((w) => {
        const out: string[] = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push(`page is ${document.documentElement.scrollWidth}px wide`);
        for (const el of document.querySelectorAll<HTMLElement>('main button, main a, main label, main summary, nav a, nav button')) {
          const b = el.getBoundingClientRect();
          if (!b.width) continue;
          const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40);
          const floor = el.closest('td, .week') ? (w < 375 ? 40 : 46) : 47.5; // seven across a small phone
          if (b.height < 47.5 || (b.width < floor && el.tagName !== 'A')) out.push(`small target ${Math.round(b.width)}×${Math.round(b.height)}: ${name}`);
          if (b.left < -0.5 || b.right > innerWidth + 0.5) out.push(`off the side: ${name}`);
        }
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
          const el = walk.currentNode.parentElement!;
          if (!walk.currentNode.textContent!.trim() || ['SCRIPT', 'STYLE'].includes(el.tagName) || !el.getClientRects().length) continue;
          if (parseFloat(getComputedStyle(el).fontSize) < 12.9 && !el.closest('[aria-hidden], .rose')) out.push(`tiny text: ${walk.currentNode.textContent!.trim().slice(0, 30)}`);
        }
        return out;
      }, width);
      expect(bad, `at ${width}px`).toEqual([]);
    }
  });

  test(`${screen}: accessibility rules`, async ({ page }) => {
    await open(page, screen);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}

test('double-size text still fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }));
  for (const screen of SCREENS) {
    await open(page, screen);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), screen).toBeLessThanOrEqual(375);
    const cut = await page.locator('nav a:visible span').evaluateAll((els) => els.filter((s) => { const b = s.getBoundingClientRect(); const a = s.parentElement!.getBoundingClientRect(); return b.left < a.left - 1 || b.right > a.right + 1; }).map((s) => s.textContent));
    expect(cut, 'navigation labels').toEqual([]);
  }
});

test('history begins when the book does', async ({ page }) => {
  await open(page, 'history');
  await page.getByRole('button', { name: 'Year' }).click();
  await page.getByText('Show as a list').click();
  await expect(page.locator('main tbody tr')).toHaveCount(17); // the sample book is 119 days old
  expect(await page.locator('main tbody').textContent()).not.toMatch(/0 of 0/);
});

test('turning the page twice, or resizing, mid-turn is quiet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 'today');
  await page.evaluate(() => { location.hash = '/history'; });
  await page.setViewportSize({ width: 700, height: 600 });
  await page.evaluate(() => { location.hash = '/rituals'; });
  await page.evaluate(() => { location.hash = '/calendar'; });
  await expect(page.locator('main table').first()).toBeVisible();
  await page.waitForTimeout(800);
});

test('keeping and undoing a ritual saves at once and lights its petal', async ({ page }) => {
  await open(page, 'today');
  await expect(page.getByRole('img', { name: '2 of 5 rituals kept' })).toBeVisible();
  await seal(page, 'Move your body').click();
  await expect(seal(page, 'Move your body')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('img', { name: '3 of 5 rituals kept' })).toBeVisible();
  await seal(page, 'Move your body').click();
  await expect(page.getByText('2 of 5 kept', { exact: true }).first()).toBeVisible();
});

test('a weekly ritual joins the day only when kept', async ({ page }) => {
  await open(page, 'today');
  await seal(page, 'Call someone you love').click();
  await expect(page.getByRole('img', { name: '3 of 6 rituals kept' })).toBeVisible();
});

test('the last vow of the day is honoured once', async ({ page }) => {
  await open(page, 'today');
  for (const n of ['Move your body', 'Deep work', 'Evening journal']) await seal(page, n).click();
  await expect(page.getByText('The window is whole')).toBeVisible();
  await page.mouse.click(200, 300); // a press ends it, and never reaches the hidden page
  await expect(page.getByText('The window is whole')).toHaveCount(0);
  await expect(page.getByRole('img', { name: '5 of 5 rituals kept' })).toBeVisible();
  await seal(page, 'Deep work').click();
  await expect(seal(page, 'Deep work')).toHaveAttribute('aria-pressed', 'false');
  await seal(page, 'Deep work').click();
  await page.waitForTimeout(300);
  await expect(page.getByText('The window is whole')).toHaveCount(0);
});

test('with full motion the press is recorded before the spark lands', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 'today');
  await seal(page, 'Move your body').click();
  await expect(seal(page, 'Move your body')).toHaveAttribute('aria-pressed', 'true', { timeout: 100 });
  await expect(page.getByRole('img', { name: '3 of 5 rituals kept' })).toBeVisible();
  await expect(page.locator('body > canvas')).toHaveCount(0, { timeout: 6000 }); // the spark layer cleans up
});

test('write, change, archive and bring back a ritual', async ({ page }) => {
  await open(page, 'today');
  await page.getByRole('button', { name: 'New ritual' }).click();
  const form = page.getByRole('dialog', { name: 'New ritual' });
  await form.getByRole('button', { name: 'Inscribe' }).click();
  await expect(form.getByText('Give the ritual a name first.')).toBeVisible();
  await expect(form.getByLabel('Name')).toBeFocused();
  await form.getByLabel('Name').fill('Tend the garden');
  await form.getByText('Times a week').click();
  await form.getByRole('button', { name: 'Fewer times' }).click();
  await expect(form.getByText('2 times a week, on any days')).toBeVisible();
  await form.getByText('Every day').click();
  await form.getByRole('radio', { name: 'leaf' }).check({ force: true });
  await form.getByRole('button', { name: 'Inscribe' }).click();
  await expect(form).toBeHidden();
  await expect(page.getByRole('img', { name: '2 of 6 rituals kept' })).toBeVisible();

  await open(page, 'rituals');
  await page.getByRole('button', { name: 'Edit Tend the garden' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit ritual' });
  await edit.getByLabel('Name').fill('Tend the roses');
  await page.keyboard.press('Escape'); // unsaved words are never dropped silently
  await expect(edit.getByText('Leave without saving?')).toBeVisible();
  await edit.getByRole('button', { name: 'Keep writing' }).click();
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('main').getByText('Tend the roses')).toBeVisible();
  await page.getByRole('button', { name: 'Edit Tend the roses' }).click();
  await page.getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByText('6 active, 1 archived')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('7 active')).toBeVisible();
});

test('reorder by button and by keyboard', async ({ page }) => {
  await open(page, 'rituals');
  await page.getByRole('button', { name: 'Reorder' }).click();
  const names = () => page.locator('main li strong').allTextContents();
  await page.getByRole('button', { name: 'Move Read 20 pages up' }).click();
  expect((await names()).slice(0, 2)).toEqual(['Read 20 pages', 'Morning meditation']);
  await page.getByRole('button', { name: 'Drag Read 20 pages' }).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  expect((await names()).slice(0, 3)).toEqual(['Morning meditation', 'Move your body', 'Read 20 pages']);
});

test('reorder by dragging', async ({ page }) => {
  await open(page, 'rituals');
  await page.getByRole('button', { name: 'Reorder' }).click();
  const grip = (await page.getByRole('button', { name: 'Drag Morning meditation' }).boundingBox())!;
  const next = (await page.getByRole('button', { name: 'Drag Move your body' }).boundingBox())!;
  await page.mouse.move(grip.x + 24, grip.y + 24);
  await page.mouse.down();
  await page.mouse.move(grip.x + 24, next.y + 24, { steps: 12 });
  await page.mouse.up();
  expect((await page.locator('main li strong').allTextContents()).slice(0, 3)).toEqual(['Read 20 pages', 'Move your body', 'Morning meditation']);
});

test('back up, erase, and restore everything', async ({ page }, info) => {
  await open(page, 'settings');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup' }).click()]);
  const path = info.outputPath('backup.json');
  await file.saveAs(path);
  await page.getByRole('button', { name: 'Erase everything' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Erase everything' }).click();
  await expect(page.getByText('A window lit by the promises you keep')).toBeVisible();
  await page.getByRole('button', { name: 'Open the book' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: /Deep work/ }).click();
  await page.getByRole('button', { name: 'Begin' }).click();
  await open(page, 'rituals');
  await expect(page.getByText('1 active')).toBeVisible();
  await open(page, 'settings');
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('nonsense') });
  await expect(page.getByRole('alert')).toContainText('not a Hestia backup');
  await page.locator('input[type=file]').setInputFiles(path);
  await page.getByRole('button', { name: 'Restore backup' }).click();
  await open(page, 'today');
  await expect(page.getByRole('img', { name: '2 of 5 rituals kept' })).toBeVisible();
});

test('a day opens from the calendar, and focus returns when it closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, 'calendar');
  const cell = page.getByRole('button', { pressed: true });
  await cell.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(cell).toBeFocused();
});

test('without WebGL the window is a picture and still tells the truth', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await open(page, 'today').catch(() => {});
  await expect(page.locator('.rose .still')).toBeVisible();
  await seal(page, 'Move your body').click();
  await expect(page.getByRole('img', { name: '3 of 5 rituals kept' })).toBeVisible();
});

test('the petal lights on time even when no frame is drawn', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 'today');
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await seal(page, 'Move your body').click();
  await expect(page.getByRole('img', { name: '3 of 5 rituals kept' })).toBeVisible({ timeout: 2500 });
});
