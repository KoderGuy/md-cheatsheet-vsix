# Antigravity Markdown Cheatsheet

An interactive Markdown syntax cheatsheet with live visual previews, instant search, click-to-copy/insert, and an eye-friendly CSS styling engine — packaged as **one all-in-one `.vsix`** that sets up **VS Code**, **Antigravity IDE**, and **Antigravity App**.

## Features

- **Side-by-side Syntax & Visual Previews**: Covers Headings, Text Formatting (`**bold**`, `*italic*`, `~~strike~~`, `` `code` ``, `<kbd>`), Lists & Task Checklists, Links & Offline SVG Images, Fenced Code & Diff Blocks, Horizontal Rules, Blockquotes & GFM Callouts (`> [!NOTE]`, `> [!WARNING]`), Tables & Column Alignment, Footnotes, Collapsible `<details>`, and Escaping.
- **Instant Search & Category Chips**: Press `/` to jump straight to search or filter by category.
- **Click-to-Copy & Click-to-Insert / Attach**:
  - **VS Code & Antigravity IDE**: Click **Insert** to insert snippets at your cursor — or **wrap your current selection** (e.g., highlight text and click Bold to wrap it in `**...**`). Includes fixed `@cheat` hover help and `/` slash snippet completions (`/cheat`, `/table`, `/callout`, `/task`, `/code`, `/details`).
  - **Antigravity App**: Click **Attach** inside a conversation to attach Markdown syntax context to your next message, or **Copy** from any view (side pane `+` menu or global sidebar).
- **Eye-Friendly CSS Styling Engine**:
  - One-click presets: **Eye-Friendly**, **Host Default**, **Warm Paper**, **Compact**, and **Crisp**.
  - Fine-tune **Font Size**, **Line Height**, **Font Family** (Sans / Serif / Mono), **Layout** (Auto / Split / Stack), **Accent Color**, and **Soft Eye-Care Contrast**.
  - **Copy CSS** (and in VS Code / Antigravity IDE, **Save to Workspace** & wire up `markdown.styles`) to give your own Markdown previews the exact same eye-friendly styling.
- **Adaptive & Offline-Safe**: Native light/dark theme support, CSS Container Queries (no horizontal scrollbars), Forced Colors accessibility, strict CSP, and zero external font/image network calls.

---

## One `.vsix` for All Three Environments

Install `antigravity-md-cheatsheet-v<semver>_<build>.vsix` via **Extensions → `...` → Install from VSIX...**:

| Environment | What You Get |
| :--- | :--- |
| **VS Code** | Native **MD Cheatsheet** Activity Bar view, click-to-insert/wrap, `@cheat` hover, `/` snippets, CSS styling engine, **plus** automatic MCP server registration on VS Code 1.99+ (`antigravityMd.mcpProvider`). |
| **Antigravity IDE** | Native **MD Cheatsheet** Activity Bar view, click-to-insert/wrap, `@cheat` hover, `/` snippets, CSS styling engine, **plus** a prompt to install the bundled MCP App plugin to the **Current Workspace Only** (`.agents/plugins/md-cheatsheet`) for local testing or **Globally** (`~/.gemini/config/plugins/md-cheatsheet`). Installing globally automatically cleans up any previous local workspace deploys so they never shadow the global install. |
| **Antigravity App** | Automatically picks up the plugin live (no restart) from either the active workspace's `.agents/plugins/md-cheatsheet/` or global `~/.gemini/config/plugins/md-cheatsheet/` — opening **MD Cheatsheet** in the side pane **`+` menu** and left sidebar. |

### Commands

- `Antigravity MD: Open Markdown Cheatsheet`
- `Antigravity MD: Copy Eye-Friendly Markdown CSS`
- `Antigravity MD: Install Plugin (Workspace or Global)`
- `Antigravity MD: Uninstall Plugin (Workspace or Global)`

### Settings

| Setting | Default | Description |
| :--- | :--- | :--- |
| `antigravityMd.promptOnMarkdownOpen` | `true` | Prompts at most once per session when opening a Markdown file (with a **Don't Ask Again** option). |
| `antigravityMd.promptAntigravityPluginInstall` | `true` | Offers a one-click prompt to install or update the bundled Antigravity App MCP plugin when `~/.gemini/config` is detected. |
| `antigravityMd.stylePreset` | `"eye-friendly"` | Default visual preset (`eye-friendly`, `default`, `warm-paper`, `compact`, `high-contrast`). |

---

## Versioning & Automated Build Tracking

This repository uses the tamper-evident `tools/semver/` automation (`vMAJOR.MINOR.PATCH_BBBB`, starting at `v2.1.0_0000`). Do **not** edit `.semver.state` manually — it is protected by a SHA-256 checksum, high-water mark, and git `HEAD` monotonicity check.

- **Every build automatically increments the build counter (+1)** and syncs `package.json`, `plugin/plugin.json`, `src/generated/version.ts`, and the `.vsix` output filename:
  ```bash
  make build          # or: npm run build
  make package        # or: npm run package:vsix -> antigravity-md-cheatsheet-v2.1.0_0001.vsix
  ```
- **Manual monotonic SemVer bumps** (resets build counter to `0000` and syncs manifests):
  ```bash
  make bump-patch     # or: npm run version:bump:patch
  make bump-minor     # or: npm run version:bump:minor
  make bump-major     # or: npm run version:bump:major
  ```
- **Inspect / verify**:
  ```bash
  make version        # prints v2.1.0_0000
  make version-verify # checks SHA-256 + monotonicity
  make test-semver    # runs standalone semver test suite
  ```

---

## Build & Package From Source

```bash
npm install
npm run typecheck
npm run build
npm run package:vsix
```

This produces `antigravity-md-cheatsheet-2.0.0.vsix` containing:
- `dist/extension.js` & `dist/webviewClient.js` (VS Code & Antigravity IDE extension)
- `plugin/` including `plugin/dist/mcp-server.cjs` & `plugin/dist/app.html` (bundled MCP server & Antigravity App MCP App plugin)
- `res/icon.svg` (monochrome Activity Bar icon)

*(For local plugin development without a `.vsix`, you can also run `npm run build:plugin` and symlink `plugin/` to `~/.gemini/config/plugins/md-cheatsheet`.)*
