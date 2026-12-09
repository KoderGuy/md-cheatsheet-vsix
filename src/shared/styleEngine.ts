export type StylePresetId =
  | 'eye-friendly'
  | 'default'
  | 'warm-paper'
  | 'compact'
  | 'high-contrast';

export type FontFamilyId = 'sans' | 'serif' | 'mono';
export type AccentId = 'auto' | 'sky' | 'teal' | 'emerald' | 'amber' | 'violet';
export type LayoutMode = 'auto' | 'stacked' | 'side-by-side';

export interface StyleSettings {
  preset: StylePresetId;
  fontSizePx: number;
  lineHeight: number;
  fontFamily: FontFamilyId;
  accent: AccentId;
  layoutMode: LayoutMode;
  softContrast: boolean;
}

export interface StylePresetDefinition {
  id: StylePresetId;
  label: string;
  description: string;
  settings: Omit<StyleSettings, 'preset'>;
}

export const ACCENT_PALETTE: Record<
  AccentId,
  { label: string; light: string; dark: string; swatch: string }
> = {
  auto: {
    label: 'Host',
    light: '#2563eb',
    dark: '#7dd3fc',
    swatch: '#3b82f6',
  },
  sky: {
    label: 'Sky',
    light: '#0284c7',
    dark: '#7dd3fc',
    swatch: '#0ea5e9',
  },
  teal: {
    label: 'Teal',
    light: '#0f766e',
    dark: '#5eead4',
    swatch: '#14b8a6',
  },
  emerald: {
    label: 'Sage',
    light: '#15803d',
    dark: '#86efac',
    swatch: '#22c55e',
  },
  amber: {
    label: 'Amber',
    light: '#b45309',
    dark: '#fcd34d',
    swatch: '#f59e0b',
  },
  violet: {
    label: 'Violet',
    light: '#6d28d9',
    dark: '#c4b5fd',
    swatch: '#8b5cf6',
  },
};

export const STYLE_PRESETS: StylePresetDefinition[] = [
  {
    id: 'eye-friendly',
    label: 'Eye-Friendly',
    description: 'Soft contrast, airy 1.65 line-height, and calm teal accents for comfortable reading.',
    settings: {
      fontSizePx: 14,
      lineHeight: 1.65,
      fontFamily: 'sans',
      accent: 'teal',
      layoutMode: 'auto',
      softContrast: true,
    },
  },
  {
    id: 'default',
    label: 'Host Default',
    description: 'Follows your Antigravity / VS Code theme colors directly.',
    settings: {
      fontSizePx: 13.5,
      lineHeight: 1.5,
      fontFamily: 'sans',
      accent: 'auto',
      layoutMode: 'auto',
      softContrast: false,
    },
  },
  {
    id: 'warm-paper',
    label: 'Warm Paper',
    description: 'Low-glare warm tint with reading serif typography.',
    settings: {
      fontSizePx: 14.5,
      lineHeight: 1.7,
      fontFamily: 'serif',
      accent: 'amber',
      layoutMode: 'auto',
      softContrast: true,
    },
  },
  {
    id: 'compact',
    label: 'Compact',
    description: 'Tighter density so more syntax fits in a narrow sidebar.',
    settings: {
      fontSizePx: 12.5,
      lineHeight: 1.4,
      fontFamily: 'sans',
      accent: 'sky',
      layoutMode: 'auto',
      softContrast: false,
    },
  },
  {
    id: 'high-contrast',
    label: 'Crisp',
    description: 'Stronger borders and higher text contrast for quick scanning.',
    settings: {
      fontSizePx: 14,
      lineHeight: 1.55,
      fontFamily: 'sans',
      accent: 'violet',
      layoutMode: 'auto',
      softContrast: false,
    },
  },
];

export const DEFAULT_STYLE_SETTINGS: StyleSettings = {
  preset: 'eye-friendly',
  ...STYLE_PRESETS[0].settings,
};

export function getFontFamilyStack(fontFamily: FontFamilyId): string {
  switch (fontFamily) {
    case 'serif':
      return "Georgia, 'Iowan Old Style', 'Palatino Linotype', Cambria, serif";
    case 'mono':
      return "var(--vscode-editor-font-family, ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace)";
    case 'sans':
    default:
      return "var(--font-sans, var(--vscode-font-family, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif))";
  }
}

export function sanitizeStyleSettings(input: unknown): StyleSettings {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_STYLE_SETTINGS };
  }
  const raw = input as Record<string, unknown>;
  const validPresets = new Set<StylePresetId>(STYLE_PRESETS.map((p) => p.id));
  const preset: StylePresetId =
    typeof raw.preset === 'string' && validPresets.has(raw.preset as StylePresetId)
      ? (raw.preset as StylePresetId)
      : DEFAULT_STYLE_SETTINGS.preset;

  const fontSizeRaw = Number(raw.fontSizePx);
  const fontSizePx = Number.isFinite(fontSizeRaw)
    ? Math.min(18, Math.max(11, Math.round(fontSizeRaw * 2) / 2))
    : DEFAULT_STYLE_SETTINGS.fontSizePx;

  const lineHeightRaw = Number(raw.lineHeight);
  const lineHeight = Number.isFinite(lineHeightRaw)
    ? Math.min(2.0, Math.max(1.25, Math.round(lineHeightRaw * 20) / 20))
    : DEFAULT_STYLE_SETTINGS.lineHeight;

  const fontFamily: FontFamilyId =
    raw.fontFamily === 'sans' || raw.fontFamily === 'serif' || raw.fontFamily === 'mono'
      ? raw.fontFamily
      : DEFAULT_STYLE_SETTINGS.fontFamily;

  const accent: AccentId =
    typeof raw.accent === 'string' && raw.accent in ACCENT_PALETTE
      ? (raw.accent as AccentId)
      : DEFAULT_STYLE_SETTINGS.accent;

  const layoutMode: LayoutMode =
    raw.layoutMode === 'auto' || raw.layoutMode === 'stacked' || raw.layoutMode === 'side-by-side'
      ? raw.layoutMode
      : DEFAULT_STYLE_SETTINGS.layoutMode;

  const softContrast =
    typeof raw.softContrast === 'boolean'
      ? raw.softContrast
      : DEFAULT_STYLE_SETTINGS.softContrast;

  return {
    preset,
    fontSizePx,
    lineHeight,
    fontFamily,
    accent,
    layoutMode,
    softContrast,
  };
}

/**
 * Generates a clean, standalone CSS stylesheet users can paste into
 * VS Code / Antigravity IDE (`markdown.styles`) or any Markdown previewer
 * to give their rendered Markdown the same eye-friendly appearance.
 */
export function generateExportableMarkdownCss(settings: StyleSettings): string {
  const s = sanitizeStyleSettings(settings);
  const accent = ACCENT_PALETTE[s.accent];
  const fontStack =
    s.fontFamily === 'serif'
      ? "Georgia, 'Iowan Old Style', 'Palatino Linotype', Cambria, serif"
      : s.fontFamily === 'mono'
        ? "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace"
        : "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

  const isWarm = s.preset === 'warm-paper';
  const isSoft = s.softContrast;

  const lightBg = isWarm ? '#faf6ee' : isSoft ? '#f8fafc' : '#ffffff';
  const darkBg = isWarm ? '#1f1c18' : isSoft ? '#1a1d23' : '#14171c';
  const lightFg = isWarm ? '#332b22' : isSoft ? '#27303f' : '#111827';
  const darkFg = isWarm ? '#e7dfd3' : isSoft ? '#d8dee9' : '#f1f5f9';
  const lightCode = isWarm ? '#f1e9da' : '#eef2f6';
  const darkCode = isWarm ? '#2a251f' : '#242933';
  const lightBorder = isWarm ? '#e2d6c0' : '#d8dee6';
  const darkBorder = isWarm ? '#3b3329' : '#313846';

  return `/* Eye-Friendly Markdown Styles (${s.preset}) — Generated by Antigravity Markdown Cheatsheet */
:root {
  color-scheme: light dark;
  --md-bg: ${lightBg};
  --md-fg: ${lightFg};
  --md-accent: ${accent.light};
  --md-code-bg: ${lightCode};
  --md-border: ${lightBorder};
  --md-font-size: ${s.fontSizePx}px;
  --md-line-height: ${s.lineHeight};
}

@media (prefers-color-scheme: dark) {
  :root {
    --md-bg: ${darkBg};
    --md-fg: ${darkFg};
    --md-accent: ${accent.dark};
    --md-code-bg: ${darkCode};
    --md-border: ${darkBorder};
  }
}

body {
  background-color: var(--md-bg);
  color: var(--md-fg);
  font-family: ${fontStack};
  font-size: var(--md-font-size);
  line-height: var(--md-line-height);
  max-width: 74ch;
  margin: 0 auto;
  padding: 1.5rem 2rem;
}

h1, h2, h3, h4 {
  color: var(--md-fg);
  line-height: 1.3;
  margin-top: 1.5em;
  margin-bottom: 0.6em;
}

h1, h2 {
  border-bottom: 1px solid var(--md-border);
  padding-bottom: 0.25em;
}

a {
  color: var(--md-accent);
  text-underline-offset: 2px;
}

code {
  background: var(--md-code-bg);
  padding: 0.15em 0.4em;
  border-radius: 4px;
  font-size: 0.9em;
}

pre {
  background: var(--md-code-bg);
  border: 1px solid var(--md-border);
  border-radius: 8px;
  padding: 0.85rem 1rem;
  overflow-x: auto;
}

pre code {
  background: transparent;
  padding: 0;
}

blockquote {
  margin: 1rem 0;
  padding: 0.4rem 1rem;
  border-left: 3px solid var(--md-accent);
  background: var(--md-code-bg);
  border-radius: 0 6px 6px 0;
}

table {
  border-collapse: collapse;
  width: 100%;
  margin: 1rem 0;
}

th, td {
  border: 1px solid var(--md-border);
  padding: 0.5rem 0.75rem;
}

th {
  background: var(--md-code-bg);
  font-weight: 600;
}

hr {
  border: 0;
  border-top: 1px solid var(--md-border);
  margin: 1.5rem 0;
}
`;
}
