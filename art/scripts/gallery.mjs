// Photographs the app for the README into docs/screens. The day is fixed, so the pictures can be taken again.
// usage: npm run dev -- --port 5178, then node art/scripts/gallery.mjs [stills|moving]. Needs ffmpeg, cwebp and avifenc (brew install ffmpeg webp libavif).
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const at = (p) => new URL(`../../${p}`, import.meta.url).pathname;
const RAW = at('art/out/gallery'), OUT = at('docs/screens');
await mkdir(RAW, { recursive: true });
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const DAY = new Date('2026-12-23T10:30:00'); // late in a month, so the calendar is full

async function open(court, path, viewport, deviceScaleFactor) {
  const page = await (await browser.newContext({ viewport, deviceScaleFactor })).newPage();
  await page.clock.setFixedTime(DAY);
  await page.addInitScript(() => sessionStorage.setItem('rituals-opened', '1'));
  await page.goto(`http://localhost:5178/?sample&court=${court}#/${path}`);
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const webp = async (name, quality, width = 0) => {
  execFileSync('cwebp', ['-quiet', '-q', quality, '-m', '6', '-sharp_yuv', ...(width ? ['-resize', width, '0'] : []), `${RAW}/${name}.png`, '-o', `${OUT}/${name}.webp`]);
  console.log(name, Math.round((await stat(`${OUT}/${name}.webp`)).size / 1024), 'KB');
};

const DESK = { width: 1440, height: 960 }, PHONE = { width: 390, height: 844 };
const DESKTOP = [['today-crimson', 'crimson', 'today'], ['today-amethyst', 'amethyst', 'today'], ['today-obsidian', 'obsidian', 'today'], ['calendar', 'amethyst', 'calendar'], ['history', 'obsidian', 'history']];
const MOBILE = [['phone-today', 'crimson', 'today'], ['phone-calendar', 'amethyst', 'calendar'], ['phone-history', 'obsidian', 'history'], ['phone-rituals', 'crimson', 'rituals'], ['phone-ritual', 'amethyst', 'ritual/meditate'], ['phone-themes', 'obsidian', 'settings']];

const seal = (page, name) => page.getByRole('button', { name: new RegExp(name) }).and(page.locator('[aria-pressed]')).first();

async function stills() {
  const jobs = [...DESKTOP.map((s) => [...s, DESK, 2]), ...MOBILE.map((s) => [...s, PHONE, 3])];
  const work = async () => {
    for (let job; (job = jobs.shift());) {
      const [name, court, path, viewport, scale] = job;
      const page = await open(court, path, viewport, scale);
      if (name === 'phone-themes') await page.locator('[data-court]:not(html)').first().evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 130));
      if (path === 'today') for (const n of ['Move your body', 'Deep work']) await seal(page, n).click();
      await page.mouse.move(0, 0);
      if (path === 'today') await page.evaluate(() => scrollTo(0, 0)); // a press may scroll its row into view
      await page.waitForTimeout(6000); // entrances finish and the hall settles
      await page.screenshot({ path: `${RAW}/${name}.png` });
      await page.context().close();
    }
  };
  await Promise.all([work(), work(), work()]);

  const src = async (n) => `data:image/png;base64,${(await readFile(`${RAW}/${n}.png`)).toString('base64')}`;
  const frame = await (await browser.newContext({ deviceScaleFactor: 2 })).newPage();
  /** Plain dark hardware: the only ornament is the app's own. Transparent around it, for light and dark pages. */
  const compose = async (name, size, html) => {
    await frame.setViewportSize(size);
    await frame.setContent(`<style>*{box-sizing:border-box;margin:0}body{background:transparent;position:relative}img{display:block;width:100%}
      .phone{padding:9px;border-radius:52px;background:#0d0b0c;box-shadow:inset 0 0 0 1.5px #4a4446,inset 0 0 0 3px #1b1718}.phone img{border-radius:43px}
      .window{border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px #3a3436}</style>${html}`);
    await frame.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    await frame.screenshot({ path: `${RAW}/${name}.png`, omitBackground: true });
  };
  await compose('hero', { width: 1200, height: 830 }, `<div class="window" style="position:absolute;left:1px;top:1px;width:1110px"><img src="${await src('today-crimson')}"></div>
    <div class="phone" style="position:absolute;right:0;bottom:0;width:284px;filter:drop-shadow(0 18px 30px #000a)"><img src="${await src('phone-today')}"></div>`);
  for (const [n] of MOBILE) {
    await compose(`${n}-framed`, { width: 408, height: 862 }, `<div class="phone" style="width:408px"><img src="${await src(n)}"></div>`);
  }
  await webp('hero', 90);
  for (const [n] of DESKTOP) await webp(n, 86, 2000);
  for (const [n] of MOBILE) await webp(`${n}-framed`, 88, 720);
}

/** Films the page as it runs, then keeps 20 frames a second. The last frame doubles as the still for readers who prefer less movement. */
async function moving() {
  const page = await open('crimson', 'today', { width: 1280, height: 930 }, 1);
  await page.waitForTimeout(5000);
  const shots = `${RAW}/film`, frames = [];
  await rm(shots, { recursive: true, force: true });
  await mkdir(shots);
  const film = await page.context().newCDPSession(page);
  film.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { frames.push([metadata.timestamp, data]); void film.send('Page.screencastFrameAck', { sessionId }); });
  await film.send('Page.startScreencast', { format: 'jpeg', quality: 96, everyNthFrame: 1 });
  await page.waitForTimeout(700);
  await seal(page, 'Move your body').click();
  await page.waitForTimeout(2300);
  await seal(page, 'Deep work').click();
  await page.waitForTimeout(3000);
  await film.send('Page.stopScreencast');
  await film.detach(); // no late frame may join the list
  await Promise.all(frames.map(([, d], i) => writeFile(`${shots}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(d, 'base64'))));
  const list = frames.map(([t], i) => `file '${String(i).padStart(4, '0')}.jpg'\nduration ${((frames[i + 1]?.[0] ?? t + 0.05) - t).toFixed(4)}`).join('\n');
  await writeFile(`${shots}/list.txt`, list);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-i', `${shots}/list.txt`, '-vf', 'fps=20', `${shots}/cut-%04d.png`]);
  const cuts = (await readdir(shots)).filter((f) => f.startsWith('cut-')).sort().map((f) => `${shots}/${f}`);
// AVIF, not WebP: WebP leaves blocky patches in the slow-moving dark, or needs 6 MB
  execFileSync('avifenc', ['-j', '6', '-s', '5', '-q', '76', '-d', '10', '-y', '420', '--fps', '20', ...cuts, `${OUT}/sealing.avif`], { stdio: 'ignore' });
  await page.screenshot({ path: `${RAW}/sealing-still.png` });
  console.log('sealing', `${frames.length} frames filmed, ${cuts.length} kept,`, Math.round((await stat(`${OUT}/sealing.avif`)).size / 1024), 'KB');
  await webp('sealing-still', 88);
}

if (process.argv[2] !== 'moving') await stills();
if (process.argv[2] !== 'stills') await moving();
await browser.close();
