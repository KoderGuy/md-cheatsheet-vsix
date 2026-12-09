import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

export const ANTIGRAVITY_PLUGIN_DIR_NAME = 'md-cheatsheet';

export type PluginInstallScope = 'workspace' | 'global';

export interface ScopedInstallInfo {
  targetDir: string;
  installed: boolean;
  isSymlink: boolean;
  installedVersion: string | undefined;
}

export interface PluginInstallStatus {
  antigravityConfigExists: boolean;
  bundledPluginReady: boolean;
  bundledVersion: string;
  global: ScopedInstallInfo;
  workspace: ScopedInstallInfo | undefined;
  /** True if neither global nor workspace has the current bundled version installed. */
  needsInstallOrUpdate: boolean;
}

export function getAntigravityConfigDir(homeDir = os.homedir()): string {
  return path.join(homeDir, '.gemini', 'config');
}

export function getAntigravityPluginTargetDir(
  scope: PluginInstallScope,
  options?: { homeDir?: string; workspaceRoot?: string }
): string {
  if (scope === 'workspace') {
    if (!options?.workspaceRoot) {
      throw new Error('A workspace folder must be open to install a workspace-scoped plugin.');
    }
    return path.join(options.workspaceRoot, '.agents', 'plugins', ANTIGRAVITY_PLUGIN_DIR_NAME);
  }
  const homeDir = options?.homeDir ?? os.homedir();
  return path.join(getAntigravityConfigDir(homeDir), 'plugins', ANTIGRAVITY_PLUGIN_DIR_NAME);
}

export function getBundledPluginDir(extensionPath: string): string {
  return path.join(extensionPath, 'plugin');
}

export function getBundledMcpServerPath(extensionPath: string): string {
  return path.join(getBundledPluginDir(extensionPath), 'dist', 'mcp-server.cjs');
}

function readPluginJsonVersion(pluginDir: string): string | undefined {
  try {
    const manifestPath = path.join(pluginDir, 'plugin.json');
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as { version?: unknown };
    return typeof parsed.version === 'string' ? parsed.version : undefined;
  } catch {
    return undefined;
  }
}

function inspectTargetDir(targetDir: string): ScopedInstallInfo {
  let installed = false;
  let isSymlink = false;
  try {
    const stat = fs.lstatSync(targetDir);
    isSymlink = stat.isSymbolicLink();
    installed = fs.existsSync(path.join(targetDir, 'plugin.json'));
  } catch {
    installed = false;
  }
  const installedVersion = installed ? readPluginJsonVersion(targetDir) : undefined;
  return { targetDir, installed, isSymlink, installedVersion };
}

function isUpToDate(info: ScopedInstallInfo | undefined, bundledVersion: string): boolean {
  if (!info || !info.installed) return false;
  if (info.isSymlink) return true;
  return info.installedVersion === bundledVersion;
}

export function inspectAntigravityPluginStatus(
  extensionPath: string,
  options?: { homeDir?: string; workspaceRoot?: string }
): PluginInstallStatus {
  const homeDir = options?.homeDir ?? os.homedir();
  const configDir = getAntigravityConfigDir(homeDir);
  const antigravityConfigExists = fs.existsSync(configDir);
  const bundledDir = getBundledPluginDir(extensionPath);
  const bundledPluginReady =
    fs.existsSync(path.join(bundledDir, 'plugin.json')) &&
    fs.existsSync(path.join(bundledDir, 'dist', 'mcp-server.cjs')) &&
    fs.existsSync(path.join(bundledDir, 'dist', 'app.html'));
  const bundledVersion = readPluginJsonVersion(bundledDir) ?? '2.1.0';

  const globalInfo = inspectTargetDir(
    getAntigravityPluginTargetDir('global', { homeDir })
  );
  const workspaceInfo = options?.workspaceRoot
    ? inspectTargetDir(
        getAntigravityPluginTargetDir('workspace', { workspaceRoot: options.workspaceRoot })
      )
    : undefined;

  const alreadyUpToDate =
    isUpToDate(workspaceInfo, bundledVersion) || isUpToDate(globalInfo, bundledVersion);

  return {
    antigravityConfigExists,
    bundledPluginReady,
    bundledVersion,
    global: globalInfo,
    workspace: workspaceInfo,
    needsInstallOrUpdate: bundledPluginReady && !alreadyUpToDate,
  };
}

function pruneEmptyDir(dirPath: string): void {
  try {
    const entries = fs.readdirSync(dirPath);
    if (entries.length === 0) {
      fs.rmdirSync(dirPath);
    }
  } catch {
    // Ignore if already gone or non-empty
  }
}

export function cleanupLocalWorkspaceDeploys(
  workspaceRoots: string[],
  options?: { removeSymlinks?: boolean }
): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const wsRoot of workspaceRoots) {
    if (!wsRoot) continue;
    const normalizedRoot = path.resolve(wsRoot);
    if (seen.has(normalizedRoot)) continue;
    seen.add(normalizedRoot);

    const targetDir = getAntigravityPluginTargetDir('workspace', {
      workspaceRoot: normalizedRoot,
    });

    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(targetDir);
    } catch {
      continue;
    }

    if (stat.isSymbolicLink() && !options?.removeSymlinks) {
      continue;
    }

    fs.rmSync(targetDir, { recursive: true, force: true });
    // Prune empty .agents/plugins (and .agents if completely empty)
    const pluginsDir = path.dirname(targetDir);
    pruneEmptyDir(pluginsDir);
    pruneEmptyDir(path.dirname(pluginsDir));
    cleaned.push(targetDir);
  }

  return cleaned;
}

export function installBundledAntigravityPlugin(
  extensionPath: string,
  options: {
    scope: PluginInstallScope;
    homeDir?: string;
    workspaceRoot?: string;
    replaceSymlink?: boolean;
    /** Workspace roots to clean up when deploying globally so local copies do not shadow global. */
    cleanupWorkspaceRoots?: string[];
  }
): {
  targetDir: string;
  version: string;
  scope: PluginInstallScope;
  cleanedWorkspaceDirs: string[];
} {
  const bundledDir = getBundledPluginDir(extensionPath);
  const status = inspectAntigravityPluginStatus(extensionPath, {
    homeDir: options.homeDir,
    workspaceRoot: options.workspaceRoot,
  });

  if (!status.bundledPluginReady) {
    throw new Error(
      `Bundled Antigravity plugin files were not found under ${bundledDir}. Run "npm run build" before packaging.`
    );
  }

  const targetDir = getAntigravityPluginTargetDir(options.scope, {
    homeDir: options.homeDir,
    workspaceRoot: options.workspaceRoot,
  });
  const targetInfo = inspectTargetDir(targetDir);

  if (targetInfo.isSymlink && !options.replaceSymlink) {
    throw new Error(`Target path ${targetDir} is a symlink.`);
  }

  fs.mkdirSync(path.dirname(targetDir), { recursive: true });

  // Stage into a sibling temp directory first, then swap cleanly
  const stagingDir = `${targetDir}.staging-${process.pid}-${Date.now()}`;
  try {
    fs.cpSync(bundledDir, stagingDir, { recursive: true });
    fs.rmSync(targetDir, { recursive: true, force: true });
    fs.renameSync(stagingDir, targetDir);
  } catch (err) {
    fs.rmSync(stagingDir, { recursive: true, force: true });
    throw err;
  }

  let cleanedWorkspaceDirs: string[] = [];
  if (options.scope === 'global') {
    const candidates = [
      ...(options.workspaceRoot ? [options.workspaceRoot] : []),
      ...(options.cleanupWorkspaceRoots ?? []),
    ];
    cleanedWorkspaceDirs = cleanupLocalWorkspaceDeploys(candidates);
  }

  return {
    targetDir,
    version: status.bundledVersion,
    scope: options.scope,
    cleanedWorkspaceDirs,
  };
}

export function uninstallAntigravityPlugin(options: {
  scope: PluginInstallScope;
  homeDir?: string;
  workspaceRoot?: string;
}): {
  removed: boolean;
  targetDir: string;
  scope: PluginInstallScope;
} {
  const targetDir = getAntigravityPluginTargetDir(options.scope, {
    homeDir: options.homeDir,
    workspaceRoot: options.workspaceRoot,
  });
  let exists = false;
  try {
    fs.lstatSync(targetDir);
    exists = true;
  } catch {
    exists = false;
  }
  if (!exists) {
    return { removed: false, targetDir, scope: options.scope };
  }
  fs.rmSync(targetDir, { recursive: true, force: true });
  if (options.scope === 'workspace') {
    const pluginsDir = path.dirname(targetDir);
    pruneEmptyDir(pluginsDir);
    pruneEmptyDir(path.dirname(pluginsDir));
  }
  return { removed: true, targetDir, scope: options.scope };
}
