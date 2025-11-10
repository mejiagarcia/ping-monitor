/**
 * Mock implementation of Electron for testing
 */

export const app = {
  whenReady: jest.fn().mockResolvedValue(undefined),
  on: jest.fn(),
  quit: jest.fn(),
  getPath: jest.fn().mockReturnValue("/mock/path"),
  setLoginItemSettings: jest.fn(),
};

export class BrowserWindow {
  webContents = {
    send: jest.fn(),
  };

  static getAllWindows = jest.fn().mockReturnValue([]);

  constructor(public options: Record<string, unknown>) {}

  loadFile = jest.fn().mockResolvedValue(undefined);
  setMenu = jest.fn();
  isDestroyed = jest.fn().mockReturnValue(false);
  on = jest.fn();
}

export const ipcMain = {
  on: jest.fn(),
  handle: jest.fn(),
};

export const ipcRenderer = {
  on: jest.fn(),
  send: jest.fn(),
  invoke: jest.fn(),
};

export const contextBridge = {
  exposeInMainWorld: jest.fn(),
};
