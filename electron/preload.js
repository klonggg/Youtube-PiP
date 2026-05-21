const { contextBridge, ipcRenderer } = require("electron");

function assertBoolean(value, name) {
  if (typeof value !== "boolean") {
    throw new TypeError(`${name} must be a boolean`);
  }
}

function assertPositiveNumber(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new TypeError(`${name} must be a positive number`);
  }
}

function assertPlainObject(value, name) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${name} must be an object`);
  }
}

function assertString(value, name) {
  if (typeof value !== "string") {
    throw new TypeError(`${name} must be a string`);
  }
}

contextBridge.exposeInMainWorld("electronAPI", {
  setAlwaysOnTop(enabled) {
    assertBoolean(enabled, "enabled");
    return ipcRenderer.invoke("window:set-always-on-top", enabled);
  },

  setWindowSize(width, height) {
    assertPositiveNumber(width, "width");
    assertPositiveNumber(height, "height");
    return ipcRenderer.invoke("window:set-size", { width, height });
  },

  closeWindow() {
    return ipcRenderer.invoke("window:close");
  },

  minimizeWindow() {
    return ipcRenderer.invoke("window:minimize");
  },

  openExternal(url) {
    assertString(url, "url");
    return ipcRenderer.invoke("shell:open-external", url);
  },

  getWindowState() {
    return ipcRenderer.invoke("window:get-state");
  },

  saveWindowState(state) {
    assertPlainObject(state, "state");
    return ipcRenderer.invoke("window:save-state", state);
  }
});
