// Minimal Electron main process that boots Next.js and shows a desktop window.
// Dev: runs `next dev` and loads http://localhost:3000
// Prod: runs `next start` (after `next build`) and loads http://localhost:3000

const { app, BrowserWindow } = require("electron");
const path = require("path");

const PORT = parseInt(process.env.PORT || "3000", 10);
const IS_DEV = process.env.NODE_ENV !== "production";
let serverHandle = null;

async function startNextServer() {
  // Start Next.js programmatically to avoid relying on npm in PATH
  const next = require("next");
  const http = require("http");

  const nextApp = next({ dev: IS_DEV, dir: path.join(__dirname, "..") });
  const handle = nextApp.getRequestHandler();
  await nextApp.prepare();

  serverHandle = http.createServer((req, res) => handle(req, res));
  await new Promise((resolve) => serverHandle.listen(PORT, resolve));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });
  const url = `http://localhost:${PORT}`;
  win.loadURL(url);
}

app.on("ready", async () => {
  try {
    await startNextServer();
    createWindow();
  } catch (err) {
    console.error("Failed to start Next server:", err);
    app.quit();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on("quit", () => {
  if (serverHandle && serverHandle.close) {
    try {
      serverHandle.close();
    } catch {}
  }
});
