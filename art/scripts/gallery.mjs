// Photographs the app for the README into docs/screens. The day is fixed, so the pictures can be taken again.
// usage: npm run dev -- --port 5178, then node art/scripts/gallery.mjs [stills|moving|article]. Needs ffmpeg, cwebp and avifenc (brew install ffmpeg webp libavif).
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const at = (p) => new URL(`../../${p}`, import.meta.url).pathname;
const RAW = at('art/out/gallery'), OUT = at('docs/screens'), ART = at('docs/article');
await mkdir(RAW, { recursive: true });
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const DAY = new Date('2026-12-23T10:30:00'); // late in a month, so the calendar is full

async function open(court, path, viewport, deviceScaleFactor) {
  return visit(await (await browser.newContext({ viewport, deviceScaleFactor })).newPage(), court, path);
}
async function visit(page, court, path) {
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

/** Films the page while `act` runs, and cuts the film to `fps` even frames. With `clip`, a part of the document, it photographs that part in quick succession at double sharpness. */
async function record(name, page, fps, act, clip) {
  const shots = `${RAW}/${name}`, frames = [];
  await rm(shots, { recursive: true, force: true });
  await mkdir(shots);
  const film = await page.context().newCDPSession(page);
  let on = true;
  const photograph = async () => { while (on) { const at = Date.now() / 1000; const { data } = await film.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true, clip: { ...clip, scale: 2 } }); frames.push([at, data]); } };
  film.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { frames.push([metadata.timestamp, data]); void film.send('Page.screencastFrameAck', { sessionId }); });
  if (clip) { const shoot = photograph(); await act(); on = false; await shoot; }
  else {
    await film.send('Page.startScreencast', { format: 'jpeg', quality: 96, everyNthFrame: 1 });
    await act();
    await film.send('Page.stopScreencast');
  }
  await film.detach(); // no late frame may join the list
  await Promise.all(frames.map(([, d], i) => writeFile(`${shots}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(d, 'base64'))));
  await writeFile(`${shots}/list.txt`, frames.map(([t], i) => `file '${String(i).padStart(4, '0')}.jpg'\nduration ${((frames[i + 1]?.[0] ?? t + 0.05) - t).toFixed(4)}`).join('\n'));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-i', `${shots}/list.txt`, '-vf', `fps=${fps}`, `${shots}/cut-%04d.png`]);
  const cuts = (await readdir(shots)).filter((f) => f.startsWith('cut-')).sort().map((f) => `${shots}/${f}`);
  console.log(name, `${frames.length} frames filmed, ${cuts.length} kept`);
  return cuts;
}

/** The README's film. Its last frame doubles as the still for readers who prefer less movement. */
async function moving() {
  const page = await open('crimson', 'today', { width: 1280, height: 930 }, 1);
  await page.waitForTimeout(5000);
  const cuts = await record('film', page, 20, async () => {
    await page.waitForTimeout(700);
    await seal(page, 'Move your body').click();
    await page.waitForTimeout(2300);
    await seal(page, 'Deep work').click();
    await page.waitForTimeout(3000);
  });
  // AVIF, not WebP: WebP leaves blocky patches in the slow-moving dark, or needs 6 MB
  execFileSync('avifenc', ['-j', '6', '-s', '5', '-q', '76', '-d', '10', '-y', '420', '--fps', '20', ...cuts, `${OUT}/sealing.avif`], { stdio: 'ignore' });
  await page.screenshot({ path: `${RAW}/sealing-still.png` });
  await webp('sealing-still', 88);
}

/** GIFs for articles, on sites that take nothing newer. Cropped close: 256 colours cannot hold the whole dark hall. */
async function article() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const wide = { width: 1280, height: 930 };
  const start = async (viewport, scale) => { const page = await open('crimson', 'today', viewport, scale); await wait(5000); return page; };

  let page = await start(wide, 1);
  await record('gif-seal', page, 14, async () => { await wait(500); await seal(page, 'Move your body').click(); await wait(2000); await seal(page, 'Deep work').click(); await wait(2300); });
  await seal(page, 'Evening journal').click({ trial: true });
  await record('gif-whole', page, 14, async () => { await wait(400); await seal(page, 'Evening journal').click(); await wait(5600); });
  await page.context().close();

  // the flask alone, from the review page
  page = await (await browser.newContext({ viewport: wide, deviceScaleFactor: 2 })).newPage();
  await page.goto('http://localhost:5178/studio.html');
  const flask = page.locator('.flask').first();
  await flask.scrollIntoViewIfNeeded();
  await wait(5000);
  const box = await flask.boundingBox(), down = await page.evaluate(() => scrollY);
  const pat = (side) => page.mouse.click(box.x + box.width * side, box.y + box.height * 0.62);
  await record('gif-elixir', page, 16, async () => { await wait(300); await pat(0.3); await wait(1500); await pat(0.7); await wait(2600); }, { x: box.x - 20, y: box.y + down - 84, width: box.width + 40, height: box.height + 96 });
  await page.context().close();

  page = await (await browser.newContext({ viewport: wide })).newPage();
  let code; // the very copy the app runs: after an edit the dev server adds a stamp to the address
  page.on('request', (q) => { if (q.url().includes('/state/court.svelte')) code = q.url(); });
  await visit(page, 'crimson', 'today');
  await wait(5000);
  for (const n of ['Move your body', 'Deep work']) await seal(page, n).click();
  await wait(2500);
  const choose = (id) => page.evaluate(async ([url, id]) => (await import(url)).court.choose(id), [code, id]);
  for (const id of ['amethyst', 'obsidian', 'crimson']) { await choose(id); await wait(1500); } // all fetched before filming
  await record('gif-courts', page, 14, async () => { await wait(1000); for (const id of ['amethyst', 'obsidian', 'crimson']) { await choose(id); await wait(1500); } });
  await page.context().close();

  const gif = (name, fps, width, crop, hold) => execFileSync(at('art/.venv/bin/python'), [at('art/scripts/gif.py'), `${RAW}/gif-${name}`, `${ART}/${name}.gif`, fps, width, crop, hold].map(String), { stdio: 'inherit' });
  await mkdir(ART, { recursive: true });
  gif('seal', 14, 800, '125,8,1130,620', 8);
  gif('whole', 14, 640, '112,0,1150,680', 10);
  gif('courts', 14, 720, '125,8,1130,620', 9);
  gif('elixir', 16, 440, '0,105,600,780', 7);

  const art = Object.fromEntries((await readdir(at('public/art/crimson'))).map((f) => [f.replace(/\.\w+\.avif$/, ''), f]));
  const data = async (p, type) => `data:${type};base64,${(await readFile(at(p))).toString('base64')}`;
  const [hall, rose, emblem, gothic, serif] = await Promise.all([data(`public/art/crimson/${art['scene-wide@2x']}`, 'image/avif'), data(`public/art/crimson/${art['rose-5-lit@2x']}`, 'image/avif'), data(`public/art/crimson/${art['brand-emblem@3x']}`, 'image/avif'),
    data('node_modules/@fontsource/grenze-gotisch/files/grenze-gotisch-latin-500-normal.woff2', 'font/woff2'), data('node_modules/@fontsource/cormorant/files/cormorant-latin-700-normal.woff2', 'font/woff2')]);
  page = await (await browser.newContext({ viewport: { width: 1000, height: 420 }, deviceScaleFactor: 2 })).newPage();
  await page.setContent(`<style>@font-face{font-family:G;src:url(${gothic})}@font-face{font-family:C;src:url(${serif})}*{margin:0;box-sizing:border-box}
    body{width:1000px;height:420px;overflow:hidden;position:relative;background:#080506}
    .hall{position:absolute;inset:0;background:url(${hall}) 50% 38%/cover;opacity:.62}.shade{position:absolute;inset:0;background:linear-gradient(90deg,#080506e6 12%,#08050688 48%,transparent 78%)}
    .rose{position:absolute;right:52px;top:6px;width:408px;filter:drop-shadow(0 0 40px #d0202088)}
    .words{position:absolute;left:74px;top:0;height:420px;display:flex;flex-direction:column;justify-content:center}
    .words img{width:78px;margin:0 0 6px -4px}h1{font:500 104px/1 G;color:#ffe2a6;text-shadow:0 2px 14px #000}p{font:700 29px/1.25 C;color:#f4e6d6;margin-top:10px;text-shadow:0 1px 8px #000}</style>
    <div class="hall"></div><div class="shade"></div><img class="rose" src="${rose}"><div class="words"><img src="${emblem}"><h1>Hestia</h1><p>A habit tracker that got<br>completely out of hand</p></div>`);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
  await page.screenshot({ path: `${ART}/cover.jpg`, type: 'jpeg', quality: 88 });

  const phones = await Promise.all(['today', 'calendar', 'history'].map((n) => data(`docs/screens/phone-${n}-framed.webp`, 'image/webp')));
  await page.setViewportSize({ width: 800, height: 548 });
  await page.setContent(`<style>*{margin:0}body{display:flex;justify-content:space-between;background:transparent}img{width:254px}</style>${phones.map((p) => `<img src="${p}">`).join('')}`);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await page.screenshot({ path: `${RAW}/phones.png`, omitBackground: true });
  execFileSync('cwebp', ['-quiet', '-q', '88', '-m', '6', '-sharp_yuv', `${RAW}/phones.png`, '-o', `${ART}/phones.webp`]);
}

const kind = process.argv[2];
if (!kind || kind === 'stills') await stills();
if (!kind || kind === 'moving') await moving();
if (kind === 'article') await article();
await browser.close();
