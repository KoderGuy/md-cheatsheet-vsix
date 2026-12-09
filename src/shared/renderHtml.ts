import { CHEATSHEET_CSS } from './cheatsheetStyles';
import { buildCheatsheetBodyHtml } from './cheatsheetApp';

export interface RenderDocumentOptions {
  title?: string;
  /** Optional CSP header value (used by VS Code Webview with per-view nonce). */
  csp?: string;
  /** Optional nonce for inline `<script>` tag. */
  nonce?: string;
  /** Inline JS bundle string to execute at the end of `<body>`. */
  inlineScript: string;
  /** Whether insert button starts visible. */
  canInsert?: boolean;
  /** Label for secondary button ("Insert" in IDE, "Attach" in Antigravity App). */
  insertLabel?: string;
}

export function renderCheatsheetDocument(options: RenderDocumentOptions): string {
  const title = options.title ?? 'Antigravity Markdown Cheatsheet';
  const cspMeta = options.csp
    ? `<meta http-equiv="Content-Security-Policy" content="${options.csp}">`
    : '';
  const nonceAttr = options.nonce ? ` nonce="${options.nonce}"` : '';
  const bodyHtml = buildCheatsheetBodyHtml({
    canInsert: options.canInsert,
    insertLabel: options.insertLabel,
  });

  // Safely escape `</script>` inside inline script payloads
  const safeScript = options.inlineScript.replace(/<\/script>/gi, '<\\/script>');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  ${cspMeta}
  <title>${title}</title>
  <style>${CHEATSHEET_CSS}</style>
</head>
<body>
  ${bodyHtml}
  <script${nonceAttr}>${safeScript}</script>
</body>
</html>`;
}
