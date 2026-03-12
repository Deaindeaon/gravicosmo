# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Gravicosmo is a browser-based gravity simulation. The UI is in French. No build system, no dependencies to install — just open `gravity.html` in a browser (requires a local server or serving over HTTP since scripts are loaded from separate files).

## How to Run

Serve the project directory with any HTTP server (e.g. `npx serve`, `python -m http.server`, VS Code Live Server) and open `gravity.html`. The only external dependency is the `astronomy-engine` library loaded via CDN.

## Architecture

The project is split into `gravity.html` (HTML + CSS) and 7 JavaScript files in `js/`:

```
gravity.html          — HTML structure, CSS styles, script imports
js/
  data.js             — Constants & data (NASA_BODIES, BB_ERAS, COLORS, G, SOFTENING)
  state.js            — All shared mutable state & DOM references (canvas, ctx, mode, bodies, bb, etc.)
  cosmos.js           — Cosmos mode: computeCosmosPositions, drawCosmos, updateInfoPanel, prefillTrails, getBodyAtScreen
  bigbang.js          — Big Bang mode: initBigBang, updateBigBang, drawBigBang, era/temp/formatting helpers
  playground.js       — Playground mode: Body class, addBody, updatePlayground, drawPlayground, drawGrid, drawGravityField
  main.js             — Main loop (requestAnimationFrame), setMode(), demo scene initialization
  input.js            — All event listeners: mouse, keyboard, wheel, button clicks
```

Scripts are loaded in order via `<script>` tags (not ES modules) — all functions and variables are global. The load order matters: `data → state → cosmos → bigbang → playground → main → input`.

### Three Modes

Controlled by global `currentMode`:

- **Playground** (`'playground'`): Interactive N-body gravity sandbox. Users place planets, drag to set velocity, adjust mass with scroll wheel. Uses Newtonian gravity with optional trails, merging, and gravity field grid visualization.
- **Cosmos** (`'cosmos'`): Real-time solar system visualization using NASA/JPL data via the `astronomy-engine` library. Computes heliocentric positions for all planets + Moon + Pluto. Shows real orbital positions, supports time manipulation, and displays detailed planet info panels.
- **Big Bang** (`'bigbang'`): Cosmological simulation of the universe's evolution from singularity to present day. Uses ~3000 baryonic + 800 dark matter particles with era-based progression (Planck era → inflation → nucleosynthesis → galaxy formation, etc.).

### Key Data

- `NASA_BODIES`: Contains real GM values (km³/s²) from JPL Horizons, masses, radii, and display properties for all solar system bodies.
- `BB_ERAS`: Array of 12 cosmic eras with timestamps, descriptions, and temperatures driving the Big Bang simulation progression.

### Rendering

All rendering uses a single `<canvas>` element with 2D context. Each mode has its own draw function (`drawPlayground`, `drawCosmos`, `drawBigBang`). Animation runs via `requestAnimationFrame`. The canvas auto-resizes to fill the viewport.

### Input Handling

Mouse and keyboard events are shared across modes with mode-specific branching in `input.js`. Scroll wheel controls mass (playground) or zoom (cosmos/bigbang). Keyboard shortcuts include Space (pause), C (clear), F (gravity field toggle), R (reset/realtime), +/- (time speed).
