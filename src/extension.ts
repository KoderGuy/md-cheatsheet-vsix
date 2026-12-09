import * as vscode from 'vscode';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { renderCheatsheetDocument } from './shared/renderHtml';
import {
  DEFAULT_STYLE_SETTINGS,
  STYLE_PRESETS,
  StylePresetId,
  StyleSettings,
  generateExportableMarkdownCss,
  sanitizeStyleSettings,
} from './shared/styleEngine';
import {
  PluginInstallScope,
  cleanupLocalWorkspaceDeploys,
  getBundledMcpServerPath,
  inspectAntigravityPluginStatus,
  installBundledAntigravityPlugin,
  uninstallAntigravityPlugin,
} from './pluginInstaller';
import { APP_VERSION } from './generated/version';

const VIEW_CONTAINER_ID = 'antigravityMdHelper';
const VIEW_ID = 'antigravityMd.cheatsheetView';
const MCP_PROVIDER_ID = 'antigravityMd.mcpProvider';
const STYLE_STATE_KEY = 'antigravityMd.styleSettings';
const LOCAL_DEPLOYS_STATE_KEY = 'antigravityMd.localPluginWorkspaces';
const MARKDOWN_EXTENSIONS = ['.md', '.markdown', '.mdx', '.mdc'];

interface VsCodeMcpRuntimeApi {
  lm?: {
    registerMcpServerDefinitionProvider?: (
      id: string,
      provider: {
        provideMcpServerDefinitions: () => unknown[];
      }
    ) => vscode.Disposable;
  };
  McpStdioServerDefinition?: new (
    label: string,
    command: string,
    args?: string[],
    env?: Record<string, string | number | null>,
    version?: string
  ) => unknown;
}

interface WebviewIncomingMessage {
  type: 'ready' | 'copyText' | 'insertItem' | 'openExternal' | 'saveStyle' | 'copyCss';
  text?: string;
  css?: string;
  url?: string;
  label?: string;
  insertTemplate?: string;
  placeholder?: string;
  settings?: Partial<StyleSettings>;
}

function isMarkdownDocument(doc: vscode.TextDocument): boolean {
  if (doc.languageId === 'markdown' || doc.languageId === 'mdx') {
    return true;
  }
  const lower = doc.fileName.toLowerCase();
  return MARKDOWN_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function escapeSnippetPlaceholder(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\$/g, '\\$').replace(/}/g, '\\}');
}

export function activate(context: vscode.ExtensionContext): void {
  const outputChannel = vscode.window.createOutputChannel('Antigravity Markdown Cheatsheet');
  context.subscriptions.push(outputChannel);

  const provider = new MarkdownCheatsheetProvider(context, outputChannel);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(VIEW_ID, provider, {
      webviewOptions: { retainContextWhenHidden: true },
    })
  );

  // Command: Open Markdown Cheatsheet sidebar
  context.subscriptions.push(
    vscode.commands.registerCommand('antigravityMd.openCheatsheet', async () => {
      await openCheatsheetView(outputChannel);
    })
  );

  // Command: Copy eye-friendly Markdown CSS
  context.subscriptions.push(
    vscode.commands.registerCommand('antigravityMd.copyPreviewCss', async () => {
      const settings = provider.getSavedStyleSettings();
      const css = generateExportableMarkdownCss(settings);
      await vscode.env.clipboard.writeText(css);
      const choice = await vscode.window.showInformationMessage(
        `Copied "${settings.preset}" eye-friendly Markdown CSS to clipboard.`,
        'Save CSS to Workspace'
      );
      if (choice === 'Save CSS to Workspace') {
        await saveCssToWorkspace(css);
      }
    })
  );

  // Command: Install bundled MCP App plugin (Workspace-only or Global)
  context.subscriptions.push(
    vscode.commands.registerCommand('antigravityMd.installAntigravityPlugin', async () => {
      await runInstallAntigravityPluginFlow(context, outputChannel);
    })
  );

  // Command: Uninstall plugin from Antigravity (Workspace-only or Global)
  context.subscriptions.push(
    vscode.commands.registerCommand('antigravityMd.uninstallAntigravityPlugin', async () => {
      await runUninstallAntigravityPluginFlow(context);
    })
  );

  // Feature-detected built-in MCP server registration for VS Code 1.99+ / compatible IDEs
  registerBundledMcpProviderIfSupported(context, outputChannel);

  // If Antigravity App is detected on this machine, offer a one-click install/update prompt
  void maybePromptAntigravityPluginInstall(context, outputChannel);

  // Smart once-per-session prompt when opening a Markdown file
  let hasPromptedThisSession = false;

  const maybePromptForMarkdown = async (editor: vscode.TextEditor | undefined) => {
    if (hasPromptedThisSession || provider.isVisible) {
      return;
    }
    if (!editor || !isMarkdownDocument(editor.document)) {
      return;
    }
    const config = vscode.workspace.getConfiguration('antigravityMd');
    if (!config.get<boolean>('promptOnMarkdownOpen', true)) {
      return;
    }

    hasPromptedThisSession = true;
    const selection = await vscode.window.showInformationMessage(
      'Open the Antigravity Markdown Cheatsheet sidebar?',
      'Open Cheatsheet',
      'Later',
      "Don't Ask Again"
    );

    if (selection === 'Open Cheatsheet') {
      await openCheatsheetView(outputChannel);
    } else if (selection === "Don't Ask Again") {
      await config.update('promptOnMarkdownOpen', false, vscode.ConfigurationTarget.Global);
    }
  };

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      void maybePromptForMarkdown(editor);
    })
  );

  // Sync preset changes made in VS Code / Antigravity settings
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('antigravityMd.stylePreset')) {
        const presetId = vscode.workspace
          .getConfiguration('antigravityMd')
          .get<StylePresetId>('stylePreset');
        const preset = STYLE_PRESETS.find((p) => p.id === presetId);
        if (preset) {
          void provider.applyAndPersistStyle({ preset: preset.id, ...preset.settings });
        }
      }
    })
  );

  // Check currently active editor on activation
  void maybePromptForMarkdown(vscode.window.activeTextEditor);

  // Hover provider: fixed regex so `@cheat` actually matches!
  context.subscriptions.push(
    vscode.languages.registerHoverProvider([{ language: 'markdown' }, { pattern: '**/*.{md,mdc,mdx}' }], {
      provideHover(document, position) {
        const range = document.getWordRangeAtPosition(position, /@cheat\b/);
        if (!range) {
          return undefined;
        }
        const md = new vscode.MarkdownString(undefined, true);
        md.appendMarkdown('### Markdown Quick Cheatsheet\n\n');
        md.appendMarkdown('| Syntax | Result |\n| --- | --- |\n');
        md.appendMarkdown('| `# H1` / `## H2` | Headings |\n');
        md.appendMarkdown('| `**bold**` / `*italic*` | **bold** / *italic* |\n');
        md.appendMarkdown('| `` `code` `` / `~~strike~~` | `code` / ~~strike~~ |\n');
        md.appendMarkdown('| `- [x] Task` | Checkbox task list |\n');
        md.appendMarkdown('| `[text](url)` / `![alt](img)` | Link / Image |\n');
        md.appendMarkdown('| `> [!NOTE]` | Callout alert |\n\n');
        md.appendMarkdown('[Open Interactive Cheatsheet](command:antigravityMd.openCheatsheet)');
        md.isTrusted = { enabledCommands: ['antigravityMd.openCheatsheet'] };
        return new vscode.Hover(md, range);
      },
    })
  );

  // Slash snippet completions for Markdown
  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(
      [{ language: 'markdown' }, { pattern: '**/*.{md,mdc,mdx}' }],
      {
        provideCompletionItems(document, position) {
          const linePrefix = document.lineAt(position).text.slice(0, position.character);
          const slashMatch = linePrefix.match(/(?:^|\s)(\/\w*)$/);
          if (!slashMatch) {
            return undefined;
          }
          const replaceRange = new vscode.Range(
            position.translate(0, -slashMatch[1].length),
            position
          );

          const snippets: Array<{
            label: string;
            detail: string;
            body: string;
          }> = [
            {
              label: '/cheat',
              detail: 'Insert compact Markdown syntax reference',
              body: [
                '## Markdown Quick Reference',
                '- **Bold**: `**text**` | *Italic*: `*text*` | ~~Strike~~: `~~text~~`',
                '- Inline code: `` `code` `` | Link: `[label](https://example.com)`',
                '- Task: `- [x] Done` / `- [ ] Todo`',
                '- Callout: `> [!NOTE]`',
              ].join('\n'),
            },
            {
              label: '/table',
              detail: 'Insert 3-column aligned Markdown table',
              body: '| ${1:Column 1} | ${2:Column 2} | ${3:Column 3} |\n| :--- | :---: | ---: |\n| ${4:A} | ${5:B} | ${6:1} |$0',
            },
            {
              label: '/callout',
              detail: 'Insert GitHub / Antigravity callout block',
              body: '> [!${1|NOTE,TIP,IMPORTANT,WARNING,CAUTION|}]\n> ${2:Callout details here.}$0',
            },
            {
              label: '/task',
              detail: 'Insert Markdown task checklist',
              body: '- [x] ${1:Completed item}\n- [ ] ${2:Next item}$0',
            },
            {
              label: '/code',
              detail: 'Insert fenced code block',
              body: '```${1:ts}\n${2:// code}\n```$0',
            },
            {
              label: '/details',
              detail: 'Insert collapsible <details> section',
              body: '<details>\n<summary>${1:Click to expand}</summary>\n\n${2:Hidden details here.}\n</details>$0',
            },
          ];

          return snippets.map((s) => {
            const item = new vscode.CompletionItem(s.label, vscode.CompletionItemKind.Snippet);
            item.detail = s.detail;
            item.range = replaceRange;
            item.insertText = new vscode.SnippetString(s.body);
            return item;
          });
        },
      },
      '/'
    )
  );
}

export function deactivate(): void {
  // All resources are cleaned up via context.subscriptions
}

function registerBundledMcpProviderIfSupported(
  context: vscode.ExtensionContext,
  outputChannel: vscode.OutputChannel
): void {
  const api = vscode as unknown as VsCodeMcpRuntimeApi;
  const registerFn = api.lm?.registerMcpServerDefinitionProvider;
  const StdioDefCtor = api.McpStdioServerDefinition;
  if (typeof registerFn !== 'function' || typeof StdioDefCtor !== 'function') {
    return;
  }

  const serverScriptPath = getBundledMcpServerPath(context.extensionPath);
  if (!fs.existsSync(serverScriptPath)) {
    outputChannel.appendLine(
      `[antigravity-md] Skipping VS Code MCP registration; bundled server missing at ${serverScriptPath}`
    );
    return;
  }

  const dataDir = path.join(context.globalStorageUri.fsPath, 'mcp-data');
  const extensionVersion = APP_VERSION.tag;

  try {
    const disposable = registerFn(MCP_PROVIDER_ID, {
      provideMcpServerDefinitions: () => [
        new StdioDefCtor(
          'Antigravity Markdown Cheatsheet',
          'node',
          [serverScriptPath, `--data-dir=${dataDir}`],
          undefined,
          extensionVersion
        ),
      ],
    });
    context.subscriptions.push(disposable);
    outputChannel.appendLine(
      `[antigravity-md] Registered bundled MCP server provider (${MCP_PROVIDER_ID})`
    );
  } catch (err) {
    outputChannel.appendLine(
      `[antigravity-md] Could not register VS Code MCP server provider: ${String(err)}`
    );
  }
}

function getPrimaryWorkspaceRoot(): string | undefined {
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
}

function isAntigravityHostDetected(antigravityConfigExists: boolean): boolean {
  return antigravityConfigExists || /antigravity/i.test(vscode.env.appName);
}

async function runInstallAntigravityPluginFlow(
  context: vscode.ExtensionContext,
  outputChannel: vscode.OutputChannel,
  explicitScope?: PluginInstallScope
): Promise<void> {
  const workspaceRoot = getPrimaryWorkspaceRoot();
  const status = inspectAntigravityPluginStatus(context.extensionPath, { workspaceRoot });
  if (!status.bundledPluginReady) {
    void vscode.window.showErrorMessage(
      'Bundled Antigravity plugin files were not found in this extension package.'
    );
    return;
  }

  let chosenScope: PluginInstallScope | undefined = explicitScope;
  if (!chosenScope) {
    const picks: Array<vscode.QuickPickItem & { scope: PluginInstallScope }> = [];
    if (workspaceRoot) {
      const wsDetail = status.workspace?.installed
        ? `Currently installed (${status.workspace.installedVersion ?? 'local'}) at .agents/plugins/md-cheatsheet`
        : 'Recommended for testing in this workspace only (.agents/plugins/md-cheatsheet)';
      picks.push({
        label: 'Install to Current Workspace Only',
        description: path.basename(workspaceRoot),
        detail: wsDetail,
        scope: 'workspace',
      });
    }
    const globalDetail = status.global.installed
      ? `Currently installed (${status.global.installedVersion ?? 'global'}) at ~/.gemini/config/plugins/md-cheatsheet`
      : 'Available across all workspaces and Antigravity App (~/.gemini/config/plugins/md-cheatsheet)';
    picks.push({
      label: 'Install Globally (All Workspaces & Antigravity App)',
      description: '~/.gemini/config/plugins/md-cheatsheet',
      detail: globalDetail,
      scope: 'global',
    });

    const picked = await vscode.window.showQuickPick(picks, {
      title: 'Install Antigravity Markdown Cheatsheet MCP Plugin',
      placeHolder: 'Choose where to install the bundled MCP App plugin',
    });
    if (!picked) {
      return;
    }
    chosenScope = picked.scope;
  }

  if (chosenScope === 'workspace' && !workspaceRoot) {
    void vscode.window.showWarningMessage(
      'Open a workspace folder first to install a workspace-scoped plugin.'
    );
    return;
  }

  const targetInfo = chosenScope === 'workspace' ? status.workspace : status.global;
  let replaceSymlink = false;
  if (targetInfo?.isSymlink) {
    const confirm = await vscode.window.showWarningMessage(
      `A development symlink already exists at ${targetInfo.targetDir}. Replace it with the bundled copy?`,
      'Replace with Bundled Copy',
      'Keep Symlink'
    );
    if (confirm !== 'Replace with Bundled Copy') {
      return;
    }
    replaceSymlink = true;
  }

  try {
    const trackedLocalWorkspaces = context.globalState.get<string[]>(LOCAL_DEPLOYS_STATE_KEY, []);
    const allOpenWorkspaces = (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath);

    const result = installBundledAntigravityPlugin(context.extensionPath, {
      scope: chosenScope,
      workspaceRoot,
      replaceSymlink,
      cleanupWorkspaceRoots:
        chosenScope === 'global'
          ? [...trackedLocalWorkspaces, ...allOpenWorkspaces]
          : undefined,
    });

    if (result.scope === 'workspace' && workspaceRoot) {
      const updated = Array.from(new Set([...trackedLocalWorkspaces, path.resolve(workspaceRoot)]));
      await context.globalState.update(LOCAL_DEPLOYS_STATE_KEY, updated);
    } else if (result.scope === 'global') {
      await context.globalState.update(LOCAL_DEPLOYS_STATE_KEY, []);
    }

    outputChannel.appendLine(
      `[antigravity-md] Installed Antigravity ${result.scope} plugin (${APP_VERSION.tag}) to ${result.targetDir}`
    );
    if (result.cleanedWorkspaceDirs.length > 0) {
      outputChannel.appendLine(
        `[antigravity-md] Cleaned up ${result.cleanedWorkspaceDirs.length} local workspace deploy(s): ${result.cleanedWorkspaceDirs.join(', ')}`
      );
    }

    const scopeSummary =
      result.scope === 'workspace'
        ? `current workspace (${result.targetDir})`
        : `global Antigravity plugins (${result.targetDir})`;
    const cleanupNote =
      result.cleanedWorkspaceDirs.length > 0
        ? ` Cleaned up ${result.cleanedWorkspaceDirs.length} local workspace deploy${result.cleanedWorkspaceDirs.length === 1 ? '' : 's'}.`
        : '';

    void vscode.window.showInformationMessage(
      `Installed Markdown Cheatsheet MCP plugin (${APP_VERSION.tag}) to ${scopeSummary}.${cleanupNote} Antigravity picks it up live — no restart needed.`
    );
  } catch (err) {
    outputChannel.appendLine(
      `[antigravity-md] Failed to install Antigravity plugin: ${String(err)}`
    );
    void vscode.window.showErrorMessage(
      `Failed to install Antigravity plugin: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

async function runUninstallAntigravityPluginFlow(context: vscode.ExtensionContext): Promise<void> {
  const workspaceRoot = getPrimaryWorkspaceRoot();
  const status = inspectAntigravityPluginStatus(context.extensionPath, { workspaceRoot });

  const installedScopes: Array<vscode.QuickPickItem & { scope: PluginInstallScope }> = [];
  if (status.workspace?.installed || status.workspace?.isSymlink) {
    installedScopes.push({
      label: 'Remove from Current Workspace',
      description: '.agents/plugins/md-cheatsheet',
      scope: 'workspace',
    });
  }
  if (status.global.installed || status.global.isSymlink) {
    installedScopes.push({
      label: 'Remove Global Install',
      description: '~/.gemini/config/plugins/md-cheatsheet',
      scope: 'global',
    });
  }

  if (installedScopes.length === 0) {
    void vscode.window.showInformationMessage(
      'Antigravity Markdown Cheatsheet plugin is not currently installed in this workspace or globally.'
    );
    return;
  }

  let chosenScope = installedScopes[0].scope;
  if (installedScopes.length > 1) {
    const picked = await vscode.window.showQuickPick(installedScopes, {
      title: 'Uninstall Antigravity Markdown Cheatsheet Plugin',
      placeHolder: 'Choose which installation to remove',
    });
    if (!picked) {
      return;
    }
    chosenScope = picked.scope;
  }

  const result = uninstallAntigravityPlugin({ scope: chosenScope, workspaceRoot });
  if (result.removed) {
    if (chosenScope === 'workspace' && workspaceRoot) {
      const tracked = context.globalState.get<string[]>(LOCAL_DEPLOYS_STATE_KEY, []);
      const normalized = path.resolve(workspaceRoot);
      await context.globalState.update(
        LOCAL_DEPLOYS_STATE_KEY,
        tracked.filter((p) => path.resolve(p) !== normalized)
      );
    }
    void vscode.window.showInformationMessage(
      `Removed Antigravity Markdown Cheatsheet plugin from ${result.targetDir}.`
    );
  }
}

async function maybePromptAntigravityPluginInstall(
  context: vscode.ExtensionContext,
  outputChannel: vscode.OutputChannel
): Promise<void> {
  const config = vscode.workspace.getConfiguration('antigravityMd');
  if (!config.get<boolean>('promptAntigravityPluginInstall', true)) {
    return;
  }

  const workspaceRoot = getPrimaryWorkspaceRoot();
  const status = inspectAntigravityPluginStatus(context.extensionPath, { workspaceRoot });

  // If globally installed, automatically clean up any previously tracked local deploys
  // so stale workspace copies never shadow the global plugin.
  if (status.global.installed) {
    const tracked = context.globalState.get<string[]>(LOCAL_DEPLOYS_STATE_KEY, []);
    if (tracked.length > 0) {
      const cleaned = cleanupLocalWorkspaceDeploys(tracked);
      await context.globalState.update(LOCAL_DEPLOYS_STATE_KEY, []);
      if (cleaned.length > 0) {
        outputChannel.appendLine(
          `[antigravity-md] Auto-cleaned ${cleaned.length} local workspace deploy(s) superseded by global install.`
        );
      }
    }
  }

  if (!isAntigravityHostDetected(status.antigravityConfigExists) || !status.needsInstallOrUpdate) {
    return;
  }

  const hasExisting = Boolean(status.workspace?.installed || status.global.installed);
  const promptText = hasExisting
    ? `Update the bundled Markdown Cheatsheet MCP plugin to ${APP_VERSION.tag}?`
    : 'Install the bundled Markdown Cheatsheet MCP plugin for Antigravity? (Choose Workspace to test locally first.)';

  const actions = workspaceRoot
    ? ['Install to Workspace', 'Install Globally', 'Later', "Don't Ask Again"]
    : ['Install Globally', 'Later', "Don't Ask Again"];

  const choice = await vscode.window.showInformationMessage(promptText, ...actions);

  if (choice === 'Install to Workspace') {
    await runInstallAntigravityPluginFlow(context, outputChannel, 'workspace');
  } else if (choice === 'Install Globally') {
    await runInstallAntigravityPluginFlow(context, outputChannel, 'global');
  } else if (choice === "Don't Ask Again") {
    await config.update(
      'promptAntigravityPluginInstall',
      false,
      vscode.ConfigurationTarget.Global
    );
  }
}

async function openCheatsheetView(outputChannel: vscode.OutputChannel): Promise<void> {
  try {
    await vscode.commands.executeCommand(`workbench.view.extension.${VIEW_CONTAINER_ID}`);
    await vscode.commands.executeCommand(`${VIEW_ID}.focus`);
  } catch (err) {
    outputChannel.appendLine(`[antigravity-md] Could not focus cheatsheet view: ${String(err)}`);
    try {
      await vscode.commands.executeCommand(`${VIEW_ID}.focus`);
    } catch {
      void vscode.window.showErrorMessage(
        'Could not open Markdown Cheatsheet. Click the MD Cheatsheet icon in the Activity Bar.'
      );
    }
  }
}

async function saveCssToWorkspace(css: string): Promise<void> {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) {
    void vscode.window.showWarningMessage(
      'Open a workspace folder first to save markdown-eye-friendly.css.'
    );
    return;
  }
  const targetUri = vscode.Uri.joinPath(folder.uri, 'markdown-eye-friendly.css');
  await vscode.workspace.fs.writeFile(targetUri, Buffer.from(css, 'utf8'));
  const doc = await vscode.workspace.openTextDocument(targetUri);
  await vscode.window.showTextDocument(doc, { preview: false });

  const applyChoice = await vscode.window.showInformationMessage(
    'Saved markdown-eye-friendly.css. Add it to workspace markdown.styles?',
    'Enable in Preview'
  );
  if (applyChoice === 'Enable in Preview') {
    const mdConfig = vscode.workspace.getConfiguration('markdown');
    const existing = mdConfig.get<string[]>('styles', []);
    if (!existing.includes('./markdown-eye-friendly.css')) {
      await mdConfig.update(
        'styles',
        [...existing, './markdown-eye-friendly.css'],
        vscode.ConfigurationTarget.Workspace
      );
    }
  }
}

class MarkdownCheatsheetProvider implements vscode.WebviewViewProvider {
  private view: vscode.WebviewView | undefined;
  private lastMarkdownEditor: vscode.TextEditor | undefined;

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly outputChannel: vscode.OutputChannel
  ) {
    if (vscode.window.activeTextEditor) {
      this.lastMarkdownEditor = vscode.window.activeTextEditor;
    }
    this.context.subscriptions.push(
      vscode.window.onDidChangeActiveTextEditor((editor) => {
        if (editor) {
          this.lastMarkdownEditor = editor;
        }
      })
    );
  }

  public get isVisible(): boolean {
    return Boolean(this.view?.visible);
  }

  public getSavedStyleSettings(): StyleSettings {
    const stored = this.context.globalState.get<Partial<StyleSettings>>(STYLE_STATE_KEY);
    if (stored) {
      return sanitizeStyleSettings(stored);
    }
    const presetId = vscode.workspace
      .getConfiguration('antigravityMd')
      .get<StylePresetId>('stylePreset', DEFAULT_STYLE_SETTINGS.preset);
    const preset = STYLE_PRESETS.find((p) => p.id === presetId) ?? STYLE_PRESETS[0];
    return sanitizeStyleSettings({ preset: preset.id, ...preset.settings });
  }

  public async applyAndPersistStyle(settings: StyleSettings): Promise<void> {
    const clean = sanitizeStyleSettings(settings);
    await this.context.globalState.update(STYLE_STATE_KEY, clean);
    this.view?.webview.postMessage({ type: 'initStyle', settings: clean });
  }

  public resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'dist')],
    };

    webviewView.webview.html = this.buildWebviewHtml();

    const messageDisposable = webviewView.webview.onDidReceiveMessage(
      (msg: WebviewIncomingMessage) => {
        void this.handleMessage(msg);
      }
    );

    webviewView.onDidDispose(() => {
      messageDisposable.dispose();
      if (this.view === webviewView) {
        this.view = undefined;
      }
    });
  }

  private async handleMessage(msg: WebviewIncomingMessage): Promise<void> {
    switch (msg.type) {
      case 'ready': {
        const settings = this.getSavedStyleSettings();
        await this.view?.webview.postMessage({ type: 'initStyle', settings });
        break;
      }
      case 'copyText': {
        if (typeof msg.text === 'string') {
          await vscode.env.clipboard.writeText(msg.text);
        }
        break;
      }
      case 'copyCss': {
        if (typeof msg.css === 'string') {
          await vscode.env.clipboard.writeText(msg.css);
          const choice = await vscode.window.showInformationMessage(
            'Eye-friendly Markdown CSS copied to clipboard.',
            'Save to Workspace'
          );
          if (choice === 'Save to Workspace') {
            await saveCssToWorkspace(msg.css);
          }
        }
        break;
      }
      case 'saveStyle': {
        if (msg.settings) {
          const clean = sanitizeStyleSettings(msg.settings);
          await this.context.globalState.update(STYLE_STATE_KEY, clean);
        }
        break;
      }
      case 'openExternal': {
        if (typeof msg.url === 'string' && /^https?:\/\//i.test(msg.url)) {
          await vscode.env.openExternal(vscode.Uri.parse(msg.url));
        }
        break;
      }
      case 'insertItem': {
        await this.insertSnippetIntoEditor(msg.insertTemplate ?? '', msg.placeholder ?? '');
        break;
      }
    }
  }

  private async insertSnippetIntoEditor(
    insertTemplate: string,
    placeholder: string
  ): Promise<void> {
    const editor = vscode.window.activeTextEditor ?? this.lastMarkdownEditor;
    if (!editor || editor.document.isClosed) {
      void vscode.window.showInformationMessage(
        'Focus a Markdown editor first to insert a snippet.'
      );
      return;
    }

    const selection = editor.selection;
    const selectedText = editor.document.getText(selection);

    if (selectedText.length > 0 && insertTemplate.includes('$SEL')) {
      const replacement = insertTemplate.replace(/\$SEL/g, selectedText);
      await editor.edit((editBuilder) => {
        editBuilder.replace(selection, replacement);
      });
    } else if (insertTemplate.includes('$SEL')) {
      const snippetBody = insertTemplate.replace(
        /\$SEL/g,
        `\${1:${escapeSnippetPlaceholder(placeholder)}}`
      );
      await editor.insertSnippet(new vscode.SnippetString(snippetBody), selection);
    } else {
      await editor.insertSnippet(new vscode.SnippetString(insertTemplate), selection);
    }

    await vscode.window.showTextDocument(editor.document, {
      viewColumn: editor.viewColumn,
      preserveFocus: false,
    });
  }

  private buildWebviewHtml(): string {
    const clientBundlePath = path.join(this.context.extensionPath, 'dist', 'webviewClient.js');
    let inlineScript = '';
    try {
      inlineScript = fs.readFileSync(clientBundlePath, 'utf8');
    } catch (err) {
      this.outputChannel.appendLine(
        `[antigravity-md] Failed to read ${clientBundlePath}: ${String(err)}`
      );
    }

    const nonce = crypto.randomBytes(16).toString('base64');
    const csp = [
      "default-src 'none'",
      "style-src 'unsafe-inline'",
      'img-src data:',
      `script-src 'nonce-${nonce}'`,
    ].join('; ');

    return renderCheatsheetDocument({
      title: 'Antigravity Markdown Cheatsheet',
      csp,
      nonce,
      inlineScript,
      canInsert: true,
      insertLabel: 'Insert',
    });
  }
}
