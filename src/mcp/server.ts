import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
  registerAppTool,
} from '@modelcontextprotocol/ext-apps/server';
import { CHEATSHEET_CATEGORIES } from '../shared/cheatsheetData';
import { APP_VERSION } from '../generated/version';
import {
  DEFAULT_STYLE_SETTINGS,
  STYLE_PRESETS,
  StylePresetId,
  StyleSettings,
  generateExportableMarkdownCss,
  sanitizeStyleSettings,
} from '../shared/styleEngine';

const APP_URI = 'ui://md-cheatsheet/app.html';

function resolveDataDir(): string {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--data-dir=')) {
      const value = arg.slice('--data-dir='.length).trim();
      if (value) return value;
    }
  }
  return path.join(os.tmpdir(), 'antigravity-md-cheatsheet');
}

function getPrefsPath(dataDir: string): string {
  return path.join(dataDir, 'style-prefs.json');
}

function loadStylePrefs(dataDir: string): StyleSettings {
  try {
    const raw = fs.readFileSync(getPrefsPath(dataDir), 'utf8');
    return sanitizeStyleSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_STYLE_SETTINGS };
  }
}

function saveStylePrefs(dataDir: string, settings: unknown): StyleSettings {
  const clean = sanitizeStyleSettings(settings);
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(getPrefsPath(dataDir), JSON.stringify(clean, null, 2), 'utf8');
  return clean;
}

function readAppHtml(): string {
  const overridePath = process.env.MD_CHEATSHEET_APP_HTML;
  const htmlPath = overridePath || path.join(__dirname, 'app.html');
  return fs.readFileSync(htmlPath, 'utf8');
}

async function main(): Promise<void> {
  const dataDir = resolveDataDir();

  const server = new McpServer(
    {
      name: 'antigravity-md-cheatsheet',
      version: APP_VERSION.tag,
    },
    {
      capabilities: {
        tools: {},
        resources: {},
      },
    }
  );

  // 1. Register the self-contained MCP App HTML resource
  registerAppResource(
    server,
    'Markdown Cheatsheet UI',
    APP_URI,
    {
      description: 'Interactive Markdown syntax cheatsheet and eye-friendly CSS styling engine.',
      mimeType: RESOURCE_MIME_TYPE,
      _meta: {
        ui: {
          prefersBorder: false,
        },
      },
    },
    async () => ({
      contents: [
        {
          uri: APP_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: readAppHtml(),
          _meta: {
            ui: {
              prefersBorder: false,
            },
          },
        },
      ],
    })
  );

  // 2. Primary tool: opens interactive cheatsheet (side pane, global sidebar, or inline)
  const categoryIds = CHEATSHEET_CATEGORIES.map((c) => c.id);
  const presetIds = STYLE_PRESETS.map((p) => p.id) as [StylePresetId, ...StylePresetId[]];

  const openCheatsheetInput = {
    query: z
      .string()
      .optional()
      .describe('Optional search filter (e.g. "table", "callout", "task", "code").'),
    category: z
      .string()
      .optional()
      .describe(`Optional category filter: all, ${categoryIds.join(', ')}.`),
    preset: z
      .enum(presetIds)
      .optional()
      .describe('Optional eye-friendly style preset to activate.'),
  };

  registerAppTool(
    server,
    'open_md_cheatsheet',
    {
      title: 'Markdown Cheatsheet',
      description:
        'Open the interactive Markdown syntax cheatsheet with live visual previews, search/filter, one-click copy, and an eye-friendly CSS styling engine.',
      inputSchema: openCheatsheetInput,
      _meta: {
        ui: {
          resourceUri: APP_URI,
        },
        'com.google.antigravity/ui': {
          entrypoints: [
            { type: 'aux_pane', title: 'MD Cheatsheet' },
            { type: 'global', title: 'MD Cheatsheet' },
          ],
        },
      },
    },
    async (args: { query?: string; category?: string; preset?: StylePresetId }) => {
      let style = loadStylePrefs(dataDir);
      if (args?.preset) {
        const found = STYLE_PRESETS.find((p) => p.id === args.preset);
        if (found) {
          style = saveStylePrefs(dataDir, { preset: found.id, ...found.settings });
        }
      }

      const summaryParts = ['Opened the interactive Markdown Cheatsheet.'];
      if (args?.category) summaryParts.push(`Category: ${args.category}.`);
      if (args?.query) summaryParts.push(`Filter: "${args.query}".`);
      summaryParts.push(`Active style preset: ${style.preset}.`);

      return {
        content: [{ type: 'text' as const, text: summaryParts.join(' ') }],
        structuredContent: {
          query: args?.query ?? '',
          category: args?.category ?? 'all',
          style,
        },
      };
    }
  );

  // 3. Model-callable utility tool to generate eye-friendly Markdown CSS
  server.tool(
    'get_markdown_css',
    'Generate a standalone light/dark-aware CSS stylesheet to make rendered Markdown easier on the eyes.',
    {
      preset: z
        .enum(presetIds)
        .optional()
        .describe('Style preset (defaults to the user’s saved preference or eye-friendly).'),
      fontSizePx: z.number().min(11).max(18).optional().describe('Base font size in px (11–18).'),
      lineHeight: z
        .number()
        .min(1.25)
        .max(2.0)
        .optional()
        .describe('Line height multiplier (1.25–2.0).'),
    },
    async (args) => {
      let style = loadStylePrefs(dataDir);
      if (args?.preset) {
        const found = STYLE_PRESETS.find((p) => p.id === args.preset);
        if (found) {
          style = sanitizeStyleSettings({ preset: found.id, ...found.settings });
        }
      }
      if (args?.fontSizePx !== undefined || args?.lineHeight !== undefined) {
        style = sanitizeStyleSettings({
          ...style,
          ...(args.fontSizePx !== undefined ? { fontSizePx: args.fontSizePx } : {}),
          ...(args.lineHeight !== undefined ? { lineHeight: args.lineHeight } : {}),
        });
      }
      const css = generateExportableMarkdownCss(style);
      return {
        content: [{ type: 'text' as const, text: css }],
        structuredContent: { preset: style.preset, css },
      };
    }
  );

  // 4. App-only persistence tools (hidden from the model)
  registerAppTool(
    server,
    'save_style_prefs',
    {
      title: 'Save Style Preferences',
      description: 'Persist cheatsheet styling preferences.',
      inputSchema: {
        settings: z.record(z.unknown()),
      },
      _meta: {
        ui: {
          visibility: ['app'],
        },
      },
    },
    async (args: { settings: Record<string, unknown> }) => {
      const saved = saveStylePrefs(dataDir, args.settings);
      return {
        content: [{ type: 'text' as const, text: 'Saved' }],
        structuredContent: { style: saved },
      };
    }
  );

  registerAppTool(
    server,
    'load_style_prefs',
    {
      title: 'Load Style Preferences',
      description: 'Load persisted cheatsheet styling preferences.',
      _meta: {
        ui: {
          visibility: ['app'],
        },
      },
    },
    async () => {
      const style = loadStylePrefs(dataDir);
      return {
        content: [{ type: 'text', text: 'Loaded' }],
        structuredContent: { style },
      };
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[antigravity-md-cheatsheet] Fatal MCP server error:', err);
  process.exit(1);
});
