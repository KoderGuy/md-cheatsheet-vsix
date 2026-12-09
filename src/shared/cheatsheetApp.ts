import { CHEATSHEET_CATEGORIES, CheatsheetItem } from './cheatsheetData';
import { APP_VERSION } from '../generated/version';
import {
  ACCENT_PALETTE,
  AccentId,
  DEFAULT_STYLE_SETTINGS,
  FontFamilyId,
  LayoutMode,
  STYLE_PRESETS,
  StylePresetId,
  StyleSettings,
  generateExportableMarkdownCss,
  getFontFamilyStack,
  sanitizeStyleSettings,
} from './styleEngine';

export interface CheatsheetHostBridge {
  /** Whether the host supports inserting snippets directly into an active editor. */
  canInsert: boolean;
  /** Label for the secondary action button (e.g. "Insert" in IDE, "Attach" in App). */
  insertLabel?: string;
  /** Copy text to clipboard (optional override when iframe clipboard API needs fallback). */
  copyText?: (text: string) => Promise<boolean>;
  /** Insert or attach a Markdown item. */
  onInsertItem?: (item: CheatsheetItem) => Promise<void> | void;
  /** Open external link safely via host API. */
  onOpenLink?: (url: string) => void;
  /** Persist updated style settings to the host. */
  onSaveStyle?: (settings: StyleSettings) => void;
  /** Optional custom action when user clicks "Apply CSS" (e.g. copy or write file). */
  onExportCss?: (css: string, settings: StyleSettings) => Promise<boolean> | boolean;
}

export interface CheatsheetController {
  applyStyle: (settings: Partial<StyleSettings>, persist?: boolean) => void;
  setFilter: (query?: string, category?: string) => void;
  setInsertCapability: (canInsert: boolean, label?: string) => void;
  getStyle: () => StyleSettings;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildCheatsheetBodyHtml(options?: {
  canInsert?: boolean;
  insertLabel?: string;
}): string {
  const canInsert = options?.canInsert ?? false;
  const insertLabel = options?.insertLabel ?? 'Insert';

  const chipsHtml = [
    `<button type="button" class="chip" data-category="all" aria-pressed="true">All</button>`,
    ...CHEATSHEET_CATEGORIES.map(
      (cat) =>
        `<button type="button" class="chip" data-category="${escapeHtml(cat.id)}" aria-pressed="false">${escapeHtml(cat.shortTitle)}</button>`
    ),
  ].join('');

  const presetsHtml = STYLE_PRESETS.map(
    (p) =>
      `<button type="button" class="chip preset-btn" data-preset="${escapeHtml(p.id)}" title="${escapeHtml(p.description)}" aria-pressed="false">${escapeHtml(p.label)}</button>`
  ).join('');

  const swatchesHtml = (Object.keys(ACCENT_PALETTE) as AccentId[])
    .map((id) => {
      const entry = ACCENT_PALETTE[id];
      return `<button type="button" class="swatch-btn" data-accent="${escapeHtml(id)}" aria-label="Accent: ${escapeHtml(entry.label)}" title="${escapeHtml(entry.label)}" aria-pressed="false" style="background:${entry.swatch};"></button>`;
    })
    .join('');

  const cardsHtml = CHEATSHEET_CATEGORIES.map((cat) => {
    const itemsHtml = cat.items
      .map((item) => {
        const searchIndex = [
          cat.title,
          item.label,
          item.syntax,
          ...(item.tags ?? []),
        ]
          .join(' ')
          .toLowerCase();

        return `
        <article class="item${item.preferVertical ? ' prefer-vertical' : ''}" data-item-id="${escapeHtml(item.id)}" data-category="${escapeHtml(cat.id)}" data-search="${escapeHtml(searchIndex)}">
          <div class="item-header">
            <span class="item-label">${escapeHtml(item.label)}</span>
            <div class="item-actions">
              <button type="button" class="mini-btn copy-btn" data-item-id="${escapeHtml(item.id)}" title="Copy Markdown syntax">Copy</button>
              <button type="button" class="mini-btn primary insert-btn" data-item-id="${escapeHtml(item.id)}" title="${escapeHtml(insertLabel)} Markdown snippet"${canInsert ? '' : ' hidden'}>${escapeHtml(insertLabel)}</button>
            </div>
          </div>
          <div class="item-body">
            <pre class="syntax-box" data-item-id="${escapeHtml(item.id)}" tabindex="0" role="button" title="Click to copy syntax"><code>${escapeHtml(item.syntax)}</code></pre>
            <div class="preview-box">${item.previewHtml}</div>
          </div>
        </article>`;
      })
      .join('');

    return `
    <section class="card" data-category="${escapeHtml(cat.id)}">
      <h2 class="card-title">
        <span>${escapeHtml(cat.title)}</span>
        <span class="card-count" data-count-for="${escapeHtml(cat.id)}">${cat.items.length}</span>
      </h2>
      ${itemsHtml}
    </section>`;
  }).join('');

  const totalItems = CHEATSHEET_CATEGORIES.reduce((sum, c) => sum + c.items.length, 0);

  return `
  <div class="cheatsheet-root">
    <header class="toolbar">
      <div class="toolbar-row">
        <div class="search-wrap">
          <input id="md-search" class="search-input" type="search" placeholder="Filter syntax… (press /)" aria-label="Filter Markdown syntax" autocomplete="off" />
          <button id="md-search-clear" type="button" class="search-clear" aria-label="Clear filter" hidden>✕</button>
        </div>
        <button id="md-style-toggle" type="button" class="icon-btn" aria-expanded="false" aria-controls="md-style-drawer">
          <span aria-hidden="true">Aa</span>
          <span>Style</span>
        </button>
      </div>

      <nav class="chips" aria-label="Markdown categories">
        ${chipsHtml}
      </nav>

      <div id="md-style-drawer" class="style-drawer" hidden>
        <div>
          <div class="style-section-label">Eye-Friendly Presets</div>
          <div class="preset-row">${presetsHtml}</div>
        </div>

        <div class="style-grid">
          <div class="control-group">
            <div class="control-header">
              <label for="style-font-size">Font Size</label>
              <span id="style-font-size-val" class="control-val">14px</span>
            </div>
            <input id="style-font-size" type="range" min="11" max="18" step="0.5" value="14" />
          </div>

          <div class="control-group">
            <div class="control-header">
              <label for="style-line-height">Line Height</label>
              <span id="style-line-height-val" class="control-val">1.65</span>
            </div>
            <input id="style-line-height" type="range" min="1.25" max="2.0" step="0.05" value="1.65" />
          </div>

          <div class="control-group">
            <div class="style-section-label">Font</div>
            <div class="seg-row" role="group" aria-label="Font family">
              <button type="button" class="seg-btn font-btn" data-font="sans" aria-pressed="true">Sans</button>
              <button type="button" class="seg-btn font-btn" data-font="serif" aria-pressed="false">Serif</button>
              <button type="button" class="seg-btn font-btn" data-font="mono" aria-pressed="false">Mono</button>
            </div>
          </div>

          <div class="control-group">
            <div class="style-section-label">Layout</div>
            <div class="seg-row" role="group" aria-label="Card layout">
              <button type="button" class="seg-btn layout-btn" data-layout="auto" aria-pressed="true">Auto</button>
              <button type="button" class="seg-btn layout-btn" data-layout="side-by-side" aria-pressed="false">Split</button>
              <button type="button" class="seg-btn layout-btn" data-layout="stacked" aria-pressed="false">Stack</button>
            </div>
          </div>
        </div>

        <div>
          <div class="style-section-label">Accent Color</div>
          <div class="swatch-row">${swatchesHtml}</div>
        </div>

        <div class="style-footer">
          <label class="checkbox-label">
            <input id="style-soft-contrast" type="checkbox" checked />
            <span>Soft eye-care contrast</span>
          </label>
          <div class="style-actions">
            <button id="style-copy-css" type="button" class="mini-btn primary" title="Copy standalone Markdown preview CSS">Copy CSS</button>
            <button id="style-reset" type="button" class="mini-btn" title="Reset style settings">Reset</button>
          </div>
        </div>
      </div>
    </header>

    <main id="md-cards" class="cards-wrap">
      ${cardsHtml}
    </main>

    <div id="md-empty" class="empty-state" hidden>
      No Markdown syntax matches your filter. Try clearing search or choosing <strong>All</strong>.
    </div>

    <footer class="status-bar">
      <span id="md-count">${totalItems} items</span>
      <span>Click syntax to copy · ${escapeHtml(APP_VERSION.tag)}</span>
    </footer>

    <div id="md-toast" class="toast" role="status" aria-live="polite"></div>
  </div>`;
}

export function mountCheatsheetApp(
  bridge: CheatsheetHostBridge,
  initialSettings?: Partial<StyleSettings>
): CheatsheetController {
  const itemMap = new Map<string, CheatsheetItem>();
  for (const cat of CHEATSHEET_CATEGORIES) {
    for (const item of cat.items) {
      itemMap.set(item.id, item);
    }
  }

  let currentStyle: StyleSettings = sanitizeStyleSettings({
    ...DEFAULT_STYLE_SETTINGS,
    ...initialSettings,
  });
  let activeCategory = 'all';
  let currentQuery = '';
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const rootHtml = document.documentElement;
  const searchInput = document.getElementById('md-search') as HTMLInputElement | null;
  const searchClear = document.getElementById('md-search-clear') as HTMLButtonElement | null;
  const styleToggle = document.getElementById('md-style-toggle') as HTMLButtonElement | null;
  const styleDrawer = document.getElementById('md-style-drawer') as HTMLElement | null;
  const fontSizeInput = document.getElementById('style-font-size') as HTMLInputElement | null;
  const fontSizeVal = document.getElementById('style-font-size-val') as HTMLElement | null;
  const lineHeightInput = document.getElementById('style-line-height') as HTMLInputElement | null;
  const lineHeightVal = document.getElementById('style-line-height-val') as HTMLElement | null;
  const softContrastInput = document.getElementById('style-soft-contrast') as HTMLInputElement | null;
  const copyCssBtn = document.getElementById('style-copy-css') as HTMLButtonElement | null;
  const resetBtn = document.getElementById('style-reset') as HTMLButtonElement | null;
  const emptyState = document.getElementById('md-empty') as HTMLElement | null;
  const countEl = document.getElementById('md-count') as HTMLElement | null;
  const toastEl = document.getElementById('md-toast') as HTMLElement | null;

  const showToast = (message: string) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('visible');
    }, 1800);
  };

  const copyToClipboard = async (text: string): Promise<boolean> => {
    if (bridge.copyText) {
      const ok = await bridge.copyText(text);
      if (ok) return true;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  };

  const applyStyleToDom = (settings: StyleSettings) => {
    const accent = ACCENT_PALETTE[settings.accent];
    rootHtml.dataset.preset = settings.preset;
    rootHtml.dataset.layout = settings.layoutMode;
    rootHtml.dataset.softContrast = settings.softContrast ? 'true' : 'false';
    rootHtml.dataset.accentCustom = settings.accent === 'auto' ? 'false' : 'true';

    rootHtml.style.setProperty('--user-font-size', `${settings.fontSizePx}px`);
    rootHtml.style.setProperty('--user-line-height', String(settings.lineHeight));
    rootHtml.style.setProperty('--user-font-family', getFontFamilyStack(settings.fontFamily));
    rootHtml.style.setProperty('--accent-light', accent.light);
    rootHtml.style.setProperty('--accent-dark', accent.dark);

    if (fontSizeInput) fontSizeInput.value = String(settings.fontSizePx);
    if (fontSizeVal) fontSizeVal.textContent = `${settings.fontSizePx}px`;
    if (lineHeightInput) lineHeightInput.value = String(settings.lineHeight);
    if (lineHeightVal) lineHeightVal.textContent = settings.lineHeight.toFixed(2);
    if (softContrastInput) softContrastInput.checked = settings.softContrast;

    document.querySelectorAll<HTMLButtonElement>('.preset-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.preset === settings.preset));
    });
    document.querySelectorAll<HTMLButtonElement>('.font-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.font === settings.fontFamily));
    });
    document.querySelectorAll<HTMLButtonElement>('.layout-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.layout === settings.layoutMode));
    });
    document.querySelectorAll<HTMLButtonElement>('.swatch-btn').forEach((btn) => {
      const selected = btn.dataset.accent === settings.accent;
      btn.setAttribute('aria-pressed', String(selected));
      btn.textContent = selected ? '✓' : '';
    });
  };

  const applyStyle = (partial: Partial<StyleSettings>, persist = true) => {
    currentStyle = sanitizeStyleSettings({ ...currentStyle, ...partial });
    applyStyleToDom(currentStyle);
    if (persist) {
      bridge.onSaveStyle?.(currentStyle);
    }
  };

  const applyFilter = () => {
    const query = currentQuery.trim().toLowerCase();
    const total = itemMap.size;
    let visibleTotal = 0;

    document.querySelectorAll<HTMLElement>('.card').forEach((card) => {
      const cardCat = card.dataset.category ?? '';
      const catMatches = activeCategory === 'all' || cardCat === activeCategory;
      let visibleInCard = 0;

      card.querySelectorAll<HTMLElement>('.item').forEach((itemEl) => {
        const haystack = itemEl.dataset.search ?? '';
        const show = catMatches && (!query || haystack.includes(query));
        itemEl.hidden = !show;
        if (show) {
          visibleInCard += 1;
          visibleTotal += 1;
        }
      });

      card.hidden = visibleInCard === 0;
      const badge = card.querySelector<HTMLElement>(`[data-count-for="${cardCat}"]`);
      if (badge) badge.textContent = String(visibleInCard);
    });

    if (emptyState) emptyState.hidden = visibleTotal > 0;
    if (countEl) {
      countEl.textContent =
        visibleTotal === total ? `${total} items` : `Showing ${visibleTotal} of ${total}`;
    }
    if (searchClear) searchClear.hidden = !currentQuery;

    document.querySelectorAll<HTMLButtonElement>('.chips .chip').forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.category === activeCategory));
    });
  };

  const setFilter = (query?: string, category?: string) => {
    if (typeof query === 'string') {
      currentQuery = query;
      if (searchInput) searchInput.value = query;
    }
    if (typeof category === 'string') {
      const valid =
        category === 'all' || CHEATSHEET_CATEGORIES.some((c) => c.id === category);
      activeCategory = valid ? category : 'all';
    }
    applyFilter();
  };

  const setInsertCapability = (canInsert: boolean, label?: string) => {
    document.querySelectorAll<HTMLButtonElement>('.insert-btn').forEach((btn) => {
      btn.hidden = !canInsert;
      if (label) {
        btn.textContent = label;
        btn.title = `${label} Markdown snippet`;
      }
    });
  };

  // Search events
  searchInput?.addEventListener('input', () => {
    currentQuery = searchInput.value;
    applyFilter();
  });

  searchClear?.addEventListener('click', () => {
    currentQuery = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    applyFilter();
  });

  // Keyboard shortcut: press `/` to focus search
  document.addEventListener('keydown', (e) => {
    if (
      e.key === '/' &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA'
    ) {
      e.preventDefault();
      searchInput?.focus();
    } else if (e.key === 'Escape' && document.activeElement === searchInput && currentQuery) {
      currentQuery = '';
      if (searchInput) searchInput.value = '';
      applyFilter();
    }
  });

  // Category filter clicks
  document.querySelectorAll<HTMLButtonElement>('.chips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeCategory = chip.dataset.category ?? 'all';
      applyFilter();
    });
  });

  // Style drawer toggle
  styleToggle?.addEventListener('click', () => {
    if (!styleDrawer) return;
    const expanded = styleToggle.getAttribute('aria-expanded') === 'true';
    styleToggle.setAttribute('aria-expanded', String(!expanded));
    styleDrawer.hidden = expanded;
  });

  // Style presets
  document.querySelectorAll<HTMLButtonElement>('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const presetId = btn.dataset.preset as StylePresetId;
      const preset = STYLE_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      applyStyle({ preset: preset.id, ...preset.settings }, true);
      showToast(`✓ Applied ${preset.label} style`);
    });
  });

  // Sliders & controls
  fontSizeInput?.addEventListener('input', () => {
    applyStyle({ fontSizePx: Number(fontSizeInput.value) }, true);
  });

  lineHeightInput?.addEventListener('input', () => {
    applyStyle({ lineHeight: Number(lineHeightInput.value) }, true);
  });

  document.querySelectorAll<HTMLButtonElement>('.font-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyStyle({ fontFamily: btn.dataset.font as FontFamilyId }, true);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('.layout-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyStyle({ layoutMode: btn.dataset.layout as LayoutMode }, true);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('.swatch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyStyle({ accent: btn.dataset.accent as AccentId }, true);
    });
  });

  softContrastInput?.addEventListener('change', () => {
    applyStyle({ softContrast: softContrastInput.checked }, true);
  });

  copyCssBtn?.addEventListener('click', async () => {
    const css = generateExportableMarkdownCss(currentStyle);
    if (bridge.onExportCss) {
      const handled = await bridge.onExportCss(css, currentStyle);
      if (handled) {
        showToast('✓ Copied eye-friendly Markdown CSS');
        return;
      }
    }
    const ok = await copyToClipboard(css);
    showToast(ok ? '✓ Copied eye-friendly Markdown CSS' : '⚠ Could not copy CSS');
  });

  resetBtn?.addEventListener('click', () => {
    applyStyle({ ...DEFAULT_STYLE_SETTINGS }, true);
    showToast('✓ Style reset to Eye-Friendly');
  });

  // Copy & Insert / Attach buttons + clicking syntax blocks
  const handleCopyItem = async (itemId: string) => {
    const item = itemMap.get(itemId);
    if (!item) return;
    const ok = await copyToClipboard(item.syntax);
    showToast(ok ? `✓ Copied ${item.label}` : '⚠ Clipboard unavailable');
  };

  document.querySelectorAll<HTMLButtonElement>('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.itemId) void handleCopyItem(btn.dataset.itemId);
    });
  });

  document.querySelectorAll<HTMLElement>('.syntax-box').forEach((box) => {
    box.addEventListener('click', () => {
      if (box.dataset.itemId) void handleCopyItem(box.dataset.itemId);
    });
    box.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && box.dataset.itemId) {
        e.preventDefault();
        void handleCopyItem(box.dataset.itemId);
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('.insert-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const itemId = btn.dataset.itemId;
      if (!itemId) return;
      const item = itemMap.get(itemId);
      if (!item || !bridge.onInsertItem) return;
      await bridge.onInsertItem(item);
      showToast(`✓ ${bridge.insertLabel ?? 'Inserted'}: ${item.label}`);
    });
  });

  // Intercept external preview links so hosts (MCP App / VS Code) handle them cleanly
  document.querySelectorAll<HTMLAnchorElement>('.preview-box a[href]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      if (bridge.onOpenLink) {
        e.preventDefault();
        bridge.onOpenLink(anchor.href);
      }
    });
  });

  // Initial state render
  applyStyleToDom(currentStyle);
  setInsertCapability(bridge.canInsert, bridge.insertLabel);
  applyFilter();

  return {
    applyStyle,
    setFilter,
    setInsertCapability,
    getStyle: () => ({ ...currentStyle }),
  };
}
