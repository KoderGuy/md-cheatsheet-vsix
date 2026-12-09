import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { mountCheatsheetApp } from '../shared/cheatsheetApp';
import { StyleSettings } from '../shared/styleEngine';
import { APP_VERSION } from '../generated/version';

interface OpenResultPayload {
  query?: string;
  category?: string;
  style?: Partial<StyleSettings>;
}

const app = new App({ name: 'MD Cheatsheet', version: APP_VERSION.tag }, {});

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let serverToolsAvailable = false;
let openLinksAvailable = false;
let updateModelContextAvailable = false;

const controller = mountCheatsheetApp({
  canInsert: false,
  insertLabel: 'Attach',
  onInsertItem: async (item) => {
    if (!updateModelContextAvailable) return;
    await app.updateModelContext({
      content: [
        {
          type: 'text',
          text: `Markdown syntax (${item.label}):\n\`\`\`markdown\n${item.syntax}\n\`\`\``,
          _meta: {
            'com.google.antigravity/ui': {
              label: `MD: ${item.label}`,
            },
          },
        } as { type: 'text'; text: string },
      ],
    });
  },
  onOpenLink: (url: string) => {
    if (openLinksAvailable) {
      void app.openLink({ url });
    }
  },
  onSaveStyle: (settings: StyleSettings) => {
    if (!serverToolsAvailable) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      void app
        .callServerTool({
          name: 'save_style_prefs',
          arguments: { settings: settings as unknown as Record<string, unknown> },
        })
        .catch(() => {
          // Ignore transient abort if view closes
        });
    }, 150);
  },
});

const applyHostTheme = (ctx: ReturnType<App['getHostContext']>) => {
  if (!ctx) return;
  if (ctx.theme) {
    applyDocumentTheme(ctx.theme);
  }
  if (ctx.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
};

// Register handlers BEFORE connecting so no notification is missed
app.ontoolinput = ({ arguments: args }) => {
  if (!args || typeof args !== 'object') return;
  const typed = args as { query?: string; category?: string };
  controller.setFilter(typed.query, typed.category);
};

app.ontoolresult = (result) => {
  const payload = result.structuredContent as OpenResultPayload | undefined;
  if (!payload) return;
  if (payload.style) {
    controller.applyStyle(payload.style, false);
  }
  if (payload.query !== undefined || payload.category !== undefined) {
    controller.setFilter(payload.query, payload.category);
  }
};

app.onhostcontextchanged = (ctx) => {
  applyHostTheme(ctx);
};

async function init() {
  try {
    await app.connect();
    applyHostTheme(app.getHostContext());

    const caps = app.getHostCapabilities();
    serverToolsAvailable = Boolean(caps?.serverTools);
    openLinksAvailable = Boolean(caps?.openLinks);
    updateModelContextAvailable = Boolean(caps?.updateModelContext);

    controller.setInsertCapability(updateModelContextAvailable, 'Attach');

    // Load persisted preferences from the MCP server if not already delivered via tool result
    if (serverToolsAvailable) {
      try {
        const res = await app.callServerTool({
          name: 'load_style_prefs',
          arguments: {},
        });
        const loaded = (res.structuredContent as { style?: Partial<StyleSettings> } | undefined)
          ?.style;
        if (loaded) {
          controller.applyStyle(loaded, false);
        }
      } catch {
        // Default eye-friendly style remains active
      }
    }
  } catch {
    // Allow graceful standalone preview even outside an MCP Apps host
  }
}

void init();
