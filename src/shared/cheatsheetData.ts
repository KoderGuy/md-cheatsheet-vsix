export interface CheatsheetItem {
  id: string;
  label: string;
  syntax: string;
  /** Snippet inserted into editor; `$SEL` is replaced with selected text (or placeholder). */
  insertTemplate: string;
  /** Fallback text when nothing is selected in the editor. */
  placeholder: string;
  /** Pre-rendered safe HTML showing the visual appearance. */
  previewHtml: string;
  /** Prefer stacked layout even in medium widths (e.g. tables, code blocks, images). */
  preferVertical?: boolean;
  /** Extra search keywords. */
  tags?: string[];
}

export interface CheatsheetCategory {
  id: string;
  title: string;
  shortTitle: string;
  items: CheatsheetItem[];
}

/**
 * Offline-safe inline SVG placeholder for the Markdown Image preview.
 * Zero external network calls; adapts nicely to both light and dark surfaces.
 */
const INLINE_PREVIEW_IMAGE_SVG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 100" role="img" aria-label="Sample Markdown image preview">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0%" stop-color="#3b82f6" stop-opacity="0.28"/>` +
      `<stop offset="100%" stop-color="#8b5cf6" stop-opacity="0.32"/>` +
      `</linearGradient></defs>` +
      `<rect width="240" height="100" rx="8" fill="url(#g)" stroke="#64748b" stroke-opacity="0.45"/>` +
      `<circle cx="72" cy="38" r="11" fill="#f59e0b" fill-opacity="0.85"/>` +
      `<path d="M36 82 L94 42 L134 72 L162 52 L206 82 Z" fill="#3b82f6" fill-opacity="0.65"/>` +
      `<text x="120" y="94" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="#94a3b8">diagram.png (alt text)</text>` +
      `</svg>`
  );

export const CHEATSHEET_CATEGORIES: CheatsheetCategory[] = [
  {
    id: 'headings',
    title: 'Headings',
    shortTitle: 'Headings',
    items: [
      {
        id: 'h1',
        label: 'Heading 1',
        syntax: '# Heading 1',
        insertTemplate: '# $SEL',
        placeholder: 'Heading 1',
        previewHtml: '<h1 class="md-h1">Heading 1</h1>',
        tags: ['h1', 'title', 'header'],
      },
      {
        id: 'h2',
        label: 'Heading 2',
        syntax: '## Heading 2',
        insertTemplate: '## $SEL',
        placeholder: 'Heading 2',
        previewHtml: '<h2 class="md-h2">Heading 2</h2>',
        tags: ['h2', 'section', 'header'],
      },
      {
        id: 'h3',
        label: 'Heading 3',
        syntax: '### Heading 3',
        insertTemplate: '### $SEL',
        placeholder: 'Heading 3',
        previewHtml: '<h3 class="md-h3">Heading 3</h3>',
        tags: ['h3', 'subsection', 'header'],
      },
      {
        id: 'h4',
        label: 'Heading 4',
        syntax: '#### Heading 4',
        insertTemplate: '#### $SEL',
        placeholder: 'Heading 4',
        previewHtml: '<h4 class="md-h4">Heading 4</h4>',
        tags: ['h4', 'header'],
      },
    ],
  },
  {
    id: 'text',
    title: 'Text Formatting',
    shortTitle: 'Text',
    items: [
      {
        id: 'italic',
        label: 'Italic',
        syntax: '*italic text*',
        insertTemplate: '*$SEL*',
        placeholder: 'italic text',
        previewHtml: '<em>italic text</em>',
        tags: ['em', 'emphasis', 'slanted'],
      },
      {
        id: 'bold',
        label: 'Bold',
        syntax: '**bold text**',
        insertTemplate: '**$SEL**',
        placeholder: 'bold text',
        previewHtml: '<strong>bold text</strong>',
        tags: ['strong', 'heavy'],
      },
      {
        id: 'bold-italic',
        label: 'Bold + Italic',
        syntax: '***bold & italic***',
        insertTemplate: '***$SEL***',
        placeholder: 'bold & italic',
        previewHtml: '<strong><em>bold &amp; italic</em></strong>',
        tags: ['strong', 'em', 'combined'],
      },
      {
        id: 'strike',
        label: 'Strikethrough',
        syntax: '~~strikethrough~~',
        insertTemplate: '~~$SEL~~',
        placeholder: 'strikethrough',
        previewHtml: '<del>strikethrough</del>',
        tags: ['del', 'delete', 'cross out'],
      },
      {
        id: 'inline-code',
        label: 'Inline Code',
        syntax: '`const x = 42`',
        insertTemplate: '`$SEL`',
        placeholder: 'code',
        previewHtml: '<code class="md-inline-code">const x = 42</code>',
        tags: ['backtick', 'monospace', 'snippet'],
      },
      {
        id: 'kbd',
        label: 'Keyboard Key',
        syntax: '<kbd>⌘</kbd>+<kbd>K</kbd>',
        insertTemplate: '<kbd>$SEL</kbd>',
        placeholder: 'Enter',
        previewHtml: '<kbd class="md-kbd">⌘</kbd> + <kbd class="md-kbd">K</kbd>',
        tags: ['shortcut', 'hotkey', 'html'],
      },
    ],
  },
  {
    id: 'lists',
    title: 'Lists & Tasks',
    shortTitle: 'Lists',
    items: [
      {
        id: 'ul',
        label: 'Bulleted List',
        syntax: '- First item\n- Second item',
        insertTemplate: '- $SEL\n- Next item',
        placeholder: 'First item',
        previewHtml: '<ul class="md-list"><li>First item</li><li>Second item</li></ul>',
        tags: ['unordered', 'bullets', 'dash'],
      },
      {
        id: 'ol',
        label: 'Numbered List',
        syntax: '1. First step\n2. Second step',
        insertTemplate: '1. $SEL\n2. Second step',
        placeholder: 'First step',
        previewHtml: '<ol class="md-list"><li>First step</li><li>Second step</li></ol>',
        tags: ['ordered', 'numbers', 'steps'],
      },
      {
        id: 'nested-list',
        label: 'Nested List',
        syntax: '- Parent\n  - Child item',
        insertTemplate: '- $SEL\n  - Child item',
        placeholder: 'Parent',
        previewHtml:
          '<ul class="md-list"><li>Parent<ul class="md-list"><li>Child item</li></ul></li></ul>',
        tags: ['indent', 'sublist', 'hierarchy'],
      },
      {
        id: 'task-list',
        label: 'Task List',
        syntax: '- [x] Completed task\n- [ ] Pending task',
        insertTemplate: '- [x] $SEL\n- [ ] Next task',
        placeholder: 'Completed task',
        previewHtml:
          '<ul class="md-tasks">' +
          '<li><input type="checkbox" checked disabled aria-label="Completed task"> <span>Completed task</span></li>' +
          '<li><input type="checkbox" disabled aria-label="Pending task"> <span>Pending task</span></li>' +
          '</ul>',
        tags: ['checkbox', 'todo', 'gfm', 'checklist'],
      },
    ],
  },
  {
    id: 'links',
    title: 'Links & Images',
    shortTitle: 'Links',
    items: [
      {
        id: 'link',
        label: 'Inline Link',
        syntax: '[Antigravity Docs](https://antigravity.google)',
        insertTemplate: '[$SEL](https://example.com)',
        placeholder: 'Link text',
        previewHtml:
          '<a class="md-link" href="https://antigravity.google" target="_blank" rel="noopener noreferrer">Antigravity Docs</a>',
        preferVertical: true,
        tags: ['url', 'anchor', 'href'],
      },
      {
        id: 'ref-link',
        label: 'Reference Link',
        syntax: '[Read the guide][docs]\n\n[docs]: https://antigravity.google',
        insertTemplate: '[$SEL][ref]\n\n[ref]: https://example.com',
        placeholder: 'Read the guide',
        previewHtml:
          '<a class="md-link" href="https://antigravity.google" target="_blank" rel="noopener noreferrer">Read the guide</a>',
        preferVertical: true,
        tags: ['reference', 'footnote', 'clean'],
      },
      {
        id: 'image',
        label: 'Image',
        syntax: '![Architecture diagram](./diagram.png)',
        insertTemplate: '![$SEL](./image.png)',
        placeholder: 'Alt description',
        previewHtml: `<img class="md-img" src="${INLINE_PREVIEW_IMAGE_SVG}" alt="Sample Markdown image preview" />`,
        preferVertical: true,
        tags: ['img', 'picture', 'media', 'alt'],
      },
    ],
  },
  {
    id: 'code',
    title: 'Code Blocks & Rules',
    shortTitle: 'Code',
    items: [
      {
        id: 'fenced-code',
        label: 'Fenced Code Block',
        syntax: '```ts\nconst greet = (name: string) => `Hi, ${name}`;\n```',
        insertTemplate: '```ts\n$SEL\n```',
        placeholder: "console.log('Hello');",
        previewHtml:
          '<pre class="md-pre"><code>const greet = (name: string) =&gt; `Hi, ${name}`;</code></pre>',
        preferVertical: true,
        tags: ['fence', 'syntax', 'highlight', 'pre'],
      },
      {
        id: 'diff-block',
        label: 'Diff Code Block',
        syntax: '```diff\n- oldLine()\n+ newLine()\n```',
        insertTemplate: '```diff\n- old\n+ $SEL\n```',
        placeholder: 'new',
        previewHtml:
          '<pre class="md-pre md-diff"><span class="diff-del">- oldLine()</span>\n<span class="diff-add">+ newLine()</span></pre>',
        preferVertical: true,
        tags: ['git', 'patch', 'changes'],
      },
      {
        id: 'hr',
        label: 'Horizontal Rule',
        syntax: '---',
        insertTemplate: '\n---\n',
        placeholder: '',
        previewHtml: '<hr class="md-hr" />',
        tags: ['divider', 'separator', 'line'],
      },
    ],
  },
  {
    id: 'quotes',
    title: 'Blockquotes & Callouts',
    shortTitle: 'Quotes',
    items: [
      {
        id: 'blockquote',
        label: 'Blockquote',
        syntax: '> Clarity beats cleverness.',
        insertTemplate: '> $SEL',
        placeholder: 'Quoted text',
        previewHtml: '<blockquote class="md-quote">Clarity beats cleverness.</blockquote>',
        preferVertical: true,
        tags: ['quote', 'citation'],
      },
      {
        id: 'nested-quote',
        label: 'Nested Quote',
        syntax: '> Outer thought\n>> Inner reply',
        insertTemplate: '> $SEL\n>> Nested quote',
        placeholder: 'Outer thought',
        previewHtml:
          '<blockquote class="md-quote">Outer thought<blockquote class="md-quote">Inner reply</blockquote></blockquote>',
        preferVertical: true,
        tags: ['reply', 'nested'],
      },
      {
        id: 'callout-note',
        label: 'Note Callout (GFM)',
        syntax: '> [!NOTE]\n> Helpful context for readers.',
        insertTemplate: '> [!NOTE]\n> $SEL',
        placeholder: 'Helpful context for readers.',
        previewHtml:
          '<div class="md-callout md-callout-note"><div class="md-callout-title">ℹ Note</div><div>Helpful context for readers.</div></div>',
        preferVertical: true,
        tags: ['alert', 'admonition', 'github', 'info'],
      },
      {
        id: 'callout-warning',
        label: 'Warning Callout (GFM)',
        syntax: '> [!WARNING]\n> Breaking change ahead.',
        insertTemplate: '> [!WARNING]\n> $SEL',
        placeholder: 'Breaking change ahead.',
        previewHtml:
          '<div class="md-callout md-callout-warn"><div class="md-callout-title">⚠ Warning</div><div>Breaking change ahead.</div></div>',
        preferVertical: true,
        tags: ['alert', 'caution', 'tip', 'important'],
      },
    ],
  },
  {
    id: 'tables',
    title: 'Tables',
    shortTitle: 'Tables',
    items: [
      {
        id: 'table-basic',
        label: 'Basic Table',
        syntax: '| Feature | Status |\n| --- | --- |\n| Search | Ready |\n| Themes | Ready |',
        insertTemplate: '| Column 1 | Column 2 |\n| --- | --- |\n| $SEL | Value |',
        placeholder: 'Value',
        previewHtml:
          '<table class="md-table"><thead><tr><th>Feature</th><th>Status</th></tr></thead><tbody><tr><td>Search</td><td>Ready</td></tr><tr><td>Themes</td><td>Ready</td></tr></tbody></table>',
        preferVertical: true,
        tags: ['grid', 'columns', 'rows', 'gfm'],
      },
      {
        id: 'table-align',
        label: 'Column Alignment',
        syntax: '| Left | Center | Right |\n| :--- | :---: | ---: |\n| A | B | 42 |',
        insertTemplate: '| Left | Center | Right |\n| :--- | :---: | ---: |\n| $SEL | B | 42 |',
        placeholder: 'A',
        previewHtml:
          '<table class="md-table"><thead><tr><th style="text-align:left">Left</th><th style="text-align:center">Center</th><th style="text-align:right">Right</th></tr></thead><tbody><tr><td style="text-align:left">A</td><td style="text-align:center">B</td><td style="text-align:right">42</td></tr></tbody></table>',
        preferVertical: true,
        tags: ['align', 'left', 'center', 'right', 'colon'],
      },
    ],
  },
  {
    id: 'extended',
    title: 'Extended & Escaping',
    shortTitle: 'Extended',
    items: [
      {
        id: 'footnote',
        label: 'Footnote',
        syntax: 'Markdown supports footnotes[^1].\n\n[^1]: Note text at bottom.',
        insertTemplate: '$SEL[^1]\n\n[^1]: Footnote text.',
        placeholder: 'Statement',
        previewHtml:
          '<span>Markdown supports footnotes<sup class="md-fn">1</sup>.</span><div class="md-fn-note">1. Note text at bottom.</div>',
        preferVertical: true,
        tags: ['reference', 'citation', 'sup'],
      },
      {
        id: 'details',
        label: 'Collapsible Section',
        syntax: '<details>\n<summary>Click to expand</summary>\n\nHidden details here.\n</details>',
        insertTemplate: '<details>\n<summary>$SEL</summary>\n\nHidden content.\n</details>',
        placeholder: 'Click to expand',
        previewHtml:
          '<details class="md-details"><summary>Click to expand</summary><p>Hidden details here.</p></details>',
        preferVertical: true,
        tags: ['accordion', 'toggle', 'summary', 'spoiler'],
      },
      {
        id: 'escape',
        label: 'Escape Characters',
        syntax: '\\*not italic\\* and \\# not a heading',
        insertTemplate: '\\*$SEL\\*',
        placeholder: 'literal',
        previewHtml: '<span>*not italic* and # not a heading</span>',
        preferVertical: true,
        tags: ['backslash', 'literal', 'special'],
      },
    ],
  },
];
