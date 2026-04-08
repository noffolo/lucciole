# Lucciole - Generative Typography Tool

## Architecture & Stack
- **Vanilla Setup**: No bundler, no package manager, no build step. Just plain HTML/CSS/JS.
- **Dependencies**: Loaded via CDN in `index.html` (`p5.js`, `opentype.js`, `FileSaver.js`).
- **Dev Server**: Run any basic local server to test (e.g., `python3 -m http.server` or `npx serve .`).

## Core Mechanics
- **Text to Particles**: The system renders text onto a hidden offscreen buffer (`hitMap` using `createGraphics`). `findParticlesInPixels()` then scans the buffer for alpha pixels (>128) to determine spawn coordinates for `Firefly` instances.
- **Rendering**: Particles (`Firefly` class) are drawn onto the `mainCanvas`. Trail rendering uses a `history` array to draw continuous lines rather than isolated dots.
- **Animation Physics**: Handled in `Firefly.update()`. Combines noise-based directional flow and random wiggle.
- **Exporting**: Video export uses standard `MediaRecorder` API via `mainCanvas.captureStream()`. SVG export builds raw SVG strings manually. Image export uses `p5.js` `saveCanvas()`.

## Important Quirks
- Since the system relies on p5's `loadPixels()` and hidden graphics contexts, performance is tied to `state.canvasW`, `state.canvasH`, and `state.particleCount`.
- The `hitMap` context uses `willReadFrequently: true` to optimize pixel extraction. Avoid excessive re-renders of the typography unless text, font, or canvas sizes change.