import * as esbuild from 'esbuild';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { runSemver, syncVersionFiles } from './sync-version.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const args = new Set(process.argv.slice(2));
const buildIdeOnly = args.has('--ide');
const buildPluginOnly = args.has('--plugin');
const skipBump = args.has('--no-bump') || process.env.SEMVER_SKIP_BUMP === '1';
const buildIde = buildIdeOnly || !buildPluginOnly;
const buildPlugin = buildPluginOnly || !buildIdeOnly;

async function minifyEmbeddedCss(html) {
  const match = html.match(/<style>([\s\S]*?)<\/style>/);
  if (!match) return html;
  const result = await esbuild.transform(match[1], {
    loader: 'css',
    minify: true,
  });
  return html.replace(match[0], `<style>${result.code.trim()}</style>`);
}

async function buildIdeTarget() {
  console.log('[build] Building Antigravity IDE extension...');
  fs.mkdirSync(path.join(rootDir, 'dist'), { recursive: true });

  // 1. Extension host bundle (minified)
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src/extension.ts')],
    outfile: path.join(rootDir, 'dist/extension.js'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['vscode'],
    sourcemap: false,
    minify: true,
    treeShaking: true,
  });

  // 2. Webview client bundle (minified, inlined with nonce by extension.ts)
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src/webviewClient.ts')],
    outfile: path.join(rootDir, 'dist/webviewClient.js'),
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    minify: true,
    treeShaking: true,
  });

  // 3. Also output standalone dist/cheatsheet.html for quick browser inspection
  const standaloneResult = await esbuild.build({
    entryPoints: [path.join(rootDir, 'src/shared/standaloneClient.ts')],
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    minify: true,
    treeShaking: true,
  });
  const standaloneJs = standaloneResult.outputFiles[0].text;
  const renderMod = await buildTempRenderModule();
  const standaloneHtml = await minifyEmbeddedCss(
    renderMod.renderCheatsheetDocument({
      title: 'Antigravity Markdown Cheatsheet',
      inlineScript: standaloneJs,
      canInsert: false,
    })
  );
  fs.writeFileSync(path.join(rootDir, 'dist/cheatsheet.html'), standaloneHtml, 'utf8');

  console.log('[build] IDE build complete -> dist/extension.js, dist/webviewClient.js, dist/cheatsheet.html');
}

async function buildTempRenderModule() {
  const outFile = path.join(rootDir, 'dist/.renderHtml.cjs');
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src/shared/renderHtml.ts')],
    outfile: outFile,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
  });
  const mod = await import(`file://${outFile}?t=${Date.now()}`);
  fs.rmSync(outFile, { force: true });
  return mod.default ?? mod;
}

async function buildPluginTarget() {
  console.log('[build] Building Antigravity App plugin (MCP App)...');
  const pluginDist = path.join(rootDir, 'plugin/dist');
  fs.mkdirSync(pluginDist, { recursive: true });

  // 1. Self-contained MCP server bundle (minified)
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src/mcp/server.ts')],
    outfile: path.join(pluginDist, 'mcp-server.cjs'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    minify: true,
    treeShaking: true,
  });

  // 2. Self-contained MCP App client bundle -> single minified HTML file
  const clientResult = await esbuild.build({
    entryPoints: [path.join(rootDir, 'src/mcp/appClient.ts')],
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    minify: true,
    treeShaking: true,
  });
  const appClientJs = clientResult.outputFiles[0].text;

  const renderMod = await buildTempRenderModule();
  const appHtml = await minifyEmbeddedCss(
    renderMod.renderCheatsheetDocument({
      title: 'Markdown Cheatsheet',
      inlineScript: appClientJs,
      canInsert: false,
      insertLabel: 'Attach',
    })
  );

  fs.writeFileSync(path.join(pluginDist, 'app.html'), appHtml, 'utf8');
  console.log('[build] Plugin build complete -> plugin/dist/mcp-server.cjs, plugin/dist/app.html');
}

async function run() {
  if (!skipBump) {
    runSemver(['next-build']);
  }
  const versionInfo = syncVersionFiles();
  console.log(`[build] Version: ${versionInfo.tag} (manifest: ${versionInfo.raw})`);

  if (buildIde) {
    await buildIdeTarget();
  }
  if (buildPlugin) {
    await buildPluginTarget();
  }
}

run().catch((err) => {
  console.error('[build] Failed:', err);
  process.exit(1);
});
