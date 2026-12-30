import { expect, test as base, type Page } from '@playwright/test';

/** The real thing: an empty book, the device's own storage, nothing faked unless a test says so. */
const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => sessionStorage.setItem('rituals-opened', '1'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await use(page);
    expect(errors).toEqual([]);
  },
});
const seal = (page: Page, name: string) => page.getByRole('button', { name: `${name}, kept` });
const pressed = (page: Page, name: string, on: boolean) => expect(seal(page, name)).toHaveAttribute('aria-pressed', String(on));

async function begin(page: Page, names = ['Morning meditation', 'Move your body']) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open the book' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  for (const n of names) await page.getByRole('button', { name: new RegExp(n) }).click();
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByRole('img', { name: `0 of ${names.length} rituals kept` })).toBeVisible();
}

test('a first book survives a reload, even one straight after the press', async ({ page }) => {
  await begin(page);
  await seal(page, 'Move your body').click();
  await page.reload();
  await pressed(page, 'Move your body', true);
  await pressed(page, 'Morning meditation', false);
  await seal(page, 'Move your body').click();
  await page.reload();
  await pressed(page, 'Move your body', false);
});

test('writing, changing, ordering, archiving and deleting all last', async ({ page }) => {
  await begin(page);
  await seal(page, 'Morning meditation').click();
  await page.goto('/#/rituals');
  await page.locator('main').getByRole('button', { name: 'New ritual' }).click();
  await page.getByLabel('Name').fill('Tend the garden');
  await page.getByText('Chosen days').click();
  await page.getByRole('button', { name: 'Inscribe' }).click();
  await page.getByRole('button', { name: 'Reorder' }).click();
  await page.getByRole('button', { name: 'Move Tend the garden up' }).click();
  await page.reload();
  const names = page.locator('main li strong');
  await expect(names).toHaveText(['Morning meditation', 'Tend the garden', 'Move your body']);
  await expect(page.getByText('Weekdays · Mind')).toBeVisible();

  await page.getByRole('button', { name: 'Edit Tend the garden' }).click();
  await page.getByLabel('Name').fill('Tend the roses');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Edit Morning meditation' }).click();
  await page.getByRole('button', { name: 'Archive' }).click();
  await page.reload();
  await expect(page.getByText('2 active, 1 archived')).toBeVisible();
  await expect(names.first()).toHaveText('Tend the roses');

  await page.getByRole('button', { name: 'Delete Morning meditation' }).click();
  await page.getByRole('button', { name: 'Delete ritual' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('button', { name: 'Restore Morning meditation' }).click();
  await page.goto('/#/today');
  await page.reload();
  await pressed(page, 'Morning meditation', true);
});

test('settings last', async ({ page }) => {
  await begin(page);
  await page.goto('/#/settings');
  await page.getByText('Sunday').click();
  await page.getByText('Gentle', { exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sunday' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Gentle' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'gentle');
});

test('back up, erase, and bring it all back from the welcome', async ({ page }, info) => {
  await begin(page);
  await seal(page, 'Move your body').click();
  await page.goto('/#/settings');
  await expect(page.getByText('No backup saved yet')).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup' }).click()]);
  const path = info.outputPath('backup.json');
  await file.saveAs(path);
  await expect(page.getByText(/Last backup: \d/)).toBeVisible();
  await page.getByRole('button', { name: 'Erase everything' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Erase everything' }).click();
  await expect(page.getByText('A window lit by the promises you keep')).toBeVisible();
  await page.reload();
  await expect(page.getByText('A window lit by the promises you keep')).toBeVisible();
  await page.locator('input[type=file]').setInputFiles(path);
  await page.getByRole('button', { name: 'Restore backup' }).click();
  await pressed(page, 'Move your body', true);
  await page.reload();
  await pressed(page, 'Move your body', true);
  await pressed(page, 'Morning meditation', false);
});

test('a backup from the first version opens, and lasts', async ({ page }) => {
  await page.goto('/');
  const old = { habits: [{ id: 'h1', name: 'Read 20 pages', detail: 'A chapter', category: 'Mind', icon: '✒', created: '2026-01-05' }], logs: { '2026-01-05': ['h1'], '2026-01-06': ['h1'] } };
  await page.locator('input[type=file]').setInputFiles({ name: 'old.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(old)) });
  await expect(page.getByText('1 ritual and 2 kept days, from the first version of the app.')).toBeVisible();
  await page.getByRole('button', { name: 'Restore backup' }).click();
  await page.goto('/#/ritual/h1');
  await page.reload();
  await expect(page.getByText('In your book since 5 January 2026')).toBeVisible();
  await expect(page.locator('dl')).toContainText('2');
  await expect(page.getByText('Save a copy?')).toHaveCount(0);
});

test('two open tabs agree', async ({ page, context }) => {
  await begin(page);
  const other = await context.newPage();
  await other.goto('/');
  await pressed(other, 'Move your body', false);
  await seal(page, 'Move your body').click();
  await pressed(other, 'Move your body', true);
  await seal(other, 'Morning meditation').click();
  await pressed(page, 'Morning meditation', true);
  await page.reload();
  await pressed(page, 'Move your body', true);
  await pressed(page, 'Morning meditation', true);
});

test('midnight turns the page', async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 1, 28, 23, 58) });
  await begin(page);
  await seal(page, 'Move your body').click();
  await pressed(page, 'Move your body', true);
  await page.clock.runFor('03:00');
  await pressed(page, 'Move your body', false);
  await expect(page.getByText('Monday, March')).toBeVisible();
  await seal(page, 'Move your body').click();
  await page.goto('/#/ritual/none');
  await page.goto('/#/today');
  await expect(page.getByText('2 days running')).toBeVisible();
});

test('the full window is celebrated once a day, reload or not', async ({ page }) => {
  await begin(page, ['Move your body']);
  await seal(page, 'Move your body').click();
  await expect(page.getByText('The window is whole')).toBeVisible();
  await page.waitForTimeout(100);
  await page.reload();
  await seal(page, 'Move your body').click();
  await pressed(page, 'Move your body', false);
  await seal(page, 'Move your body').click();
  await page.waitForTimeout(300);
  await expect(page.getByText('The window is whole')).toHaveCount(0);
});

test('a failed write is held, admitted, and saved on the next try', async ({ page }) => {
  await begin(page);
  await page.evaluate(() => {
    const real = IDBObjectStore.prototype.put;
    Object.assign(window, { mend: () => { IDBObjectStore.prototype.put = real; } });
    IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  await seal(page, 'Move your body').click();
  await pressed(page, 'Move your body', true); // the page keeps the change
  await expect(page.getByText('Your last changes are not saved yet')).toBeVisible();
  await seal(page, 'Morning meditation').click();
  await expect(page.getByText('Your last changes are not saved yet')).toHaveCount(1);
  await page.waitForTimeout(500); // let the app's own second attempt fail too
  await page.evaluate(() => (window as unknown as { mend: () => void }).mend());
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Everything is saved again.')).toBeVisible();
  await page.reload();
  await pressed(page, 'Move your body', true);
  await pressed(page, 'Morning meditation', true);
});

test('closing the page on a failed write still loses nothing', async ({ page }) => {
  await begin(page);
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  page.on('dialog', (d) => void d.accept()); // "leave site?"
  await seal(page, 'Move your body').click();
  await expect(page.getByText('Your last changes are not saved yet')).toBeVisible();
  await page.reload();
  await pressed(page, 'Move your body', true);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k !== 'hestia-court'))).toEqual([]); // the journal is spent
});

test('blocked storage says so, and never poses as an empty book', async ({ page }) => {
  await begin(page);
  await page.addInitScript(() => { if (!location.search) IDBFactory.prototype.open = () => { throw new DOMException('no', 'SecurityError'); }; });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your book did not open' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue without saving' }).click();
  await expect(page.getByText('Nothing is being saved in this window.')).toBeVisible();
  await page.goto('/?open'); // storage works again: the first book is untouched
  await pressed(page, 'Morning meditation', false);
});

test('a copy is suggested once a month', async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 0, 1, 9) });
  await begin(page);
  await page.reload();
  await pressed(page, 'Move your body', false);
  await expect(page.getByText('Save a copy?')).toHaveCount(0);
  await page.clock.setSystemTime(new Date(2027, 1, 2, 9));
  await page.reload();
  await expect(page.getByText('Save a copy?')).toBeVisible();
  await page.waitForTimeout(100);
  await page.reload();
  await pressed(page, 'Move your body', false);
  await expect(page.getByText('Save a copy?')).toHaveCount(0);
});

/** Writes seven kept days straight into storage, as an older version of the app would have left them. */
const sevenDays = (page: Page) => page.evaluate(() => new Promise<void>((ok, no) => {
  const open = indexedDB.open('rituals');
  open.onerror = () => no(open.error);
  open.onsuccess = () => {
    const t = open.result.transaction(['rituals', 'completions', 'sigils'], 'readwrite');
    const all = t.objectStore('rituals').getAll();
    all.onsuccess = () => {
      const r = all.result[0];
      const key = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
      r.createdOn = key(9);
      r.schedules[0].from = key(9);
      t.objectStore('rituals').put(r);
      for (let n = 9; n > 1; n--) t.objectStore('completions').put({ ritualId: r.id, day: key(n), at: 0 });
      t.objectStore('sigils').clear();
    };
    t.oncomplete = () => { open.result.close(); ok(); };
  };
}));

test('a sigil outlives the ritual that earned it, and travels in a backup', async ({ page }, info) => {
  await begin(page, ['Morning meditation']);
  await sevenDays(page);
  await page.reload();
  await page.goto('/#/reliquary');
  const candle = page.getByRole('listitem').filter({ hasText: 'The Seventh Candle' });
  await expect(candle.getByText(/^Earned \d/)).toBeVisible();
  const said = await candle.getByText(/^Earned \d/).textContent();

  await page.goto('/#/rituals');
  await page.getByRole('button', { name: 'Edit Morning meditation' }).click();
  await page.getByRole('button', { name: 'Archive' }).click();
  await page.getByRole('button', { name: 'Delete Morning meditation' }).click();
  await page.getByRole('button', { name: 'Delete ritual' }).click();
  await page.locator('main').getByRole('button', { name: 'New ritual' }).click();
  await page.getByLabel('Name').fill('Tend the garden');
  await page.getByRole('button', { name: 'Inscribe' }).click();
  await page.reload();
  await page.goto('/#/reliquary');
  await expect(candle.getByText(said!)).toBeVisible();

  await page.goto('/#/settings');
  const [saved] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup' }).click()]);
  const file = info.outputPath('book.json');
  await saved.saveAs(file);
  await page.getByRole('button', { name: 'Erase everything' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Erase everything' }).click();
  await page.getByLabel('Backup file').setInputFiles(file);
  await page.getByRole('button', { name: 'Restore backup' }).click();
  await page.goto('/#/reliquary');
  await page.reload();
  await expect(candle.getByText(said!)).toBeVisible();
});
