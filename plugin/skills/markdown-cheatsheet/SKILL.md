---
name: markdown-cheatsheet
description: Opens the interactive Markdown syntax cheatsheet side pane (with live previews, search, copy, and an eye-friendly CSS styling engine) or generates standalone eye-friendly Markdown CSS. Use when the user asks for Markdown syntax help, a Markdown cheatsheet, or wants to style Markdown previews.
---

# Markdown Cheatsheet

Use the `md-cheatsheet_cheatsheet` MCP server tools to show an interactive visual Markdown cheatsheet or generate eye-friendly CSS.

## Tools

- **`open_md_cheatsheet`**: Opens the interactive Markdown Cheatsheet UI in the Antigravity side pane (also available anytime from the `+` menu or left sidebar).
  - Pass optional `query` (e.g. `"table"`, `"callout"`, `"task"`) or `category` (`headings`, `text`, `lists`, `links`, `code`, `quotes`, `tables`, `extended`) to jump straight to what the user asked about.
  - Pass optional `preset` (`eye-friendly`, `default`, `warm-paper`, `compact`, `high-contrast`) if the user asks for a specific look.
- **`get_markdown_css`**: Generates a standalone light/dark-aware CSS stylesheet matching the requested preset (`eye-friendly`, `warm-paper`, `compact`, `high-contrast`, or `default`) that the user can apply to Markdown previews.
