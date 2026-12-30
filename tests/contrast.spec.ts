import { expect, test } from '@playwright/test';

// The page sits over a painted scene, so contrast is measured on real pixels:
// photograph what lies behind every line of text and compare.
test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for pixels');
const screens = ['today', 'calendar', 'history', 'reliquary', 'rituals', 'ritual/meditate', 'settings', 'welcome'];
for (const court of ['crimson', 'amethyst', 'obsidian']) for (const screen of screens) {
  if (screen === 'welcome' && court !== 'crimson') continue; // a new book opens in Crimson
  test(`${court}, ${screen}: text stands out from what is behind it`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(screen === 'welcome' ? '/' : `/?sample&court=${court}#/${screen}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(400);
    const lines = await page.evaluate(() => {
      const out: { text: string; colour: number[]; need: number; x: number; y: number; w: number; h: number }[] = [];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      while (walk.nextNode()) {
        const el = walk.currentNode.parentElement!;
        if (!walk.currentNode.textContent!.trim() || el.closest('.unseen, [aria-hidden], button:disabled, script, style')) continue;
        const s = getComputedStyle(el);
        const px = parseFloat(s.fontSize);
        range.selectNodeContents(walk.currentNode);
        for (const r of range.getClientRects()) {
          if (r.width < 3 || r.bottom < 0 || r.top > innerHeight) continue;
          // skip lines wholly or partly beneath the bar; they scroll clear of it
          const clear = [r.top + 1, r.bottom - 1].every((y) => [r.left + 1, r.right - 1].every((x) => { const t = document.elementFromPoint(x, y); return t && (el.contains(t) || t.contains(el)); }));
          if (!clear) continue;
          out.push({ text: walk.currentNode.textContent!.trim().slice(0, 30), colour: (el instanceof SVGElement ? s.fill : s.color).match(/[\d.]+/g)!.slice(0, 3).map(Number), need: px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5, x: r.x, y: r.y, w: r.width, h: r.height });
        }
      }
      return out;
    });
    await page.addStyleTag({ content: '*, *::placeholder { color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important } svg text { fill: transparent !important }' });
    const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
    const weak = await page.evaluate(async ({ shot, lines }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${shot}`;
      await img.decode();
      const g = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d')!;
      g.drawImage(img, 0, 0);
      const lum = (c: ArrayLike<number>) => [0, 1, 2].map((i) => c[i] / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      return lines.flatMap((l) => {
        const d = g.getImageData(l.x, l.y, Math.max(1, l.w), Math.max(1, l.h)).data;
        const all: number[] = [];
        for (let i = 0; i < d.length; i += 4) all.push(lum(d.subarray(i, i + 3)));
        const behind = all.sort((a, b) => a - b)[Math.floor(all.length * 0.95)];
        const me = lum(l.colour);
        const ratio = (Math.max(me, behind) + 0.05) / (Math.min(me, behind) + 0.05);
        return ratio < l.need ? [`${ratio.toFixed(2)} < ${l.need}: ${l.text}`] : [];
      });
    }, { shot, lines });
    expect(lines.length).toBeGreaterThan(3);
    expect(weak).toEqual([]);
  });
}
