# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-03

First public release.

### Added

- Procedural maze generation (DFS, Prim, Recursive Division) with seedable RNG for reproducible levels
- Port-accuracy mechanic: each tile has an entry/exit port; a tile is walkable only when the incoming direction matches its port
- Signal-routing gameplay with undo / restart / pause / hint (optimal path via BFS)
- Live accuracy meter with per-level grade (S–F)
- Difficulty levels and maze sizes (odd dimensions, 11–99)
- Computer-solve mode: bounded BFS auto-play with a structured result (`won | truncated | loop | stuck | no-path`)
- Score persistence via localStorage (best accuracy, fastest solve, games won) with run-log revert support
- Keyboard + touch/click input, responsive canvas rendering
- Headless core engine (`src/core/`) with a clean exported API and zero DOM dependencies
- `<port-maze>` Web Component wrapper with `portmaze-win` event and `getState()` / `restart()` / `destroy()` methods
- Vitest unit-test suite covering core, UI, storage, and the Web Component
