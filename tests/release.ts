import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Builds the app once per run, for the tests that need a real release. */
export default function build() {
  const dir = mkdtempSync(join(tmpdir(), 'hestia-release-'));
  execFileSync('npx', ['vite', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error'], { stdio: 'inherit' });
  process.env.HESTIA_RELEASE = dir;
  return () => rmSync(dir, { recursive: true, force: true });
}
