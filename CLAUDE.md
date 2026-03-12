# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Gravicosmo is a browser-based gravity simulation written as a single self-contained HTML file (`gravity.html`). No build system, no dependencies to install — just open the file in a browser. The UI is in French.

## How to Run

Open `gravity.html` directly in a browser. No server or build step required. The only external dependency is the `astronomy-engine` library loaded via CDN (`<script>` tag in `<head>`).

## Architecture

Everything lives in `gravity.html` — HTML structure, CSS (`<style>`), and all JavaScript (`<script>`) in one file (~1600 lines). The app has three distinct modes controlled by `currentMode`:

- **Playground** (`'playground'`): Interactive N-body gravity sandbox. Users place planets, drag to set velocity, adjust mass with scroll wheel. Uses Newtonian gravity with optional trails, merging, and gravity field grid visualization.
- **Cosmos** (`'cosmos'`): Real-time solar system visualization using NASA/JPL data via the `astronomy-engine` library. Computes heliocentric positions for all planets + Moon + Pluto. Shows real orbital positions, supports time manipulation, and displays detailed planet info panels.
- **Big Bang** (`'bigbang'`): Cosmological simulation of the universe's evolution from singularity to present day. Uses ~3000 baryonic + 800 dark matter particles with era-based progression (Planck era → inflation → nucleosynthesis → galaxy formation, etc.).

### Key Data

- `NASA_BODIES`: Contains real GM values (km³/s²) from JPL Horizons, masses, radii, and display properties for all solar system bodies.
- `BB_ERAS`: Array of 12 cosmic eras with timestamps, descriptions, and temperatures driving the Big Bang simulation progression.

### Rendering

All rendering uses a single `<canvas>` element with 2D context. Each mode has its own draw function (`drawPlayground` implicit in the main loop, `drawCosmos`, `drawBigBang`). Animation runs via `requestAnimationFrame`. The canvas auto-resizes to fill the viewport.

### Input Handling

Mouse and keyboard events are shared across modes with mode-specific branching. Scroll wheel controls mass (playground) or zoom (cosmos/bigbang). Keyboard shortcuts include Space (pause), C (clear), F (gravity field toggle), R (reset/realtime), +/- (time speed).
