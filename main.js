const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const ping = require("ping");

// Global variables
let mainWindow;
const MAX_SIZE = 500;
const records = new Array(MAX_SIZE);
let recordsIndex = 0;

// Main window creation
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 200,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
    resizable: false,
    autoHideMenuBar: true,
    frame: true,
  });

  mainWindow.setMenu(null);
  mainWindow.loadFile("index.html");
}

// App initialization
app.whenReady().then(() => {
  createWindow();
  console.log("App ready and window created");

  // Auto-start on Windows/macOS
  app.setLoginItemSettings({
    openAtLogin: true,
    path: app.getPath("exe"),
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  startPingLoop();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// Internet quality categorization
function categorize(ms) {
  if (ms < 50)
    return { label: `Internet excelente (${ms} ms)`, category: "excelente" };
  if (ms >= 51 && ms <= 99)
    return { label: `Internet aceptable (${ms} ms)`, category: "aceptable" };
  if (ms >= 100 && ms <= 129)
    return { label: `Internet aceptable (${ms} ms)`, category: "aceptable" };
  if (ms >= 130 && ms <= 180)
    return {
      label: `Internet peligroso pero ok (${ms} ms)`,
      category: "peligroso",
    };
  if (ms >= 181 && ms <= 200)
    return { label: `Internet feito, lag notable (${ms} ms)`, category: "lag" };
  if (ms > 200)
    return { label: `Internet feo, revisar (${ms} ms)`, category: "feo" };
  return { label: `sin datos (${ms} ms)`, category: "desconocido" };
}

// Calculate rolling average from circular buffer
function calculateAverage(records) {
  if (!records.length) return null;

  let total = 0;
  let elements = 0;

  for (const record of records) {
    if (record >= 0) {
      total += record;
      elements += 1;
    }
  }

  return Math.floor(total / elements || 0);
}

// Add new record to circular buffer
function addAverageRecord(value) {
  records[recordsIndex] = value;
  recordsIndex = (recordsIndex + 1) % MAX_SIZE;
}

// Main ping monitoring loop
function startPingLoop() {
  setInterval(async () => {
    console.log("=== New ping ===");
    try {
      console.log("Starting ping to google.com...");
      const res = await ping.promise.probe("google.com", { timeout: 1 });
      console.log("Raw response:", res);

      let ms = Number(res.time);
      console.log("Measured time:", ms);

      const { label, category } = categorize(ms);
      addAverageRecord(ms);

      if (mainWindow) {
        mainWindow.webContents.send("status-update", {
          label,
          category,
          average: `Promedio: ${calculateAverage(records)}ms`,
        });
      }
    } catch (err) {
      console.error("Error doing ping:", err);
      if (mainWindow) {
        mainWindow.webContents.send("status-update", "sin datos");
      }
    }
  }, 1000);
}
