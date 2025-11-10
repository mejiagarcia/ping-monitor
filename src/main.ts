import { app, BrowserWindow } from "electron";
import * as path from "path";
import * as ping from "ping";
import {
  ConnectionCategory,
  CategoryResult,
  StatusUpdate,
  PingResponse,
  PingMonitorConfig,
} from "./types";

/**
 * Configuration for the ping monitor
 */
const CONFIG: PingMonitorConfig = {
  maxRecords: 500,
  pingInterval: 1000, // 1 second
  pingHost: "google.com",
  pingTimeout: 1, // 1 second timeout
};

/**
 * Global state
 */
class PingMonitorState {
  private mainWindow: BrowserWindow | null = null;
  private records: number[] = [];
  private recordsIndex = 0;
  private pingIntervalId: NodeJS.Timeout | null = null;

  constructor(private readonly config: PingMonitorConfig) {
    this.records = new Array(config.maxRecords);
  }

  public setMainWindow(window: BrowserWindow | null): void {
    this.mainWindow = window;
  }

  public getMainWindow(): BrowserWindow | null {
    return this.mainWindow;
  }

  public addRecord(value: number): void {
    this.records[this.recordsIndex] = value;
    this.recordsIndex = (this.recordsIndex + 1) % this.config.maxRecords;
  }

  public getRecords(): number[] {
    return this.records;
  }

  public setPingInterval(intervalId: NodeJS.Timeout): void {
    this.pingIntervalId = intervalId;
  }

  public clearPingInterval(): void {
    if (this.pingIntervalId) {
      clearInterval(this.pingIntervalId);
      this.pingIntervalId = null;
    }
  }
}

const state = new PingMonitorState(CONFIG);

/**
 * Creates the main application window
 */
function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 400,
    height: 200,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
    resizable: false,
    autoHideMenuBar: true,
    frame: true,
  });

  mainWindow.setMenu(null);
  void mainWindow.loadFile(path.join(__dirname, "..", "index.html"));

  state.setMainWindow(mainWindow);

  // Clean up on window close
  mainWindow.on("closed", () => {
    state.setMainWindow(null);
  });
}

/**
 * Categorizes ping latency into quality levels
 */
export function categorize(ms: number): CategoryResult {
  if (ms < 0) {
    return {
      label: `sin datos (${ms} ms)`,
      category: ConnectionCategory.UNKNOWN,
    };
  }

  if (ms < 50) {
    return {
      label: `Internet excelente (${ms} ms)`,
      category: ConnectionCategory.EXCELLENT,
    };
  }

  if (ms >= 50 && ms <= 129) {
    return {
      label: `Internet aceptable (${ms} ms)`,
      category: ConnectionCategory.ACCEPTABLE,
    };
  }

  if (ms >= 130 && ms <= 180) {
    return {
      label: `Internet peligroso pero ok (${ms} ms)`,
      category: ConnectionCategory.DANGEROUS,
    };
  }

  if (ms >= 181 && ms <= 200) {
    return {
      label: `Internet feito, lag notable (${ms} ms)`,
      category: ConnectionCategory.LAG,
    };
  }

  return {
    label: `Internet feo, revisar (${ms} ms)`,
    category: ConnectionCategory.BAD,
  };
}

/**
 * Calculates the average from a circular buffer of records
 */
export function calculateAverage(records: number[]): number {
  if (!records || records.length === 0) {
    return 0;
  }

  let total = 0;
  let validElements = 0;

  for (const record of records) {
    if (record !== undefined && record >= 0) {
      total += record;
      validElements += 1;
    }
  }

  if (validElements === 0) {
    return 0;
  }

  return Math.floor(total / validElements);
}

/**
 * Sends status update to the renderer process
 */
function sendStatusUpdate(data: StatusUpdate | string): void {
  const mainWindow = state.getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("status-update", data);
  }
}

/**
 * Performs a single ping and processes the result
 */
async function performPing(): Promise<void> {
  console.log("=== New ping ===");

  try {
    console.log(`Starting ping to ${CONFIG.pingHost}...`);
    const res = (await ping.promise.probe(CONFIG.pingHost, {
      timeout: CONFIG.pingTimeout,
    })) as PingResponse;

    console.log("Raw response:", res);

    if (!res.alive) {
      console.warn("Host is not alive");
      sendStatusUpdate({
        label: "Host no disponible",
        category: ConnectionCategory.UNKNOWN,
        average: "Promedio: N/A",
      });
      return;
    }

    const ms = Number(res.time);

    if (isNaN(ms) || ms < 0) {
      console.warn("Invalid ping time received:", res.time);
      sendStatusUpdate({
        label: "Datos inválidos",
        category: ConnectionCategory.UNKNOWN,
        average: "Promedio: N/A",
      });
      return;
    }

    console.log("Measured time:", ms);

    const { label, category } = categorize(ms);
    state.addRecord(ms);

    const average = calculateAverage(state.getRecords());

    sendStatusUpdate({
      label,
      category,
      average: `Promedio: ${average}ms`,
    });
  } catch (err) {
    console.error("Error performing ping:", err);
    sendStatusUpdate({
      label: "Error en ping",
      category: ConnectionCategory.UNKNOWN,
      average: "Promedio: N/A",
    });
  }
}

/**
 * Starts the ping monitoring loop
 */
function startPingLoop(): void {
  const intervalId = setInterval(() => {
    void performPing();
  }, CONFIG.pingInterval);

  state.setPingInterval(intervalId);

  // Perform initial ping immediately
  void performPing();
}

/**
 * Stops the ping monitoring loop
 */
function stopPingLoop(): void {
  state.clearPingInterval();
}

/**
 * Initialize the application
 * Only runs when not in test mode
 */
export function initializeApp(): void {
  app
    .whenReady()
    .then(() => {
      createWindow();
      console.log("App ready and window created");

      // Auto-start on Windows/macOS
      app.setLoginItemSettings({
        openAtLogin: true,
        path: app.getPath("exe"),
      });

      app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          createWindow();
        }
      });

      startPingLoop();
    })
    .catch((err) => {
      console.error("Failed to initialize app:", err);
      app.quit();
    });

  /**
   * Quit when all windows are closed
   */
  app.on("window-all-closed", () => {
    stopPingLoop();
    if (process.platform !== "darwin") {
      app.quit();
    }
  });

  /**
   * Clean up before quit
   */
  app.on("will-quit", () => {
    stopPingLoop();
  });
}

// Only initialize if not in test environment
if (process.env.NODE_ENV !== "test" && require.main === module) {
  initializeApp();
}
