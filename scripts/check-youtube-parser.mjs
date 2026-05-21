import fs from "node:fs/promises";

const source = await fs.readFile(new URL("../src/utils/youtube.js", import.meta.url), "utf8");
const moduleUrl = `data:text/javascript;charset=utf-8,${encodeURIComponent(source)}`;
const { buildEmbedUrl, parseYouTubeVideoId } = await import(moduleUrl);

const validCases = [
  ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  [" https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s ", "dQw4w9WgXcQ"],
  ["https://youtu.be/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ"],
  ["https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ["https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1", "dQw4w9WgXcQ"]
];

const invalidCases = [
  "",
  "not a url",
  "https://example.com/watch?v=dQw4w9WgXcQ",
  "https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ",
  "https://www.youtube.com/watch",
  "https://www.youtube.com/watch?v=!"
];

for (const [input, expected] of validCases) {
  const actual = parseYouTubeVideoId(input);

  if (actual !== expected) {
    throw new Error(`Expected ${expected}, got ${actual} for ${input}`);
  }
}

for (const input of invalidCases) {
  const actual = parseYouTubeVideoId(input);

  if (actual !== null) {
    throw new Error(`Expected null, got ${actual} for ${input}`);
  }
}

const embedUrl = buildEmbedUrl("dQw4w9WgXcQ");
const expectedParams = ["autoplay=1", "rel=0", "modestbranding=1", "playsinline=1"];

if (!embedUrl.startsWith("https://www.youtube.com/embed/dQw4w9WgXcQ?")) {
  throw new Error(`Unexpected embed URL: ${embedUrl}`);
}

for (const param of expectedParams) {
  if (!embedUrl.includes(param)) {
    throw new Error(`Missing embed param ${param}`);
  }
}

console.log("YouTube parser checks passed");
