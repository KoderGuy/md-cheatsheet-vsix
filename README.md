# Markdown Cheatsheet (`md-cheatsheet-vsix`)

[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)
[![VS Code](https://img.shields.io/badge/VS%20Code-%5E1.85.0-blue.svg)](https://code.visualstudio.com/)
[![Antigravity](https://img.shields.io/badge/Antigravity-IDE%20%2B%20App%20MCP-0f766e.svg)](https://antigravity.google)

An interactive Markdown syntax cheatsheet with live visual previews, instant search, click-to-copy/insert, and an eye-friendly CSS styling engine — packaged as **one minified `.vsix` (~242 KB)** that works natively across **VS Code**, **Antigravity IDE**, and **Antigravity App**.

---

## Highlights

- **Side-by-Side Syntax & Visual Previews** — Headings (`H1`–`H4`), text formatting (`*italic*`, `**bold**`, `***bold italic***`, `~~strike~~`, inline code, `<kbd>`), lists & task checklists, links & offline SVG images, fenced code & diff blocks, horizontal rules, blockquotes & GitHub/Antigravity callouts (`[!NOTE]`, `[!WARNING]`), tables & column alignment, footnotes, collapsible `<details>`, and character escaping.
- **Instant Search & Category Filters** — Press `/` to filter across syntax, labels, and tags, or narrow down via category chips.
- **Click-to-Copy & Smart Insert / Attach**:
  - **VS Code & Antigravity IDE**: Click **Insert** to insert a snippet at your cursor — or **wrap your current selection** (select text + click Bold → `**selected**`). Includes `@cheat` hover help and `/` slash snippet completions (`/cheat`, `/table`, `/callout`, `/task`, `/code`, `/details`).
  - **Antigravity App**: Click **Attach** inside a conversation to attach Markdown syntax context to your next message, or **Copy** from any view.
- **Eye-Friendly CSS Styling Engine (`Aa Style`)**:
  - One-click presets: **Eye-Friendly**, **Host Default**, **Warm Paper**, **Compact**, and **Crisp**.
  - Live controls for **Font Size** (`11px`–`18px`), **Line Height** (`1.25`–`2.00`), **Font Family** (Sans / Serif / Mono), **Layout** (Auto / Split / Stack), **Accent Color**, and **Soft Eye-Care Contrast**.
  - **Copy CSS** exports a standalone light/dark Markdown stylesheet (and in VS Code / Antigravity IDE, offers one-click saving to `markdown-eye-friendly.css` and wiring into workspace `markdown.styles`).
- **Offline-Safe & Accessible** — Native light/dark theme adaptation, CSS Container Queries (zero horizontal scrollbars), Forced Colors mode support, strict CSP, and zero external font or image network calls.

---

## Quick Install (All Three Environments)

1. Build (or grab) the `.vsix` package:
   ```bash
   npm install
   make package
   ```
2. In **VS Code** or **Antigravity IDE**, open the Command Palette (`⌘⇧P` / `Ctrl+Shift+P`), run **`Extensions: Install from VSIX...`**, and select `md-cheatsheet-vsix-v<version>.vsix`.

| Environment | How It Works |
| :--- | :--- |
| **VS Code** | Native **MD Cheatsheet** Activity Bar view, click-to-insert/wrap, `@cheat` hover, `/` snippets, CSS styling engine, **plus** automatic MCP server registration on VS Code 1.99+ (`antigravityMd.mcpProvider`). |
| **Antigravity IDE** | Full native sidebar & editor features, **plus** an opt-in prompt to deploy the bundled MCP App plugin to the **Current Workspace Only** (`.agents/plugins/md-cheatsheet`) for safe local testing or **Globally** (`~/.gemini/config/plugins/md-cheatsheet`). Installing globally automatically cleans up previous local workspace deploys so stale copies never shadow the global install. |
| **Antigravity App** | Picks up the plugin live (no restart) from `.agents/plugins/md-cheatsheet/` (workspace) or `~/.gemini/config/plugins/md-cheatsheet/` (global) — opening **MD Cheatsheet** in the side pane **`+` menu** and left sidebar. |

---

## Commands & Settings

### Commands
- `Antigravity MD: Open Markdown Cheatsheet`
- `Antigravity MD: Copy Eye-Friendly Markdown CSS`
- `Antigravity MD: Install Plugin (Workspace or Global)`
- `Antigravity MD: Uninstall Plugin (Workspace or Global)`

### Settings

| Setting | Default | Description |
| :--- | :--- | :--- |
| `antigravityMd.promptOnMarkdownOpen` | `true` | Prompts at most once per session when opening a Markdown file (with a **Don't Ask Again** option). |
| `antigravityMd.promptAntigravityPluginInstall` | `true` | Offers a one-click prompt to install or update the bundled Antigravity MCP plugin (Workspace or Global) when Antigravity is detected. |
| `antigravityMd.stylePreset` | `"eye-friendly"` | Default preset (`eye-friendly`, `default`, `warm-paper`, `compact`, `high-contrast`). |

---

## Project Architecture

```text
├── src/
│   ├── shared/              # Single source of truth: cheatsheet catalog, CSS styling engine & responsive UI
│   ├── extension.ts         # VS Code & Antigravity IDE extension host + MCP provider + plugin installer
│   ├── webviewClient.ts     # IDE sidebar webview bridge
│   ├── pluginInstaller.ts   # Workspace & global plugin installer with automatic local cleanup
│   ├── mcp/                 # Native Antigravity App MCP server & MCP App client (@modelcontextprotocol/ext-apps)
│   └── generated/version.ts # Auto-generated from .semver.state on build
├── plugin/                  # Antigravity App plugin manifest, skill, logo, and MCP config
├── scripts/                 # esbuild minifying bundler, version sync, and VSIX packager
├── tools/semver/            # Tamper-evident SemVer + auto-build counter (SHA-256 + git HEAD monotonicity)
└── Makefile                 # Unified build, package, and SemVer commands
```

---

## Development & Automated Versioning

This repo uses `tools/semver/` (`vMAJOR.MINOR.PATCH_BBBB`) with tamper-evident SHA-256 checksums and git `HEAD` monotonicity verification. Never edit `.semver.state` manually.

```bash
npm install
npm run typecheck    # Syncs version files and runs TypeScript type checking
make build           # Auto-increments build (+1) and builds minified IDE + plugin bundles
make package         # Auto-increments build (+1) and packages unified .vsix
make release-check   # Dry-run: verifies existing .vsix matches .semver.state (never builds or bumps)
make release         # Tags & publishes the existing matching .vsix (never builds or bumps)
make test-semver     # Runs the standalone SemVer test suite
make version         # Prints current version tag (e.g. v2.1.0_0004)
make version-verify  # Verifies .semver.state integrity and monotonicity
make bump-patch      # Bumps PATCH, resets build to 0000, syncs manifests
make bump-minor      # Bumps MINOR, resets patch & build to 0000, syncs manifests
make bump-major      # Bumps MAJOR, resets minor, patch & build to 0000, syncs manifests
```

---

## License

[MIT](LICENSE) © 2026 Richard Chong
