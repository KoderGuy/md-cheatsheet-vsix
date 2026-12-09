# Markdown Cheatsheet — Antigravity Plugin

Native Antigravity plugin providing an interactive Markdown syntax cheatsheet and eye-friendly CSS styling engine as an MCP App.

## Features

- Opens from the Antigravity **side pane (`+` menu)**, **left sidebar**, or inline in chat.
- Live visual preview alongside every Markdown syntax snippet (headings, text formatting, task lists, tables & alignment, GFM callouts, code/diff blocks, footnotes, collapsible `<details>`, and escaping).
- Instant search (`/`), category filter chips, one-click copy, and **Attach** to conversation context.
- Built-in **Style Engine** with presets (`Eye-Friendly`, `Host Default`, `Warm Paper`, `Compact`, `Crisp`), font size/line-height sliders, accent swatches, soft contrast toggle, and **Copy CSS** export.

## Install Locally in Antigravity

First build the plugin bundle from the repo root:

```bash
npm install
npm run build:plugin
```

Then symlink (or copy) this `plugin/` directory into `~/.gemini/config/plugins/md-cheatsheet`:

```bash
ln -s "$(pwd)/plugin" ~/.gemini/config/plugins/md-cheatsheet
```

Antigravity discovers new plugins automatically without requiring a restart.
