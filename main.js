const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const ping = require("ping");

let mainWindow;
const MAX_SIZE = 500;
const records = new Array(MAX_SIZE);
let recordsIndex = 0;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 200,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
    resizable: false,
    autoHideMenuBar: true, // <--- oculta la barra de menú
    frame: true, // puedes poner false si quieres ventana sin bordes ni barra
  });

  mainWindow.setMenu(null); // <--- elimina cualquier menú que quede

  mainWindow.loadFile("index.html");
}

app.whenReady().then(() => {
  createWindow();
  console.log("App lista y ventana creada.");

  // Auto-start en Windows/macOS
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

function addAverageRecord(value) {
  records[recordsIndex] = value;
  recordsIndex = (recordsIndex + 1) % MAX_SIZE;
}

function startPingLoop() {
  setInterval(async () => {
    console.log("=== Nuevo ping ===");
    try {
      console.log("Iniciando ping a google.com...");
      const res = await ping.promise.probe("google.com", { timeout: 1 });
      console.log("Respuesta raw:", res);

      let ms = Number(res.time);
      console.log("Tiempo medido:", ms);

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
      console.error("Error haciendo ping:", err);
      if (mainWindow) {
        mainWindow.webContents.send("status-update", "sin datos");
      }
    }
  }, 1000);
}
