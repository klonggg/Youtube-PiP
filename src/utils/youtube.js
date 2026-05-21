const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{6,}$/;
const YOUTUBE_HOST_PATTERN = /(^|\.)youtube\.com$/;

function isValidVideoId(value) {
  return VIDEO_ID_PATTERN.test(value);
}

function getVideoIdFromPath(pathname, segmentName) {
  const segments = pathname.split("/").filter(Boolean);
  const segmentIndex = segments.indexOf(segmentName);

  if (segmentIndex === -1) {
    return null;
  }

  return segments[segmentIndex + 1] ?? null;
}

export function parseYouTubeVideoId(input) {
  const normalizedInput = typeof input === "string" ? input.trim() : "";

  if (!normalizedInput) {
    return null;
  }

  let url;

  try {
    url = new URL(normalizedInput);
  } catch {
    return null;
  }

  const hostname = url.hostname.toLowerCase();
  let videoId = null;

  if (hostname === "youtu.be") {
    videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (YOUTUBE_HOST_PATTERN.test(hostname)) {
    if (url.pathname === "/watch") {
      videoId = url.searchParams.get("v");
    } else {
      videoId =
        getVideoIdFromPath(url.pathname, "shorts") ??
        getVideoIdFromPath(url.pathname, "embed");
    }
  }

  if (!videoId || !isValidVideoId(videoId)) {
    return null;
  }

  return videoId;
}

export function buildEmbedUrl(videoId) {
  if (!isValidVideoId(videoId)) {
    return null;
  }

  const url = new URL(`https://www.youtube.com/embed/${videoId}`);
  url.searchParams.set("autoplay", "1");
  url.searchParams.set("rel", "0");
  url.searchParams.set("modestbranding", "1");
  url.searchParams.set("playsinline", "1");

  return url.toString();
}
