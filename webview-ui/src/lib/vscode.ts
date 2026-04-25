export interface VsCodeAPI {
  postMessage: (message: unknown) => void;
}

let _vscode: VsCodeAPI | null = null;

export function getVsCodeApi(): VsCodeAPI | null {
  if (_vscode) return _vscode;

  const maybeAcquire = (globalThis as { acquireVsCodeApi?: () => VsCodeAPI })
    .acquireVsCodeApi;

  if (typeof maybeAcquire !== "function") return null;

  try {
    _vscode = maybeAcquire();
    return _vscode;
  } catch {
    return null;
  }
}
