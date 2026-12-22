import type { TelemetryState, WebviewMessage } from '../../types';

interface Boot {
  state: Partial<TelemetryState>;
  /** Opened in a normal browser by preview-server.js: there is no extension behind the page. */
  standalone: boolean;
}
interface VsCodeApi {
  postMessage(message: WebviewMessage): void;
  getState?(): any;
  setState?(state: unknown): void;
}
declare const acquireVsCodeApi: undefined | (() => VsCodeApi);

export const boot: Boot = (window as any).KAFGIR;

let previewHandler: (message: WebviewMessage) => void = () => undefined;
/** Answers messages in the standalone preview, where no extension is listening. */
export const onPreviewMessage = (handler: typeof previewHandler): void => {
  previewHandler = handler;
};

export const vscode: VsCodeApi =
  typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : { postMessage: (m) => previewHandler(m) };
