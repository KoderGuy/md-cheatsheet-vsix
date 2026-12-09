export const CHEATSHEET_CSS = `
:root {
  color-scheme: light dark;

  /* Base light/dark tokens with fallbacks for older browsers and dual host support
     (Antigravity App MCP host vars -> VS Code webview vars -> sensible defaults) */
  --surface-bg-light: #f8fafc;
  --surface-bg-dark: #181a1f;
  --card-bg-light: #ffffff;
  --card-bg-dark: #21252c;
  --code-bg-light: #f1f5f9;
  --code-bg-dark: #14171d;
  --preview-bg-light: #f9fafb;
  --preview-bg-dark: #262b34;
  --fg-light: #1e293b;
  --fg-dark: #e2e8f0;
  --muted-light: #475569;
  --muted-dark: #94a3b8;
  --border-light: #cbd5e1;
  --border-dark: #333a47;

  --surface-bg: var(--color-background-primary, var(--vscode-sideBar-background, var(--surface-bg-light)));
  --card-bg: var(--color-background-secondary, var(--vscode-editor-background, var(--card-bg-light)));
  --code-bg: var(--color-background-tertiary, var(--vscode-textCodeBlock-background, var(--code-bg-light)));
  --preview-bg: var(--color-background-secondary, var(--vscode-editorWidget-background, var(--preview-bg-light)));
  --fg: var(--color-text-primary, var(--vscode-foreground, var(--fg-light)));
  --muted: var(--color-text-secondary, var(--vscode-descriptionForeground, var(--muted-light)));
  --border: var(--color-border-primary, var(--vscode-panel-border, var(--border-light)));

  --accent-light: #2563eb;
  --accent-dark: #7dd3fc;
  --accent: var(--vscode-textLink-foreground, var(--accent-light));

  --user-font-size: 14px;
  --user-line-height: 1.65;
  --user-font-family: var(--font-sans, var(--vscode-font-family, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif));
  --mono-font: var(--vscode-editor-font-family, ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace);
  --card-pad: 0.75rem;
  --item-gap: 0.6rem;
  --radius: 8px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --surface-bg: var(--color-background-primary, var(--vscode-sideBar-background, var(--surface-bg-dark)));
    --card-bg: var(--color-background-secondary, var(--vscode-editor-background, var(--card-bg-dark)));
    --code-bg: var(--color-background-tertiary, var(--vscode-textCodeBlock-background, var(--code-bg-dark)));
    --preview-bg: var(--color-background-secondary, var(--vscode-editorWidget-background, var(--preview-bg-dark)));
    --fg: var(--color-text-primary, var(--vscode-foreground, var(--fg-dark)));
    --muted: var(--color-text-secondary, var(--vscode-descriptionForeground, var(--muted-dark)));
    --border: var(--color-border-primary, var(--vscode-panel-border, var(--border-dark)));
    --accent: var(--vscode-textLink-foreground, var(--accent-dark));
  }
}

/* Explicit theme classes set by VS Code / Antigravity host */
html[data-theme="dark"],
body.vscode-dark,
body.vscode-high-contrast {
  color-scheme: dark;
  --accent: var(--accent-dark);
}

html[data-theme="light"],
body.vscode-light,
body.vscode-high-contrast-light {
  color-scheme: light;
  --accent: var(--accent-light);
}

/* Eye-friendly & custom preset surface overrides */
html[data-soft-contrast="true"] {
  --surface-bg: light-dark(#f6f8fa, #1a1d24);
  --card-bg: light-dark(#fcfdff, #22262f);
  --preview-bg: light-dark(#f8fafc, #272c37);
  --code-bg: light-dark(#eef2f7, #161920);
  --fg: light-dark(#283241, #d8dee9);
  --muted: light-dark(#526074, #9aa5b8);
  --border: light-dark(#d8e0ea, #343b4a);
}

html[data-preset="warm-paper"] {
  --surface-bg: light-dark(#f6f1e7, #1e1b17);
  --card-bg: light-dark(#fbf8f1, #27231e);
  --preview-bg: light-dark(#f8f3e9, #2d2822);
  --code-bg: light-dark(#efe7d8, #191612);
  --fg: light-dark(#332b22, #e6dfd3);
  --muted: light-dark(#645749, #aba08e);
  --border: light-dark(#dfd4c0, #3e372e);
}

html[data-preset="compact"] {
  --card-pad: 0.55rem;
  --item-gap: 0.45rem;
  --radius: 6px;
}

html[data-preset="high-contrast"] {
  --border: light-dark(#475569, #94a3b8);
  --fg: light-dark(#0f172a, #ffffff);
  --muted: light-dark(#334155, #cbd5e1);
}

html[data-accent-custom="true"] {
  --accent: light-dark(var(--accent-light), var(--accent-dark));
}

*, *::before, *::after {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: var(--surface-bg);
  color: var(--fg);
  font-family: var(--user-font-family);
  font-size: var(--user-font-size);
  line-height: var(--user-line-height);
  accent-color: var(--accent);
}

.cheatsheet-root {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  width: 100%;
}

/* Sticky toolbar */
.toolbar {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--surface-bg);
  border-bottom: 1px solid var(--border);
  padding: 0.6rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.toolbar-row {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.search-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
}

.search-input {
  width: 100%;
  padding: 0.42rem 1.8rem 0.42rem 0.65rem;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--card-bg);
  color: var(--fg);
  font-family: inherit;
  font-size: 0.88rem;
  outline: none;
}

.search-input:focus-visible {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--accent) 28%, transparent);
}

.search-clear {
  position: absolute;
  right: 0.3rem;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  padding: 0.15rem 0.35rem;
  border-radius: 4px;
  font-size: 0.85rem;
  line-height: 1;
}

.search-clear:hover {
  color: var(--fg);
  background: var(--code-bg);
}

.search-clear[hidden] {
  display: none;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.4rem 0.6rem;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--card-bg);
  color: var(--fg);
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.icon-btn:hover {
  border-color: var(--accent);
}

.icon-btn[aria-expanded="true"] {
  border-color: var(--accent);
  background: color-mix(in oklab, var(--accent) 14%, var(--card-bg));
}

.icon-btn:focus-visible,
.chip:focus-visible,
.mini-btn:focus-visible,
.swatch-btn:focus-visible,
.seg-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

/* Category chips */
.chips {
  display: flex;
  flex-wrap: nowrap;
  gap: 0.35rem;
  overflow-x: auto;
  padding-bottom: 0.15rem;
  scrollbar-width: thin;
}

.chip {
  flex: 0 0 auto;
  padding: 0.22rem 0.55rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--card-bg);
  color: var(--muted);
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
}

.chip:hover {
  color: var(--fg);
  border-color: var(--accent);
}

.chip[aria-pressed="true"] {
  background: color-mix(in oklab, var(--accent) 16%, var(--card-bg));
  border-color: var(--accent);
  color: var(--fg);
  font-weight: 600;
}

/* Style Engine Drawer */
.style-drawer {
  border-top: 1px solid var(--border);
  padding-top: 0.6rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.style-drawer[hidden] {
  display: none;
}

.style-section-label {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted);
  margin-bottom: 0.25rem;
}

.preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.style-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 0.55rem 0.75rem;
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.control-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  color: var(--muted);
}

.control-val {
  font-family: var(--mono-font);
  color: var(--fg);
  font-size: 0.75rem;
}

.control-group input[type="range"] {
  width: 100%;
  margin: 0;
  cursor: pointer;
}

.seg-row {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: 6px;
  overflow: hidden;
  background: var(--card-bg);
}

.seg-btn {
  flex: 1;
  border: none;
  border-right: 1px solid var(--border);
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  font-size: 0.76rem;
  padding: 0.26rem 0.45rem;
  cursor: pointer;
}

.seg-btn:last-child {
  border-right: none;
}

.seg-btn[aria-pressed="true"] {
  background: color-mix(in oklab, var(--accent) 18%, var(--card-bg));
  color: var(--fg);
  font-weight: 600;
}

.swatch-row {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
}

.swatch-btn {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  border: 2px solid var(--border);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0;
}

.swatch-btn[aria-pressed="true"] {
  border-color: var(--fg);
  transform: scale(1.08);
}

.style-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding-top: 0.25rem;
  border-top: 1px dashed var(--border);
}

.checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.8rem;
  color: var(--fg);
  cursor: pointer;
}

.style-actions {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

/* Main cards area */
.cards-wrap {
  padding: 0.75rem;
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.8rem;
  align-items: start;
}

@container (min-width: 740px) {
  .cards-wrap {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.card {
  container-type: inline-size;
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-left: 3px solid var(--accent);
  border-radius: var(--radius);
  padding: var(--card-pad);
}

.card[hidden] {
  display: none;
}

.card-title {
  margin: 0 0 0.6rem 0;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--accent);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-count {
  font-size: 0.72rem;
  font-weight: 500;
  color: var(--muted);
}

.item {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.5rem 0;
  border-top: 1px solid color-mix(in oklab, var(--border) 60%, transparent);
}

.item:first-of-type {
  border-top: none;
  padding-top: 0;
}

.item:last-of-type {
  padding-bottom: 0;
}

.item[hidden] {
  display: none;
}

.item-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
}

.item-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--muted);
}

.item-actions {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.mini-btn {
  border: 1px solid var(--border);
  background: var(--surface-bg);
  color: var(--fg);
  border-radius: 5px;
  padding: 0.14rem 0.45rem;
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 500;
  cursor: pointer;
}

.mini-btn:hover {
  border-color: var(--accent);
}

.mini-btn.primary {
  border-color: color-mix(in oklab, var(--accent) 55%, var(--border));
}

.item-body {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--item-gap);
  align-items: stretch;
}

@container (min-width: 340px) {
  html[data-layout="auto"] .item:not(.prefer-vertical) .item-body {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
}

html[data-layout="side-by-side"] .item .item-body {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}

html[data-layout="stacked"] .item .item-body {
  grid-template-columns: 1fr;
}

.syntax-box {
  background: var(--code-bg);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.45rem 0.55rem;
  font-family: var(--mono-font);
  font-size: 0.82em;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 0;
  cursor: pointer;
  color: var(--fg);
}

.syntax-box:hover {
  border-color: var(--accent);
}

.preview-box {
  background: var(--preview-bg);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.45rem 0.6rem;
  color: var(--fg);
  overflow-x: auto;
  min-width: 0;
}

/* Rendered Markdown preview typography */
.preview-box .md-h1 { font-size: 1.45em; font-weight: 700; margin: 0; line-height: 1.25; border-bottom: 1px solid var(--border); padding-bottom: 0.15em; }
.preview-box .md-h2 { font-size: 1.25em; font-weight: 700; margin: 0; line-height: 1.25; border-bottom: 1px solid var(--border); padding-bottom: 0.12em; }
.preview-box .md-h3 { font-size: 1.1em; font-weight: 600; margin: 0; line-height: 1.3; }
.preview-box .md-h4 { font-size: 0.98em; font-weight: 600; margin: 0; line-height: 1.3; color: var(--muted); }
.preview-box .md-inline-code { background: var(--code-bg); border: 1px solid var(--border); border-radius: 4px; padding: 0.08em 0.35em; font-family: var(--mono-font); font-size: 0.86em; }
.preview-box .md-kbd { display: inline-block; padding: 0.05em 0.38em; font-family: var(--mono-font); font-size: 0.82em; border: 1px solid var(--border); border-bottom-width: 2px; border-radius: 4px; background: var(--card-bg); }
.preview-box .md-list { margin: 0; padding-left: 1.25em; }
.preview-box .md-tasks { list-style: none; margin: 0; padding: 0; }
.preview-box .md-tasks li { display: flex; align-items: center; gap: 0.4rem; }
.preview-box .md-link { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
.preview-box .md-img { display: block; max-width: 100%; height: auto; border-radius: 6px; margin: 0 auto; }
.preview-box .md-pre { margin: 0; padding: 0.45rem 0.55rem; background: var(--code-bg); border-radius: 5px; font-family: var(--mono-font); font-size: 0.82em; overflow-x: auto; }
.preview-box .md-diff .diff-del { color: light-dark(#b91c1c, #fca5a5); }
.preview-box .md-diff .diff-add { color: light-dark(#15803d, #86efac); }
.preview-box .md-hr { border: 0; border-top: 1px solid var(--border); margin: 0.55rem 0; }
.preview-box .md-quote { margin: 0; padding: 0.25rem 0.65rem; border-left: 3px solid var(--accent); color: var(--muted); font-style: italic; }
.preview-box .md-quote .md-quote { margin-top: 0.3rem; }
.preview-box .md-callout { padding: 0.4rem 0.6rem; border-left: 3px solid var(--accent); border-radius: 0 5px 5px 0; background: var(--code-bg); font-size: 0.9em; }
.preview-box .md-callout-title { font-weight: 700; margin-bottom: 0.15rem; color: var(--accent); }
.preview-box .md-callout-warn { border-left-color: light-dark(#b45309, #fbbf24); }
.preview-box .md-callout-warn .md-callout-title { color: light-dark(#b45309, #fbbf24); }
.preview-box .md-table { width: 100%; border-collapse: collapse; font-size: 0.88em; }
.preview-box .md-table th, .preview-box .md-table td { border: 1px solid var(--border); padding: 0.25rem 0.45rem; }
.preview-box .md-table th { background: var(--code-bg); font-weight: 600; }
.preview-box .md-fn { color: var(--accent); font-weight: 600; }
.preview-box .md-fn-note { margin-top: 0.35rem; padding-top: 0.25rem; border-top: 1px dashed var(--border); font-size: 0.8em; color: var(--muted); }
.preview-box .md-details summary { cursor: pointer; font-weight: 600; }
.preview-box .md-details p { margin: 0.3rem 0 0 0; color: var(--muted); }

.empty-state {
  text-align: center;
  padding: 2rem 1rem;
  color: var(--muted);
  font-size: 0.9rem;
}

.empty-state[hidden] {
  display: none;
}

.status-bar {
  margin-top: auto;
  padding: 0.4rem 0.75rem;
  border-top: 1px solid var(--border);
  font-size: 0.75rem;
  color: var(--muted);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.toast {
  position: fixed;
  bottom: 0.9rem;
  right: 0.9rem;
  padding: 0.45rem 0.75rem;
  border-radius: 6px;
  background: var(--card-bg);
  color: var(--fg);
  border: 1px solid var(--accent);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
  font-size: 0.8rem;
  font-weight: 600;
  opacity: 0;
  pointer-events: none;
  transform: translateY(6px);
  transition: opacity 140ms ease, transform 140ms ease;
  z-index: 30;
}

.toast.visible {
  opacity: 1;
  transform: translateY(0);
}

@media (forced-colors: active) {
  .card, .syntax-box, .preview-box, .icon-btn, .chip, .mini-btn, .search-input, .toast {
    border: 1px solid CanvasText;
  }
  .card {
    border-left: 3px solid Highlight;
  }
  .chip[aria-pressed="true"], .seg-btn[aria-pressed="true"] {
    outline: 2px solid Highlight;
  }
}
`;
