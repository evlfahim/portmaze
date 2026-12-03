# PortMaze

> A browser maze where every tile is a source port: you win by routing a signal through accurately-aligned ports, and only tiles whose ports match your incoming direction are walkable.

Task: PortMaze: browser maze where source-port accuracy decides which tiles are walkable; better than generic mazes by making source-port accuracy the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Astray (WebGL/Box2dWeb physics maze) — PortMaze is lighter, deterministic, and makes port accuracy the core mechanic instead of physics
- pblinux/maze (Flutter custom painter) — PortMaze runs in any browser with zero app-store/engine dependency
- richenyunqi/Maze-game (Java desktop) — PortMaze is web-native with algorithm choice and a live accuracy score
- Dobiasd/Maze (mouse precision) — PortMaze adds port-alignment logic on top of precision, not just click accuracy
- microsoft/Windows-appsample-marble-maze (3D DirectX) — PortMaze is 2D, fast, and portable as a plugin
- knightyun/maze-game (HTML online) — PortMaze goes beyond static HTML with a testable core engine and scoring

## Features
- Procedural maze generation (DFS, Prim, Recursive Division) with seedable RNG for reproducible levels
- Port-accuracy mechanic: each tile has an entry/exit port; tiles are walkable only when your incoming direction matches the tile's port
- Signal-routing gameplay: move the signal tile-to-tile; misaligned ports block or bounce the signal
- Live accuracy meter: percentage of correct port connections vs. total attempts, with per-level grade
- Multiple difficulty levels and maze sizes (odd dimensions, 11–99)
- Undo/restart, pause, and hint (show optimal path) controls
- Keyboard + touch/click input, responsive canvas rendering
- Score persistence via localStorage (best accuracy, fastest solve)
- Headless core engine (pure TypeScript, no DOM) with unit tests, so it can be wrapped as a plugin
- Optional computer-solve mode that plays the maze and shows the accuracy it achieves

## Stack
TypeScript + Vite + plain Canvas (no paid services, no heavy engine); core logic in a framework-free module; tests with Vitest; runs locally via `npm run dev`

## Becoming a plugin
Core engine (maze gen, port validation, accuracy scoring) lives in `src/core/` with zero DOM dependencies and a clean exported API (`generateMaze`, `validatePort`, `scoreRun`). To wrap as a plugin: expose it as an ES module/npm package, or embed the canvas app in an iframe/Web Component (`<port-maze>`) inside any host page; the host passes a seed and receives accuracy events via callbacks.

## Steps
- [x] 1. Initialize project: npm init, install Vite + TypeScript + Vitest, add `npm test` script
- [x] 2. Write core maze generator (DFS/Prim/Recursive Division) with seeded RNG; add unit tests for connectivity and odd dimensions
- [x] 3. Implement port model: each tile has entry/exit directions; write `validatePort(tile, incomingDir)` with unit tests
- [x] 4. Implement signal-routing game loop: move signal, block/bounce on misaligned ports, track attempts and correct connections
- [x] 5. Implement accuracy scoring: accuracy = correct ports / total attempts; per-level grade; unit tests
- [x] 6. Build canvas renderer: draw maze, ports, signal, and accuracy HUD; responsive resize
- [x] 7. Add input handling: arrow keys, click/touch, undo, restart, pause, hint (optimal path via BFS)
- [x] 8. Add computer-solve mode: BFS path playback with accuracy readout
- [x] 9. Add localStorage persistence for best accuracy and fastest solve; unit-test the storage adapter
- [x] 10. Add difficulty/size/algorithm settings panel (11–99 odd dims, 3 algorithms)
- [x] 11. Wire settings + game loop into a single `App` component; verify full playthrough manually
- [x] 12. Extract core into a plugin-ready module (`src/core/index.ts`) with documented API and a Web Component wrapper
- [x] 13. Write README: how to run locally, how to run tests, how to embed/wrap as a plugin
- [x] 14. Redesign port validation so a maze is solvable (e.g., constrain entry ports to the maze path or make exit ports constrain movement) and verify win rate across seeds.
- [x] 15. Fix Web Component double attachShadow in attributeChangedCallback/connectedCallback and add a regression test for attribute changes after mount.
- [ ] 16. Align input handling with README (add P for pause or fix docs) and make hint/optimalPath respect port walkability.
- [ ] 17. Make computerSolve fail cleanly (bounded playback, clear won=false signal) and fix undo/win/timer recording so re-winning after undo is consistent.
