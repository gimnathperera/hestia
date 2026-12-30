import { expect, test } from '@playwright/test';

// Geometry can be right while the browser paints the artwork wrongly (WebKit
// mis-scales border images taken from image-set), so read the screen itself:
// polished rail must run unbroken along all four sides of every frame.
for (const [width, court] of [[375, 'crimson'], [1280, 'crimson'], [1280, 'amethyst'], [1280, 'obsidian']] as const) {
  test(`${court}: rails are painted along every side at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/studio.html?court=${court}`);
    await page.waitForLoadState('networkidle');
    const frames = page.locator('.frame');
    for (let i = 0; i < (await frames.count()); i++) {
      const frame = frames.nth(i);
      const shot = (await frame.screenshot({ animations: 'disabled' })).toString('base64');
      const gaps = await frame.evaluate(async (el, png) => {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext('2d')!;
        g.drawImage(img, 0, 0);
        const px = g.getImageData(0, 0, c.width, c.height).data;
        const box = el.getBoundingClientRect();
        const k = img.width / box.width;
        const metal = el.querySelector('.metal')!;
        const [cy, cx = cy] = getComputedStyle(metal).borderImageWidth.split(' ').map(parseFloat);
        const out0 = box.left - metal.getBoundingClientRect().left; // foliage grows past the frame's box
        const h0 = cx - out0;
        const v0 = cy - out0;
        const rail = parseFloat(getComputedStyle(el).getPropertyValue('--edge'));
        const lit = (x: number, y: number) => {
          const o = (Math.min(c.height - 1, Math.round(y * k)) * c.width + Math.min(c.width - 1, Math.round(x * k))) * 4;
          return px[o] > 95 && px[o] > px[o + 2] * 1.35; // gold: bright and warm
        };
        const band = (at: (d: number) => [number, number]) => {
          for (let d = -10; d <= 10; d += 0.33) if (lit(...at(d))) return true;
          return false;
        };
        const out: string[] = [];
        for (let x = h0 + 1; x < box.width - h0; x += 5) {
          if (!band((d) => [x, rail + d])) out.push(`top ${Math.round(x)}`);
          if (!band((d) => [x, box.height - rail + d])) out.push(`bottom ${Math.round(x)}`);
        }
        for (let y = v0 + 1; y < box.height - v0; y += 5) {
          if (!band((d) => [rail + d, y])) out.push(`left ${Math.round(y)}`);
          if (!band((d) => [box.width - rail + d, y])) out.push(`right ${Math.round(y)}`);
        }
        return out;
      }, shot);
      expect(gaps, `frame ${i} has unpainted rail`).toEqual([]);
    }
  });
}
