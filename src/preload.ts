import { contextBridge, ipcRenderer, IpcRendererEvent } from "electron";
import { StatusUpdate } from "./types";

/**
 * Electron API exposed to the renderer process
 */
export interface ElectronAPI {
  onStatusUpdate: (callback: (data: StatusUpdate | string) => void) => void;
}

/**
 * Expose protected methods that allow the renderer process to use
 * ipcRenderer without exposing the entire object
 */
contextBridge.exposeInMainWorld("electronAPI", {
  onStatusUpdate: (callback: (data: StatusUpdate | string) => void) => {
    ipcRenderer.on("status-update", (_event: IpcRendererEvent, data: StatusUpdate | string) => {
      callback(data);
    });
  },
} as ElectronAPI);

// Extend the Window interface for TypeScript
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
