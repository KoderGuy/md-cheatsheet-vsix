import { execFileSync } from 'child_process';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { readVerifiedVersion } from './sync-version.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// 1. Run unified build (increments build counter once unless --no-bump is passed)
const buildArgs = [path.join(rootDir, 'scripts/build.mjs')];
if (process.argv.includes('--no-bump') || process.env.SEMVER_SKIP_BUMP === '1') {
  buildArgs.push('--no-bump');
}
execFileSync(process.execPath, buildArgs, { cwd: rootDir, stdio: 'inherit' });

// 2. Read current version tag and package VSIX without double-bumping in vscode:prepublish
const info = readVerifiedVersion();
const outFile = `antigravity-md-cheatsheet-${info.tag}.vsix`;
const vsceBin = path.join(rootDir, 'node_modules', '.bin', 'vsce');

execFileSync(vsceBin, ['package', '--no-dependencies', '-o', outFile], {
  cwd: rootDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    SEMVER_SKIP_BUMP: '1',
  },
});

console.log(`[package] Built unified VSIX -> ${outFile}`);
