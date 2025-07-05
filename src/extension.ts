import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

// Create a dedicated output channel for debugging
let outputChannel: vscode.OutputChannel;

export function activate(context: vscode.ExtensionContext) {
  // Create output channel for debugging
  outputChannel = vscode.window.createOutputChannel('Cursor MD Extension');
  outputChannel.appendLine('[cursor-md-ext] ✅ Extension activated');
  outputChannel.show(); // Show the output channel immediately for debugging
  console.log('[cursor-md-ext] ✅ Extension activated');

  // Register Webview Panel Provider
  const provider = new MarkdownCheatsheetProvider(context.extensionPath);
  try {
    const disposable = vscode.window.registerWebviewViewProvider('cheatsheetView', provider);
    context.subscriptions.push(disposable); // CRITICAL: Add to subscriptions for proper cleanup
    outputChannel.appendLine('[cursor-md-ext] ✅ Registered WebviewViewProvider');
    console.log('[cursor-md-ext] ✅ Registered WebviewViewProvider');
  } catch (err) {
    // Log registration errors for troubleshooting
    const errorMsg = `[cursor-md-ext] ❌ Failed to register WebviewViewProvider: ${err}`;
    outputChannel.appendLine(errorMsg);
    console.error(errorMsg, err);
    vscode.window.showErrorMessage('Failed to register Markdown Cheatsheet provider');
  }

  // Listen for active editor changes to prompt user for cheatsheet
  vscode.window.onDidChangeActiveTextEditor(editor => {
    if (!editor || !editor.document) return; // Defensive: no editor or document
    const fileName = editor.document.fileName;
    const languageId = editor.document.languageId;
    // Support .md, .mdc, and markdown languageId
    if (
      languageId === 'markdown' ||
      fileName.endsWith('.md') ||
      fileName.endsWith('.mdc')
    ) {
      // Show a toast notification (not a dialog) to ask if user wants the cheatsheet
      vscode.window.showInformationMessage(
        'Would you like to open the Markdown Cheatsheet sidebar?',
        'Open Cheatsheet',
        'Dismiss'
      ).then(selection => {
        if (selection === 'Open Cheatsheet') {
          // Try multiple approaches to open the cheatsheet view
          outputChannel.appendLine('[cursor-md-ext] 🔄 Attempting to open cheatsheet view...');
          console.log('[cursor-md-ext] 🔄 Attempting to open cheatsheet view...');
          
          // First, try to reveal the view container
          vscode.commands.executeCommand('workbench.view.extension.markdownHelper').then(
            () => {
              outputChannel.appendLine('[cursor-md-ext] ✅ View container revealed');
              console.log('[cursor-md-ext] ✅ View container revealed');
              // Then try to focus the specific view
              return vscode.commands.executeCommand('cheatsheetView.focus');
            },
            err => {
              const errorMsg = `[cursor-md-ext] ❌ Failed to reveal view container: ${err}`;
              outputChannel.appendLine(errorMsg);
              console.error(errorMsg, err);
              // Fallback: try direct view focus
              return vscode.commands.executeCommand('cheatsheetView.focus');
            }
          ).then(
            () => {
              outputChannel.appendLine('[cursor-md-ext] ✅ Cheatsheet view focused successfully');
              console.log('[cursor-md-ext] ✅ Cheatsheet view focused successfully');
            },
            err => {
              const errorMsg = `[cursor-md-ext] ❌ All attempts to open cheatsheet view failed: ${err}`;
              outputChannel.appendLine(errorMsg);
              console.error(errorMsg, err);
              // Show user-friendly error message
              vscode.window.showErrorMessage('Failed to open Markdown Cheatsheet. Please try clicking the MD Cheatsheet icon in the activity bar.');
            }
          );
        }
      });
    }
  });

  // Prompt on initial activation if a markdown or .mdc file is already open
  const activeEditor = vscode.window.activeTextEditor;
  if (activeEditor && activeEditor.document) {
    const fileName = activeEditor.document.fileName;
    const languageId = activeEditor.document.languageId;
    if (
      languageId === 'markdown' ||
      fileName.endsWith('.md') ||
      fileName.endsWith('.mdc')
    ) {
      vscode.window.showInformationMessage(
        'Would you like to open the Markdown Cheatsheet sidebar?',
        'Open Cheatsheet',
        'Dismiss'
      ).then(selection => {
        if (selection === 'Open Cheatsheet') {
          outputChannel.appendLine('[cursor-md-ext] 🔄 Attempting to open cheatsheet view (initial activation)...');
          console.log('[cursor-md-ext] 🔄 Attempting to open cheatsheet view (initial activation)...');
          
          vscode.commands.executeCommand('workbench.view.extension.markdownHelper').then(
            () => {
              outputChannel.appendLine('[cursor-md-ext] ✅ View container revealed (initial)');
              console.log('[cursor-md-ext] ✅ View container revealed (initial)');
              return vscode.commands.executeCommand('cheatsheetView.focus');
            },
            err => {
              const errorMsg = `[cursor-md-ext] ❌ Failed to reveal view container (initial): ${err}`;
              outputChannel.appendLine(errorMsg);
              console.error(errorMsg, err);
              return vscode.commands.executeCommand('cheatsheetView.focus');
            }
          ).then(
            () => {
              outputChannel.appendLine('[cursor-md-ext] ✅ Cheatsheet view focused successfully (initial)');
              console.log('[cursor-md-ext] ✅ Cheatsheet view focused successfully (initial)');
            },
            err => {
              const errorMsg = `[cursor-md-ext] ❌ All attempts to open cheatsheet view failed (initial): ${err}`;
              outputChannel.appendLine(errorMsg);
              console.error(errorMsg, err);
              vscode.window.showErrorMessage('Failed to open Markdown Cheatsheet. Please try clicking the MD Cheatsheet icon in the activity bar.');
            }
          );
        }
      });
    }
  }

  // Hover Provider
  context.subscriptions.push(
    vscode.languages.registerHoverProvider(['markdown'], {
      provideHover(document, position) {
        const wordRange = document.getWordRangeAtPosition(position);
        const word = document.getText(wordRange);
        if (word === '@cheat') {
          const contents = new vscode.MarkdownString();
          contents.appendMarkdown('**Markdown Cheatsheet**\n');
          contents.appendMarkdown('- `#` Headings\n');
          contents.appendMarkdown('- `**bold**`, `*italic*`\n');
          contents.appendMarkdown('- `- list`, `1. list`\n');
          contents.appendMarkdown('- `[link](url)`, `![img](url)`\n');
          contents.appendMarkdown('- `> quote`, `~~strike~~`\n');
          contents.isTrusted = false;
          return new vscode.Hover(contents, wordRange);
        }
      }
    })
  );

  // Snippet Completion
  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(['markdown'], {
      provideCompletionItems() {
        const item = new vscode.CompletionItem('/cheat', vscode.CompletionItemKind.Snippet);
        item.insertText = new vscode.SnippetString(`# Markdown Cheatsheet\n- **bold**\n- *italic*\n- etc...`);
        item.detail = 'Insert Markdown Cheatsheet snippet';
        return [item];
      }
    }, '/')
  );
}

class MarkdownCheatsheetProvider implements vscode.WebviewViewProvider {
  private readonly extensionPath: string;

  constructor(extensionPath: string) {
    this.extensionPath = extensionPath;
    outputChannel.appendLine(`[cursor-md-ext] 🏗️ MarkdownCheatsheetProvider created with path: ${extensionPath}`);
  }

  resolveWebviewView(webviewView: vscode.WebviewView, context: vscode.WebviewViewResolveContext, token: vscode.CancellationToken) {
    outputChannel.appendLine("[cursor-md-ext] 🔄 Resolving webview view...");
    outputChannel.appendLine(`[cursor-md-ext] 📋 Context: ${JSON.stringify(context)}`);
    outputChannel.appendLine(`[cursor-md-ext] 🎯 Extension path: ${this.extensionPath}`);
    console.log("[cursor-md-ext] 🔄 Resolving webview view...");
    
    try {
      // Configure webview options with proper resource roots
      webviewView.webview.options = {
        enableScripts: false,
        localResourceRoots: [
          vscode.Uri.file(path.join(this.extensionPath, 'res')),
          vscode.Uri.file(this.extensionPath)
        ]
      };
      outputChannel.appendLine("[cursor-md-ext] ✅ Webview options configured");

      // Set webview HTML content
      this.setWebviewContent(webviewView);
      
      outputChannel.appendLine("[cursor-md-ext] ✅ Webview view resolved successfully");
      console.log("[cursor-md-ext] ✅ Webview view resolved successfully");
    } catch (error) {
      const errorMsg = `[cursor-md-ext] ❌ Error in resolveWebviewView: ${error}`;
      outputChannel.appendLine(errorMsg);
      console.error(errorMsg);
      throw error;
    }
  }

  private setWebviewContent(webviewView: vscode.WebviewView) {
    outputChannel.appendLine("[cursor-md-ext] 🔄 Setting webview content...");
    console.log("[cursor-md-ext] 🔄 Setting webview content...");
    
    const htmlPath = path.join(this.extensionPath, 'res', 'cheatsheet.html');
    outputChannel.appendLine(`[cursor-md-ext] 📁 Loading cheatsheet from: ${htmlPath}`);
    console.log("[cursor-md-ext] Loading cheatsheet from:", htmlPath);

    if (!fs.existsSync(htmlPath)) {
      const errorMsg = `[cursor-md-ext] ❌ cheatsheet.html NOT FOUND at ${htmlPath}`;
      outputChannel.appendLine(errorMsg);
      console.error(errorMsg);
      webviewView.webview.html = this.getErrorHtml('cheatsheet.html not found');
      return;
    }

    try {
      const html = fs.readFileSync(htmlPath, 'utf8');
      outputChannel.appendLine(`[cursor-md-ext] 📄 HTML file read successfully, length: ${html.length} characters`);
      
      // Process any resource URIs if needed
      const processedHtml = this.processResourcePaths(html, webviewView.webview);
      outputChannel.appendLine(`[cursor-md-ext] 🔄 HTML processed, final length: ${processedHtml.length} characters`);
      
      webviewView.webview.html = processedHtml;
      outputChannel.appendLine("[cursor-md-ext] ✅ Cheatsheet HTML loaded and set successfully");
      console.log("[cursor-md-ext] ✅ Cheatsheet HTML loaded successfully");
    } catch (error) {
      const errorMsg = `[cursor-md-ext] ❌ Error loading cheatsheet.html: ${error}`;
      outputChannel.appendLine(errorMsg);
      console.error(errorMsg);
      webviewView.webview.html = this.getErrorHtml(`Error loading cheatsheet: ${error}`);
    }
  }

  private processResourcePaths(html: string, webview: vscode.Webview): string {
    // Convert any local resource paths to proper webview URIs
    // This handles cases like: src="res/icon.svg" or src="./res/icon.svg"
    
    // Replace relative paths to res/ directory
    html = html.replace(/src=["']\.?\/res\//g, (match) => {
      const resourcePath = path.join(this.extensionPath, 'res');
      const resourceUri = vscode.Uri.file(resourcePath);
      const webviewUri = webview.asWebviewUri(resourceUri);
      outputChannel.appendLine(`[cursor-md-ext] 🔧 Converting resource path: ${match} -> ${webviewUri}/`);
      return `src="${webviewUri}/`;
    });

    // Replace direct res/ paths
    html = html.replace(/src=["']res\//g, (match) => {
      const resourcePath = path.join(this.extensionPath, 'res');
      const resourceUri = vscode.Uri.file(resourcePath);
      const webviewUri = webview.asWebviewUri(resourceUri);
      outputChannel.appendLine(`[cursor-md-ext] 🔧 Converting resource path: ${match} -> ${webviewUri}/`);
      return `src="${webviewUri}/`;
    });

    // Log the processed HTML for debugging
    outputChannel.appendLine("[cursor-md-ext] 🔧 Processed HTML resource paths");
    console.log("[cursor-md-ext] 🔧 Processed HTML resource paths");
    
    return html;
  }

  private getWebviewHtml(content: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Markdown Cheatsheet</title>
    <style>
        body { margin: 0; padding: 8px; font-family: var(--vscode-font-family); }
    </style>
</head>
<body>
    ${content}
</body>
</html>`;
  }

  private getErrorHtml(message: string): string {
    outputChannel.appendLine(`[cursor-md-ext] 🚨 Generating error HTML: ${message}`);
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Error</title>
    <style>
        body { 
            margin: 0; 
            padding: 12px; 
            font-family: var(--vscode-font-family); 
            background-color: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
        }
        h3 {
            color: var(--vscode-errorForeground);
            margin-top: 0;
        }
        .debug-info {
            margin-top: 20px;
            padding: 10px;
            background-color: var(--vscode-textCodeBlock-background);
            border-radius: 4px;
            font-family: monospace;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <h3>❌ ${message}</h3>
    <div class="debug-info">
        <strong>Debug Info:</strong><br/>
        Extension Path: ${this.extensionPath}<br/>
        Expected HTML Path: ${path.join(this.extensionPath, 'res', 'cheatsheet.html')}<br/>
        Time: ${new Date().toISOString()}
    </div>
</body>
</html>`;
  }
}