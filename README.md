# YouTube PiP Electron

Small Electron app for opening a YouTube link in a floating picture-in-picture style window.

## Features

- Paste a YouTube URL and open it in an embedded player.
- Always-on-top Electron window.
- Native macOS titlebar for moving, resizing, minimizing, and closing.
- Dark mode UI.
- Compact player view with a small back button.
- Supports common YouTube URL formats:
  - `https://www.youtube.com/watch?v=VIDEO_ID`
  - `https://youtu.be/VIDEO_ID`
  - `https://www.youtube.com/shorts/VIDEO_ID`
  - `https://www.youtube.com/embed/VIDEO_ID`

## Requirements

- Node.js
- npm

Current development environment used Node `18.19.0`. Some dependencies warn that Node 20+ is preferred, but the current app builds successfully.

## Install

```bash
npm install
```

## Development

```bash
npm run dev
```

This starts Vite and Electron together.

## Tests

Run the YouTube URL parser checks:

```bash
npm run test:parser
```

## Build Renderer

```bash
npm run build
```
