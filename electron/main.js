const { app, BrowserWindow, ipcMain, nativeTheme, shell } = require("electron");
const path = require("node:path");

const isDev = !app.isPackaged;
const DEV_SERVER_URL = "http://127.0.0.1:5173";
const MIN_WINDOW_WIDTH = 320;
const MIN_WINDOW_HEIGHT = 180;
const DEFAULT_WINDOW_STATE = {
  isAlwaysOnTop: true,
  width: 480,
  height: 320
};
const ALLOWED_EXTERNAL_HOSTS = new Set(["www.youtube.com", "youtube.com", "youtu.be"]);
const ALLOWED_APP_ORIGINS = new Set([DEV_SERVER_URL]);

let mainWindow = null;
let windowState = { ...DEFAULT_WINDOW_STATE };

function getMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return null;
  }

  return mainWindow;
}

async function runIpcAction(action) {
  try {
    const data = await action();
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

function assertMainWindow() {
  const window = getMainWindow();

  if (!window) {
    throw new Error("Main window is not available");
  }

  return window;
}

function normalizeWindowSize(size) {
  const width = Number(size?.width);
  const height = Number(size?.height);

  if (!Number.isFinite(width)) {
    throw new TypeError("width must be a number");
  }

  if (!Number.isFinite(height)) {
    throw new TypeError("height must be a number");
  }

  return {
    width: Math.max(Math.round(width), MIN_WINDOW_WIDTH),
    height: Math.max(Math.round(height), MIN_WINDOW_HEIGHT)
  };
}

function assertAllowedExternalUrl(rawUrl) {
  const url = new URL(rawUrl);

  if (url.protocol !== "https:" || !ALLOWED_EXTERNAL_HOSTS.has(url.hostname)) {
    throw new Error("Only YouTube HTTPS links can be opened externally");
  }

  return url.toString();
}

function isAllowedAppNavigation(rawUrl) {
  if (!rawUrl) {
    return false;
  }

  if (!isDev && rawUrl.startsWith("file://")) {
    return true;
  }

  try {
    const url = new URL(rawUrl);
    return isDev && ALLOWED_APP_ORIGINS.has(url.origin);
  } catch {
    return false;
  }
}

function createWindow() {
  const window = new BrowserWindow({
    title: "YouTube PiP",
    width: 480,
    height: 320,
    minWidth: 320,
    minHeight: 180,
    frame: true,
    resizable: true,
    alwaysOnTop: true,
    backgroundColor: "#111317",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: true 
    }
  });

  mainWindow = window;

  window.setAlwaysOnTop(true, "screen-saver");

  if (typeof window.setMovable === "function") {
    window.setMovable(true);
  }

  if (typeof window.setVisibleOnAllWorkspaces === "function") {
    window.setVisibleOnAllWorkspaces(true);
  }

  window.once("ready-to-show", () => {
    if (!window.isDestroyed()) {
      window.show();
    }
  });

  const loadPromise = isDev
    ? window.loadURL(DEV_SERVER_URL)
    : window.loadFile(path.join(__dirname, "../dist/index.html"));

  loadPromise.catch((error) => {
    console.error("Failed to load Electron window:", error);
  });

  window.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedAppNavigation(url)) {
      event.preventDefault();
    }
  });

  window.webContents.setWindowOpenHandler(() => {
    return { action: "deny" };
  });

  window.on("closed", () => {
    if (mainWindow === window) {
      mainWindow = null;
    }
  });

  return window;
}

function registerIpcHandlers() {
  ipcMain.handle("window:set-always-on-top", (_event, enabled) =>
    runIpcAction(() => {
      if (typeof enabled !== "boolean") {
        throw new TypeError("enabled must be a boolean");
      }

      const window = assertMainWindow();
      window.setAlwaysOnTop(enabled, "screen-saver");
      windowState = { ...windowState, isAlwaysOnTop: enabled };

      return { isAlwaysOnTop: enabled };
    })
  );

  ipcMain.handle("window:set-size", (_event, size) =>
    runIpcAction(() => {
      const window = assertMainWindow();
      const nextSize = normalizeWindowSize(size);

      window.setSize(nextSize.width, nextSize.height, true);
      windowState = { ...windowState, ...nextSize };

      return nextSize;
    })
  );

  ipcMain.handle("window:close", () =>
    runIpcAction(() => {
      const window = assertMainWindow();
      window.close();
      return null;
    })
  );

  ipcMain.handle("window:minimize", () =>
    runIpcAction(() => {
      const window = assertMainWindow();
      window.minimize();
      return null;
    })
  );

  ipcMain.handle("shell:open-external", (_event, rawUrl) =>
    runIpcAction(async () => {
      if (typeof rawUrl !== "string") {
        throw new TypeError("url must be a string");
      }

      const url = assertAllowedExternalUrl(rawUrl);
      await shell.openExternal(url);

      return { url };
    })
  );

  ipcMain.handle("window:get-state", () =>
    runIpcAction(() => {
      const window = getMainWindow();

      if (!window) {
        return { ...windowState };
      }

      const [width, height] = window.getSize();
      return { ...windowState, width, height };
    })
  );

  ipcMain.handle("window:save-state", (_event, state) =>
    runIpcAction(() => {
      if (state === null || typeof state !== "object" || Array.isArray(state)) {
        throw new TypeError("state must be an object");
      }

      windowState = { ...windowState, ...state };

      return { ...windowState };
    })
  );
}

app.whenReady().then(() => {
  nativeTheme.themeSource = "dark";
  registerIpcHandlers();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
