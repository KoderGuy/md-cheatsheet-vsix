import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { readVerifiedVersion, runSemver } from './sync-version.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dryRun = process.argv.includes('--dry-run');

function fail(message) {
  console.error(`[release] ERROR: ${message}`);
  process.exit(1);
}

function execText(cmd, args) {
  return execFileSync(cmd, args, { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function commandExists(cmd) {
  try {
    execFileSync('which', [cmd], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function verifyVsixContents(vsixPath, expectedName, expectedRaw, expectedTag) {
  let pkgJsonRaw;
  try {
    pkgJsonRaw = execFileSync('unzip', ['-p', vsixPath, 'extension/package.json'], {
      cwd: rootDir,
      encoding: 'utf8',
    });
  } catch {
    fail(`Could not read extension/package.json inside ${path.basename(vsixPath)}`);
  }

  const pkg = JSON.parse(pkgJsonRaw);
  if (pkg.name !== expectedName) {
    fail(`VSIX package name mismatch: expected "${expectedName}", found "${pkg.name}"`);
  }
  if (pkg.version !== expectedRaw) {
    fail(
      `VSIX manifest version mismatch: expected "${expectedRaw}" (from .semver.state), found "${pkg.version}"`
    );
  }

  let extJs;
  try {
    extJs = execFileSync('unzip', ['-p', vsixPath, 'extension/dist/extension.js'], {
      cwd: rootDir,
      encoding: 'utf8',
    });
  } catch {
    fail(`Could not read extension/dist/extension.js inside ${path.basename(vsixPath)}`);
  }

  if (!extJs.includes(expectedTag)) {
    fail(
      `VSIX internal build tag mismatch: ${path.basename(vsixPath)} does not contain embedded build tag "${expectedTag}" (was a stale .vsix renamed?)`
    );
  }
}

function main() {
  // 1. Read-only integrity & monotonicity check on .semver.state (NEVER bumps or builds)
  const verifyOut = runSemver(['verify']);
  const info = readVerifiedVersion();
  const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const pkgName = rootPkg.name;
  const expectedVsixName = `${pkgName}-${info.tag}.vsix`;
  const expectedVsixPath = path.join(rootDir, expectedVsixName);

  console.log(`[release] Verified SemVer state: ${verifyOut}`);

  // 2. Confirm exact matching .vsix already exists (never triggers a build)
  if (!fs.existsSync(expectedVsixPath)) {
    const existingVsix = fs
      .readdirSync(rootDir)
      .filter((f) => f.endsWith('.vsix'));
    const foundHint =
      existingVsix.length > 0
        ? ` Found instead: ${existingVsix.join(', ')}.`
        : ' No .vsix files exist in the repository root.';
    fail(
      `Expected existing package "${expectedVsixName}" matching current SemVer ${info.tag}, but it was not found.${foundHint} Run "make package" first to build a matching package.`
    );
  }

  // 3. Inspect inside the .vsix to ensure its contents actually match current SemVer + build tag
  verifyVsixContents(expectedVsixPath, pkgName, info.raw, info.tag);
  console.log(`[release] Verified existing package: ${expectedVsixName} (internal version ${info.raw}, tag ${info.tag})`);

  // 4. Require clean working tree so the git tag matches committed state
  const status = execText('git', ['status', '--porcelain']);
  if (status.length > 0) {
    fail(
      `Git working tree is not clean. Commit or stash pending changes before releasing ${info.tag}:\n${status}`
    );
  }

  // 5. Ensure git tag does not already exist locally or on origin
  const localTag = execText('git', ['tag', '-l', info.tag]);
  if (localTag === info.tag) {
    fail(`Git tag "${info.tag}" already exists locally. Build a new version before releasing again.`);
  }
  try {
    const remoteTag = execText('git', ['ls-remote', '--tags', 'origin', `refs/tags/${info.tag}`]);
    if (remoteTag.length > 0) {
      fail(`Git tag "${info.tag}" already exists on origin.`);
    }
  } catch {
    console.warn('[release] Warning: could not query remote tags (continuing local check).');
  }

  const hasGh = commandExists('gh');
  const title = `Markdown Cheatsheet ${info.tag}`;

  if (dryRun) {
    console.log(`[release] DRY RUN OK — ready to release ${info.tag} with ${expectedVsixName}`);
    console.log(
      `[release] GitHub CLI (gh): ${hasGh ? 'available (will publish GitHub Release automatically)' : 'not installed (will push git tag and print direct GitHub Release upload URL)'}`
    );
    return;
  }

  // 6. Create & push annotated git tag (no semver change, no build)
  console.log(`[release] Creating and pushing annotated tag ${info.tag}...`);
  execFileSync('git', ['tag', '-a', info.tag, '-m', `Release ${info.tag}`], {
    cwd: rootDir,
    stdio: 'inherit',
  });
  execFileSync('git', ['push', 'origin', info.tag], {
    cwd: rootDir,
    stdio: 'inherit',
  });

  // 7. Create GitHub Release with the existing .vsix attached via gh, or print direct URL
  if (hasGh) {
    console.log(`[release] Publishing GitHub Release via gh...`);
    execFileSync(
      'gh',
      ['release', 'create', info.tag, expectedVsixName, '--title', title, '--generate-notes'],
      { cwd: rootDir, stdio: 'inherit' }
    );
    console.log(`[release] Published GitHub Release ${info.tag} with ${expectedVsixName}`);
  } else {
    const repoUrl = (rootPkg.homepage || '').replace(/#.*$/, '') || 'https://github.com/KoderGuy/md-cheatsheet-vsix';
    const releaseUrl = `${repoUrl}/releases/new?tag=${encodeURIComponent(info.tag)}&title=${encodeURIComponent(title)}`;
    console.log(`[release] Tag ${info.tag} pushed to origin.`);
    console.log(`[release] Install GitHub CLI ("brew install gh && gh auth login") for automatic uploads, or attach ${expectedVsixName} directly at:`);
    console.log(`  ${releaseUrl}`);
  }
}

main();
