import { expect, test, type Page } from '@playwright/test';

/** Reads the artwork's own alpha: no line of text may touch carved metal. */
const textOnMetal = (page: Page) =>
  page.locator('.metal').evaluateAll(async (els) => {
      const hits: string[] = [];
      for (const el of els) {
        const s = getComputedStyle(el);
        const img = new Image();
        img.src = s.borderImageSource.match(/url\("([^"]+)"\)/)![1];
        await img.decode();
        const [sy, sx = sy] = s.borderImageSlice.split(' ').map(parseFloat);
        const [cy, cx = cy] = s.borderImageWidth.split(' ').map(parseFloat);
        const w = cx / (sx / 100), h = cy / (sy / 100);
        const c = document.createElement('canvas');
        c.width = Math.round(w);
        c.height = Math.round(h);
        const g = c.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(img, 0, 0, c.width, c.height);
        const px = g.getImageData(0, 0, c.width, c.height).data;
        const o = el.getBoundingClientRect();
        const solid = (x: number, y: number) => {
          const u = x < cx ? x : x > o.width - cx ? w - (o.width - x) : cx + 1;
          const v = y < cy ? y : y > o.height - cy ? h - (o.height - y) : cy + 1;
          const i = Math.min(c.height - 1, Math.max(0, Math.floor(v))) * c.width + Math.min(c.width - 1, Math.max(0, Math.floor(u)));
          return px[i * 4 + 3] > 40;
        };
        // crests are separate pieces hung on the same metal
        const crests = await Promise.all([...el.querySelectorAll('i')].map(async (n) => {
          const pic = new Image();
          pic.src = getComputedStyle(n).backgroundImage.match(/url\("([^"]+)"\)/)![1];
          await pic.decode();
          const r = n.getBoundingClientRect();
          const k = document.createElement('canvas');
          k.width = Math.ceil(r.width);
          k.height = Math.ceil(r.height);
          const q = k.getContext('2d')!;
          q.drawImage(pic, 0, 0, k.width, k.height);
          return { r, w: k.width, a: q.getImageData(0, 0, k.width, k.height).data };
        }));
        const crested = (x: number, y: number) => crests.some(({ r, w: cw, a }) =>
          x >= r.left && x < r.right && y >= r.top && y < r.bottom && a[(Math.floor(y - r.top) * cw + Math.floor(x - r.left)) * 4 + 3] > 40);
        const walk = document.createTreeWalker(el.parentElement!, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (walk.nextNode()) {
          if (!walk.currentNode.textContent?.trim()) continue;
          range.selectNodeContents(walk.currentNode);
          for (const r of range.getClientRects()) {
            // the line box is taller than its letters: test the middle of the line
            const pad = r.height * 0.2;
            let hit = false;
            for (let y = r.top + pad; y <= r.bottom - pad && !hit; y += 2)
              for (let x = r.left; x <= r.right && !hit; x += 2) hit = solid(x - o.left, y - o.top) || crested(x, y);
            if (hit) hits.push(`${(el as HTMLElement).dataset.size}: ${walk.currentNode.textContent.trim()}`);
          }
        }
      }
      return hits;
    });

const widths = [320, 375, 768, 1024, 1440, 1920];

for (const width of widths) {
  test(`ornament keeps its proportions at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/studio.html');
    await expect(page.locator('.metal').first()).toBeVisible();

    // Every piece of carved metal on the page: frames, buttons, notices, filters.
    const pieces = await page.locator('.metal').evaluateAll(async (els) => {
      const out = [];
      for (const el of els) {
        const s = getComputedStyle(el);
        const img = new Image();
        img.src = s.borderImageSource.match(/url\("([^"]+)"\)/)![1];
        await img.decode();
        const [sy, sx = sy] = s.borderImageSlice.split(' ').map(parseFloat);
        const [cy, cx = cy] = s.borderImageWidth.split(' ').map(parseFloat);
        const box = { w: (el as HTMLElement).offsetWidth, h: (el as HTMLElement).offsetHeight };
        const native = { w: cx / (sx / 100), h: cy / (sy / 100) };
        const tile = { w: native.w - 2 * cx, h: native.h - 2 * cy };
        const stretch = (run: number, t: number) => run / t / Math.max(1, Math.round(run / t));
        const r = el.getBoundingClientRect();
        out.push({
          size: (el as HTMLElement).dataset.size, repeat: s.borderImageRepeat,
          shape: (native.w / native.h) / (img.naturalWidth / img.naturalHeight), // 1 = corners undistorted
          room: { w: box.w - 2 * cx, h: box.h - 2 * cy },
          sx: stretch(box.w - 2 * cx, tile.w), sy: stretch(box.h - 2 * cy, tile.h), tile,
          fits: r.left >= -0.5 && r.right <= innerWidth + 0.5,
        });
      }
      return out;
    });
    expect(new Set(pieces.map((p) => p.size))).toEqual(new Set(['m', 's', 'b']));
    for (const p of pieces) {
      expect(p.repeat).toBe('round');
      expect(p.shape, `${p.size} corner shape`).toBeGreaterThan(0.99);
      expect(p.shape, `${p.size} corner shape`).toBeLessThan(1.01);
      expect(p.room.w, `${p.size} corners must not be squeezed`).toBeGreaterThanOrEqual(-0.5);
      expect(p.room.h, `${p.size} corners must not be squeezed`).toBeGreaterThanOrEqual(-0.5);
      expect(p.fits, `${p.size} within the page`).toBe(true);
      // `round` fits a whole number of tiles; over a real run that is a small change
      for (const [run, t, k] of [[p.room.w, p.tile.w, p.sx], [p.room.h, p.tile.h, p.sy]]) {
        if (run < t * 4) continue;
        expect(k, `${p.size} rail stretch`).toBeGreaterThan(0.87);
        expect(k, `${p.size} rail stretch`).toBeLessThan(1.13);
      }
    }

    const touching = await textOnMetal(page);
    expect(touching, 'text touching carved metal').toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, 'no sideways scroll').toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

// the shapes are the same in every court, so the other two are read at two widths
const views: [number, number, string][] = [[320, 640, 'crimson'], [375, 812, 'crimson'], [820, 1100, 'crimson'], [1440, 900, 'crimson'], [375, 812, 'amethyst'], [1440, 900, 'amethyst'], [375, 812, 'obsidian'], [1440, 900, 'obsidian']];
for (const [width, height, court] of views) {
  const open = async (page: Page, screen: string) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => sessionStorage.setItem('rituals-opened', '1'));
    await page.goto(`/?sample&court=${court}#/${screen}`);
    await expect(page.locator('h1').first()).toBeVisible();
    await page.waitForTimeout(700); // the page turn
  };
  for (const screen of ['today', 'calendar', 'history', 'rituals', 'settings']) {
    test(`${court}, ${screen}: text keeps clear of the metal at ${width}px`, async ({ page }) => {
      await open(page, screen);
      expect(await textOnMetal(page)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'scrolls sideways').toBeLessThanOrEqual(0);
    });
  }
  test(`${court}, new ritual: text keeps clear of the metal at ${width}px`, async ({ page }) => {
    await open(page, 'rituals');
    await page.getByRole('button', { name: 'New ritual' }).first().click();
    await page.getByText('Chosen days').click();
    await page.waitForTimeout(700);
    expect(await textOnMetal(page), 'new ritual').toEqual([]);
  });
}
