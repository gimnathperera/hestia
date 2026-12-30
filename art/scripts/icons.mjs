// Cuts every icon and the social picture from the Crimson renders into public/icons.
// usage: node art/scripts/icons.mjs   (after brand.py icon, brand.py emblem and scene.py wide)
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const root = new URL('../../', import.meta.url);
const file = async (p, type) => `data:${type};base64,${(await readFile(new URL(p, root))).toString('base64')}`;
const out = (n) => new URL(`public/icons/${n}`, root).pathname;
await mkdir(new URL('public/icons', root), { recursive: true });
const [token, emblem, hall, mark, gothic, cormorant] = await Promise.all([
  file('art/out/brand-icon.png', 'image/png'), file('art/out/brand-emblem.png', 'image/png'), file('art/out/scene-wide.png', 'image/png'), file('public/favicon.svg', 'image/svg+xml'),
  file('node_modules/@fontsource/grenze-gotisch/files/grenze-gotisch-latin-500-normal.woff2', 'font/woff2'),
  file('node_modules/@fontsource/cormorant/files/cormorant-latin-500-italic.woff2', 'font/woff2'),
]);
const browser = await chromium.launch();
const page = await browser.newPage();
/** `zoom` is how much of the render is cut away; a mask needs the arch within the middle four fifths. */
async function cut(name, size, html, opt = {}) {
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.setContent(`<style>html,body{margin:0;background:transparent}*{box-sizing:border-box}</style>${html}`);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
  await page.screenshot({ path: out(name), omitBackground: true, ...opt });
}
const velvet = 'radial-gradient(circle at 50% 46%, #4a0f1b, #1a060b 58%, #080506)';
const tile = (s, k, round = 0) => `<div style="width:${s}px;height:${s}px;border-radius:${round * s}px;background:${velvet};overflow:hidden;display:grid;place-items:center"><img src="${token}" style="width:${s * k}px;transform:translateY(-3.6%);filter:drop-shadow(0 ${s * 0.02}px ${s * 0.03}px #000)"></div>`;
await cut('icon-32.png', [32, 32], `<img src="${mark}" width="32" height="32" style="display:block">`);
await cut('apple-touch-icon.png', [180, 180], tile(180, 1.02));
for (const s of [192, 512]) {
  await cut(`icon-${s}.png`, [s, s], tile(s, 1.02, 0.2));
  await cut(`maskable-${s}.png`, [s, s], tile(s, 0.86));
}
// one colour, for systems that tint icons themselves: the shape is in the transparency
await cut('monochrome-512.png', [512, 512], `<svg width="512" height="512" viewBox="-14 -14 92 92"><path d="M9 61V32C9 19 19 8 32 2c13 6 23 17 23 30v29z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path fill="#fff" fill-rule="evenodd" d="M35 14c1 8 11 14 11 26 0 8-6 14-14 14s-14-6-14-14c0-6 3-9 4-14 2 3 4 4 5 7 4-5 8-10 8-19zM33 34c1 4 6 6 6 12 0 4-3 6-7 6s-7-2-7-6c0-5 6-7 8-12z"/></svg>`);
await cut('social.jpg', [1200, 630], `<style>@font-face{font-family:G;src:url(${gothic})}@font-face{font-family:C;font-style:italic;src:url(${cormorant})}</style>
  <div style="position:relative;width:1200px;height:630px;overflow:hidden;background:#080506">
    <img src="${hall}" style="position:absolute;inset:-20px 0 0 -10px;width:1220px;filter:brightness(1.15)">
    <div style="position:absolute;inset:0;background:radial-gradient(70% 90% at 50% 50%,rgb(8 5 6/.1),rgb(8 5 6/.7)),linear-gradient(90deg,transparent 30%,rgb(8 5 6/.5) 55%,rgb(8 5 6/.42))"></div>
    <img src="${emblem}" style="position:absolute;left:120px;top:50px;height:530px;filter:drop-shadow(0 18px 30px #000)">
    <div style="position:absolute;left:620px;top:205px"><div style="font:500 178px/1 G;padding-right:20px;background:linear-gradient(#fff3cf 18%,#f6dca4 40%,#e9b56b 66%,#b07a3e);-webkit-background-clip:text;color:transparent">Hestia</div>
    <div style="font:italic 500 42px/1.2 C;color:#f6dca4;margin-top:18px">Keep the flame</div></div>
  </div>`, { type: 'jpeg', quality: 86 });
await browser.close();
