import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { preview, type PreviewServer } from 'vite';
import type { GlobalSetupContext } from 'vitest/node';

// Builds two copies of the site and serves them:
//   preview: published + review entries (all 51 today), so every feature has content to test
//   public:  published only (today: nothing), to prove the public build has no preview banner and degrades cleanly
// Set E2E_SKIP_BUILD=1 to reuse the last build while iterating.

const root = process.cwd();
export const SITE_URL = 'https://archive.example.test';
const out = (name: string) => path.join(root, '.e2e', name);

function build(name: string, includeReview: boolean): void {
  const env = { ...process.env, ARCHIVE_INCLUDE_REVIEW: includeReview ? '1' : '0', SITE_URL: SITE_URL };
  execFileSync('npx', ['vite', 'build', '--outDir', out(name), '--emptyOutDir'], { cwd: root, stdio: 'ignore', env });
  // Static share pages and card images, exactly as `npm run build` produces them.
  execFileSync('node', ['scripts/generate-share.mjs', '--dist', out(name)], { cwd: root, stdio: 'ignore', env });
}

async function serve(name: string, port: number): Promise<PreviewServer> {
  return preview({ configFile: false, root, build: { outDir: out(name) }, preview: { port, strictPort: true, host: '127.0.0.1' } });
}

export default async function setup({ provide }: GlobalSetupContext): Promise<() => Promise<void>> {
  if (process.env.E2E_SKIP_BUILD !== '1' || !fs.existsSync(out('preview'))) {
    build('preview', true);
    build('public', false);
  }
  const [a, b] = await Promise.all([serve('preview', 4175), serve('public', 4176)]);
  provide('previewUrl', 'http://127.0.0.1:4175');
  provide('publicUrl', 'http://127.0.0.1:4176');
  return async () => { await Promise.all([a.close(), b.close()]); };
}

declare module 'vitest' {
  export interface ProvidedContext { previewUrl: string; publicUrl: string }
}
