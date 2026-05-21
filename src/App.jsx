import { useEffect, useMemo, useState } from "react";
import { WINDOW_SIZES } from "./constants/windowSizes.js";
import { buildEmbedUrl, parseYouTubeVideoId } from "./utils/youtube.js";

const electronAPI = window.electronAPI;
const STORAGE_KEYS = {
  alwaysOnTop: "youtube-pip:isAlwaysOnTop",
  currentSize: "youtube-pip:currentSize",
  lastUrl: "youtube-pip:lastUrl",
  lastVideoId: "youtube-pip:lastVideoId",
  windowHeight: "youtube-pip:windowHeight",
  windowWidth: "youtube-pip:windowWidth"
};

function getStorageValue(key, fallbackValue = "") {
  try {
    return window.localStorage.getItem(key) ?? fallbackValue;
  } catch {
    return fallbackValue;
  }
}

function setStorageValue(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Persistence should not block the player.
  }
}

function getInitialAlwaysOnTop() {
  const savedValue = getStorageValue(STORAGE_KEYS.alwaysOnTop, "true");

  if (savedValue === "false") {
    return false;
  }

  return true;
}

function getInitialSizePreset() {
  const savedValue = getStorageValue(STORAGE_KEYS.currentSize, "medium");

  if (Object.hasOwn(WINDOW_SIZES, savedValue)) {
    return savedValue;
  }

  return "medium";
}

function getIpcError(result, fallbackMessage) {
  if (result && !result.ok) {
    return result.error || fallbackMessage;
  }

  return "";
}

function App() {
  const [urlInput, setUrlInput] = useState(() => getStorageValue(STORAGE_KEYS.lastUrl));
  const [videoId, setVideoId] = useState(null);
  const [error, setError] = useState("");
  const [embedWarning, setEmbedWarning] = useState("");
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(getInitialAlwaysOnTop);
  const [viewMode, setViewMode] = useState("input");
  const [currentSize, setCurrentSize] = useState(getInitialSizePreset);
  const [isBackButtonDimmed, setIsBackButtonDimmed] = useState(false);

  const embedUrl = useMemo(() => {
    return videoId ? buildEmbedUrl(videoId) : null;
  }, [videoId]);
  const watchUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : null;

  useEffect(() => {
    async function restoreWindowState() {
      const size = WINDOW_SIZES[currentSize];

      await electronAPI?.setAlwaysOnTop?.(isAlwaysOnTop);

      if (size) {
        await electronAPI?.setWindowSize?.(size.width, size.height);
      }
    }

    restoreWindowState();
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const nextVideoId = parseYouTubeVideoId(urlInput);

    if (!urlInput.trim()) {
      setError("Nhap link YouTube truoc.");
      return;
    }

    if (!nextVideoId) {
      setError("Link YouTube khong hop le.");
      return;
    }

    setVideoId(nextVideoId);
    setIsBackButtonDimmed(false);
    setEmbedWarning("Video nay co the khong cho nhung neu man hinh phat bi loi.");
    setStorageValue(STORAGE_KEYS.lastUrl, urlInput.trim());
    setStorageValue(STORAGE_KEYS.lastVideoId, nextVideoId);
    setViewMode("player");
  }

  function handleChangeLink() {
    setVideoId(null);
    setIsBackButtonDimmed(false);
    setError("");
    setViewMode("input");
  }

  useEffect(() => {
    if (viewMode !== "player") {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setIsBackButtonDimmed(true);
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [viewMode, videoId]);

  async function handleToggleAlwaysOnTop() {
    const nextValue = !isAlwaysOnTop;
    setIsAlwaysOnTop(nextValue);
    setStorageValue(STORAGE_KEYS.alwaysOnTop, nextValue);

    const result = await electronAPI?.setAlwaysOnTop?.(nextValue);
    const message = getIpcError(result, "Khong the doi trang thai always on top.");

    if (message) {
      setIsAlwaysOnTop(!nextValue);
      setStorageValue(STORAGE_KEYS.alwaysOnTop, !nextValue);
      setError(message);
      return;
    }

    setError("");
  }

  async function handleSetSize(sizeName) {
    const size = WINDOW_SIZES[sizeName];

    if (!size) {
      return;
    }

    const previousSize = currentSize;
    setCurrentSize(sizeName);
    setStorageValue(STORAGE_KEYS.currentSize, sizeName);
    setStorageValue(STORAGE_KEYS.windowWidth, size.width);
    setStorageValue(STORAGE_KEYS.windowHeight, size.height);

    const result = await electronAPI?.setWindowSize?.(size.width, size.height);
    const message = getIpcError(result, "Khong the doi kich thuoc cua so.");

    if (message) {
      setCurrentSize(previousSize);
      setStorageValue(STORAGE_KEYS.currentSize, previousSize);
      setStorageValue(STORAGE_KEYS.windowWidth, WINDOW_SIZES[previousSize].width);
      setStorageValue(STORAGE_KEYS.windowHeight, WINDOW_SIZES[previousSize].height);
      setError(message);
      return;
    }

    setError("");
  }

  async function handleOpenInYouTube() {
    if (!watchUrl) {
      return;
    }

    const result = await electronAPI?.openExternal?.(watchUrl);
    const message = getIpcError(result, "Khong the mo YouTube trong browser.");

    if (message) {
      setError(message);
      return;
    }

    setError("");
  }

  return (
    <main className="app-shell">
      {viewMode === "input" ? (
        <section className="starter-view">
          <div className="input-panel">
            <div className="input-copy">
              <h1>YouTube PiP</h1>
              <p>Paste a YouTube link.</p>
            </div>

            <form className="url-form no-drag" onSubmit={handleSubmit}>
              <input
                aria-label="YouTube URL"
                placeholder="https://youtu.be/..."
                autoFocus
                spellCheck="false"
                type="text"
                value={urlInput}
                onChange={(event) => setUrlInput(event.target.value)}
              />
              <button type="submit" disabled={!urlInput.trim()}>
                Play
              </button>
            </form>
          </div>

          {error ? <p className="error-text">{error}</p> : null}
        </section>
      ) : (
        <section className="player-view">
          <div
            className="player-frame"
            onMouseEnter={() => setIsBackButtonDimmed(false)}
            onMouseLeave={() => setIsBackButtonDimmed(true)}
          >
            <button
              className={`player-back-button ${isBackButtonDimmed ? "is-dimmed" : ""}`}
              type="button"
              aria-label="Back to URL input"
              title="Back"
              onClick={handleChangeLink}
            >
              ←
            </button>

            {embedUrl ? (
              <iframe
                className="player-iframe"
                title="YouTube player"
                src={embedUrl}
                width="100%"
                height="100%"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                onLoad={() => setEmbedWarning("")}
                onError={() => setEmbedWarning("Video nay co the khong cho nhung.")}
              />
            ) : (
              <p>Video dang duoc chuan bi.</p>
            )}

            {embedWarning ? <p className="player-warning">{embedWarning}</p> : null}
            {error ? <p className="player-error error-text">{error}</p> : null}
          </div>
        </section>
      )}
    </main>
  );
}

export default App;
