import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

/** Tells the service worker which files make up this release. Art is left out: each device keeps only what it needs. */
function offline(): Plugin {
  return {
    name: 'hestia-offline',
    apply: 'build',
    writeBundle({ dir }) {
      const assets = readdirSync(join(dir!, 'assets')).sort();
      const files = ['/', '/favicon.svg', '/manifest.webmanifest', ...assets.map((f) => `/assets/${f}`)];
      const sw = join(dir!, 'sw.js');
      const code = readFileSync(sw, 'utf8');
      const hash = createHash('sha256').update(code);
      for (const f of files) hash.update(f).update(readFileSync(join(dir!, f === '/' ? 'index.html' : f)));
      const filled = code.replace('__VERSION__', hash.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(files));
      if (/__(VERSION|FILES)__/.test(filled) || /^\s*(import|export)\b/m.test(filled)) throw new Error('sw.js was not filled in, or is no longer a plain script');
      writeFileSync(sw, filled);
    },
  };
}

/** Readers of social pictures want the full address. Netlify gives it as URL while building. */
const address = (): Plugin => ({
  name: 'hestia-address',
  apply: 'build',
  transformIndexHtml: (html) => (process.env.URL ? html.replace('content="/icons/social.jpg"', `content="${process.env.URL}/icons/social.jpg"`) : html),
});

export default defineConfig({
  plugins: [svelte(), offline(), address()],
  build: {
    rolldownOptions: {
      input: { main: 'index.html', sw: 'worker/sw.ts' },
      output: { entryFileNames: (c) => (c.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') },
    },
  },
});
