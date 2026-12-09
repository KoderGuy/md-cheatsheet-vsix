import { mountCheatsheetApp } from './shared/cheatsheetApp';
import { StyleSettings } from './shared/styleEngine';

interface VsCodeApi {
  postMessage: (message: unknown) => void;
  getState: () => Partial<StyleSettings> | undefined;
  setState: (state: StyleSettings) => void;
}

declare function acquireVsCodeApi(): VsCodeApi;

const vscode = acquireVsCodeApi();
const savedState = vscode.getState();

const controller = mountCheatsheetApp(
  {
    canInsert: true,
    insertLabel: 'Insert',
    copyText: async (text: string) => {
      vscode.postMessage({ type: 'copyText', text });
      return true;
    },
    onInsertItem: (item) => {
      vscode.postMessage({
        type: 'insertItem',
        itemId: item.id,
        label: item.label,
        insertTemplate: item.insertTemplate,
        placeholder: item.placeholder,
      });
    },
    onOpenLink: (url: string) => {
      vscode.postMessage({ type: 'openExternal', url });
    },
    onSaveStyle: (settings: StyleSettings) => {
      vscode.setState(settings);
      vscode.postMessage({ type: 'saveStyle', settings });
    },
    onExportCss: (css: string, settings: StyleSettings) => {
      vscode.postMessage({ type: 'copyCss', css, settings });
      return true;
    },
  },
  savedState
);

window.addEventListener('message', (event: MessageEvent) => {
  const msg = event.data as
    | { type: 'initStyle'; settings?: Partial<StyleSettings> }
    | { type: 'setFilter'; query?: string; category?: string }
    | undefined;
  if (!msg) return;
  if (msg.type === 'initStyle' && msg.settings) {
    controller.applyStyle(msg.settings, false);
  } else if (msg.type === 'setFilter') {
    controller.setFilter(msg.query, msg.category);
  }
});

// Ask host for persisted settings once mounted
vscode.postMessage({ type: 'ready' });
