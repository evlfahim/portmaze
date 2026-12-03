# PortMaze

**A browser maze where every tile is a source port: you win by routing a signal through accurately-aligned ports — and only tiles whose ports match your incoming direction are walkable.**

![PortMaze desktop](docs/screenshots/desktop.png)

![PortMaze mobile](docs/screenshots/mobile.png)

## Why it's better than the alternatives

| Alternative | What it does | What PortMaze adds |
| --- | --- | --- |
| Astray (WebGL/Box2D physics maze) | Physics-driven maze | Lighter, deterministic, and port accuracy — not physics — is the core mechanic |
| pblinux/maze (Flutter custom painter) | Flutter maze | Runs in any browser with zero app-store/engine dependency |
| richenyunqi/Maze-game (Java desktop) | Desktop maze | Web-native, with algorithm choice and a live accuracy score |
| Dobiasd/Maze (mouse precision) | Click-precision maze | Port-alignment logic on top of precision, not just click accuracy |
| microsoft/Windows-appsample-marble-maze (3D DirectX) | 3D marble maze | 2D, fast, and portable as a plugin |
| knightyun/maze-game (static HTML) | Static online maze | A testable, seeded core engine with scoring and persistence |

## Features

- Procedural maze generation (DFS, Prim, Recursive Division) with seedable RNG for reproducible levels
- Port-accuracy mechanic: each tile has an entry/exit port; a tile is walkable only when your incoming direction matches its port
- Signal-routing gameplay: move the signal tile-to-tile; misaligned ports block the signal
- Live accuracy meter: correct port connections / total attempts, with per-level grade (S–F)
- Difficulty levels and maze sizes (odd dimensions, 11–99)
- Undo / restart / pause / hint (optimal path via BFS)
- Computer-solve mode: BFS auto-play with a live accuracy readout
- Score persistence via localStorage (best accuracy, fastest solve, games won)
- Keyboard + touch/click input, responsive canvas rendering
- Headless core engine (`src/core/`) with zero DOM dependencies and a full unit-test suite

## Requirements

- Node.js 20+ (developed on Node 22)

## Install and run

```bash
npm install
npm run dev        # starts the Vite dev server (default http://localhost:5173)
```

Production build:

```bash
npm run build      # type-checks (tsc --noEmit) then bundles with Vite
npm run preview    # serve the production build locally
```

## Tests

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
