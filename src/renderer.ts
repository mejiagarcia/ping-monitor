import { ColorMap, StatusUpdate } from "./types";
import { ElectronAPI } from "./preload";

// Extend the Window interface for TypeScript
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

/**
 * Color mapping for connection quality categories
 */
const colors: ColorMap = {
  excelente: "#4caf50", // verde
  aceptable: "#8bc34a", // verde lima
  peligroso: "#ffc107", // amarillo
  lag: "#ff9800", // naranja
  feo: "#f44336", // rojo
  desconocido: "#9e9e9e", // gris
};

/**
 * Updates the UI with the latest status
 */
function updateStatus(data: StatusUpdate | string): void {
  const statusElement = document.getElementById("status");
  const averageElement = document.getElementById("average");

  if (!statusElement || !averageElement) {
    console.error("Required DOM elements not found");
    return;
  }

  if (typeof data === "string") {
    statusElement.innerText = data;
    averageElement.innerText = "-";
    document.body.style.backgroundColor = colors.desconocido || "#ffffff";
    return;
  }

  statusElement.innerText = data.label;
  averageElement.innerText = data.average;
  document.body.style.backgroundColor = colors[data.category] || "#ffffff";
}

/**
 * Initializes the renderer process
 */
function init(): void {
  console.log("Renderer process initialized");

  // Set up status update listener
  if (window.electronAPI) {
    window.electronAPI.onStatusUpdate((data: StatusUpdate | string) => {
      updateStatus(data);
    });
  } else {
    console.error("electronAPI not available");
  }
}

// Initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
