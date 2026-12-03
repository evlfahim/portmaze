# PortMaze

A browser maze where every tile is a source port: you win by routing a signal through accurately-aligned ports, and only tiles whose ports match your incoming direction are walkable.

## Why it is better than generic mazes

- **Port accuracy is the mechanic**, not just pathfinding — each tile has an entry/exit port, and a tile is walkable only when your incoming direction matches its port.
- **Deterministic & testable** — seeded RNG, pure TypeScript core with zero DOM dependencies, and a full unit-test suite.
- **Web-native** — runs in any browser with no engine or app-store dependency; ships as an ES module / Web Component plugin.

## Features

- Procedural maze generation (DFS, Prim, Recursive Division) with seedable RNG
- Port-accuracy mechanic: entry/exit ports per tile; misaligned ports block the signal
- Signal-routing gameplay with undo / restart / pause / hint (optimal path via BFS)
- Live accuracy meter: correct port connections / total attempts, with per-level grade (S–F)
- Difficulty levels and maze sizes (odd dimensions, 11–99)
- Computer-solve mode: BFS auto-play with live accuracy readout
- Score persistence via localStorage (best accuracy, fastest solve, games won)
- Keyboard + touch/click input, responsive canvas rendering
- Headless core engine (`src/core/`) with a clean exported API

## Requirements

- Node.js 20+ (developed on Node 22)

## Run locally

```bash
npm install
npm run dev        # starts the Vite dev server (default http://localhost:5173)
```

Production build:

```bash
npm run build      # type-checks (tsc --noEmit) then bundles with Vite
npm run preview    # serve the production build locally
```

## Run tests

```bash
npm test           # vitest run (full suite)
npm run test:watch # watch mode
```

## Controls

- Arrow keys / WASD — move the signal
- Click / tap a tile — move toward it
- `U` — undo · `R` — restart · `P` — pause · `H` — hint (optimal path) · `C` — computer solve

## Embedding / wrapping as a plugin

The core engine lives in `src/core/` with zero DOM dependencies and is exported as an ES module (`src/core/index.ts`).

### As an ES module

```ts
import {
  generateMaze, assignPorts, createGame, moveSignal,
  scoreRun, computerSolve, optimalPath,
} from 'portmaze/core';

const maze = generateMaze({ cols: 21, rows: 21, algorithm: 'dfs', seed: 42 });
const tiles = assignPorts(maze, 42);
let state = createGame(maze, tiles);
state = moveSignal(state, 'right');
const score = scoreRun(state); // { accuracy, grade, correct, attempts, won }
```

### As a Web Component

```html
<script type="module">
  import './src/ui/web-component.ts'; // or the built bundle
</script>
<port-maze seed="42" cols="21" rows="21" algorithm="dfs" difficulty="medium"></port-maze>
<script type="module">
  const el = document.querySelector('port-maze');
  el.addEventListener('portmaze-win', (e) => console.log(e.detail)); // ScoreResult
  el.restart();
  el.getState();
</script>
```

Attributes: `seed`, `cols`, `rows`, `algorithm` (`dfs` | `prim` | `recursive-division`), `difficulty` (`easy` | `medium` | `hard`).
Events: `portmaze-win` (detail: `ScoreResult`). Methods: `getState()`, `restart()`, `destroy()`.

### Core API surface

- `generateMaze({ cols, rows, algorithm, seed })` — procedural maze (odd dimensions)
- `assignPorts(maze, seed)` — deterministic entry/exit ports per cell
- `validatePort(tile, incomingDir)` — is the tile walkable from this side?
- `createGame(maze, tiles)` / `moveSignal(state, dir)` / `undo(state)` / `togglePause(state)` / `restart(maze, tiles)` / `optimalPath(maze, tiles?)` (port-aware when tiles given)
- `computerSolve(maze, tiles, maxSteps?)` — BFS auto-play; returns `{ moves, attempts, correct, won, truncated, reason }` where reason is `won | truncated | loop | stuck | no-path`
- `revertRun(adapter)` — undo the most recently recorded run (used when undoing a win)
- `scoreRun(state)` / `accuracy(correct, attempts)` / `gradeFor(acc)` — scoring
- `loadSettings(storage)` / `saveSettings(storage, s)` — settings persistence (injected adapter)
- `loadBest(adapter)` / `saveBest(adapter, record)` / `recordRun(adapter, result)` / `formatTime(ms)` — best-record persistence

## Project layout

```
src/core/      headless engine (maze, ports, game, scoring, solve, settings, storage)
src/ui/        canvas renderer, input, App component, <port-maze> Web Component
tests/         Vitest unit tests (jsdom for UI tests)
```

## License

MIT
