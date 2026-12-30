// Photographs the app for the browser's install dialog into public/icons.
// usage: npm run dev -- --port 5178, then node art/scripts/shots.mjs
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const SHOTS = [['narrow-today', 'crimson', 'today'], ['narrow-calendar', 'amethyst', 'calendar'], ['narrow-rituals', 'obsidian', 'rituals'], ['wide-today', 'crimson', 'today']];
await Promise.all(SHOTS.map(async ([name, court, screen]) => {
  const wide = name.startsWith('wide');
  const page = await (await browser.newContext({ viewport: wide ? { width: 1280, height: 800 } : { width: 390, height: 844 }, deviceScaleFactor: wide ? 1 : 2 })).newPage();
  await page.addInitScript(() => sessionStorage.setItem('rituals-opened', '1'));
  await page.goto(`http://localhost:5178/?sample&court=${court}#/${screen}`);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: new URL(`../../public/icons/shot-${name}.jpg`, import.meta.url).pathname, type: 'jpeg', quality: 82 });
}));
await browser.close();
