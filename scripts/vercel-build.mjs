import { rmSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const root = process.cwd();
const nextDir = join(root, '.next');
const cacheDir = join(nextDir, 'cache');

const clear = String(process.env.CLEAR_CACHE || '').toLowerCase() === 'true';

if (clear) {
  try {
    if (existsSync(cacheDir)) {
      console.log('[vercel-build] Clearing .next/cache ...');
      rmSync(cacheDir, { recursive: true, force: true });
    }
    // Also clear server artifacts to avoid stale build cache issues
    const serverDir = join(nextDir, 'server');
    if (existsSync(serverDir)) {
      console.log('[vercel-build] Clearing .next/server ...');
      rmSync(serverDir, { recursive: true, force: true });
    }
  } catch (e) {
    console.warn('[vercel-build] Cache clear warning:', e?.message || e);
  }
} else {
  console.log('[vercel-build] CLEAR_CACHE not set to true; keeping cache.');
}

console.log('[vercel-build] Running: next build');
const p = spawn('npx', ['next', 'build'], { stdio: 'inherit', shell: process.platform === 'win32' });
p.on('exit', (code) => {
  process.exit(code ?? 1);
});

