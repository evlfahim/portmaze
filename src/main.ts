import { generateMaze } from './core/maze';
import { assignPorts } from './core/ports';
import { createGame, moveSignal, undo, togglePause, restart, optimalPath, type GameState } from './core/game';
import { computerSolve } from './core/solve';
import { scoreRun } from './core/scoring';
import { createLocalStorageAdapter, recordRun, loadBest, formatTime } from './core/storage';
import { renderToCanvas, computeLayout, type Layout } from './ui/renderer';
import { keyToAction, tapDirection, type InputAction } from './ui/input';

const app = document.getElementById('app');
if (app) {
  app.innerHTML = `
    <div class="stage">
      <canvas id="game"></canvas>
      <div class="controls">
        <button id="btn-undo" title="Undo (Z)">Undo</button>
        <button id="btn-restart" title="Restart (R)">Restart</button>
        <button id="btn-pause" title="Pause (Space)">Pause</button>
        <button id="btn-hint" title="Hint (H)">Hint</button>
        <button id="btn-solve" title="Computer solve (C)">Solve</button>
        <span id="solve-status" class="solve-status"></span>
        <span id="best-status" class="solve-status"></span>
      </div>
    </div>`;
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
  const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  const btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  const btnSolve = document.getElementById('btn-solve') as HTMLButtonElement;
  const solveStatus = document.getElementById('solve-status') as HTMLSpanElement;
  const bestStatus = document.getElementById('best-status') as HTMLSpanElement;
  const storage = createLocalStorageAdapter();
  let startTime = Date.now();
  let recordedWin = false;

  const maze = generateMaze({ cols: 21, rows: 21, algorithm: 'dfs', seed: 42 });
  const tiles = assignPorts(maze, 42);
  let state: GameState = createGame(maze, tiles);
  let hintOn = false;
  let solving = false;
  let solveTimer: number | null = null;

  const layout = (): Layout => {
    const rect = canvas.getBoundingClientRect();
    return computeLayout(rect.width, rect.height, maze.cols, maze.rows);
  };

  const updateBest = () => {
    const rec = loadBest(storage);
    bestStatus.textContent = `Best: ${Math.round(rec.bestAccuracy * 100)}% · Fastest: ${formatTime(rec.fastestSolveMs)} · Won: ${rec.gamesPlayed}`;
  };

  const draw = () => {
    if (state.status === 'won' && !recordedWin) {
      recordedWin = true;
      const score = scoreRun(state);
      recordRun(storage, { accuracy: score.accuracy, won: true, elapsedMs: Date.now() - startTime });
    }
    renderToCanvas(canvas, state, hintOn ? { hintPath: optimalPath(state.maze) } : {});
    updateBest();
    btnPause.textContent = state.status === 'paused' ? 'Resume' : 'Pause';
    btnHint.classList.toggle('active', hintOn);
    btnUndo.disabled = state.history.length === 0 || solving;
    btnSolve.disabled = solving;
  };

  const stopSolve = () => {
    if (solveTimer !== null) { window.clearInterval(solveTimer); solveTimer = null; }
    solving = false;
  };

  const startSolve = () => {
    if (solving) return;
    stopSolve();
    state = restart(maze, tiles);
    hintOn = false;
    recordedWin = false;
    startTime = Date.now();
    const res = computerSolve(maze, tiles);
    let i = 0;
    solving = true;
    btnSolve.disabled = true;
    solveStatus.textContent = 'Solving…';
    draw();
    solveTimer = window.setInterval(() => {
      if (i >= res.moves.length) {
        stopSolve();
        const score = scoreRun(state);
        solveStatus.textContent = `Solved: ${Math.round(score.accuracy * 100)}% (${score.grade}) — ${score.correct}/${score.attempts}`;
        draw();
        return;
      }
      state = moveSignal(state, res.moves[i++]);
      draw();
    }, 120);
  };

  const apply = (action: InputAction) => {
    switch (action.type) {
      case 'move': state = moveSignal(state, action.dir); break;
      case 'undo': state = undo(state); recordedWin = false; break;
      case 'restart': state = restart(maze, tiles); hintOn = false; recordedWin = false; startTime = Date.now(); break;
      case 'pause': state = togglePause(state); break;
      case 'hint': hintOn = !hintOn; break;
      case 'solve': startSolve(); return;
    }
    draw();
  };

  window.addEventListener('keydown', (e) => {
    const action = keyToAction(e.key);
    if (!action) return;
    if (action.type === 'move' || action.type === 'pause') e.preventDefault();
    apply(action);
  });

  const handlePointer = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const dir = tapDirection(state, px, py, layout());
    if (dir) apply({ type: 'move', dir });
  };
  canvas.addEventListener('pointerdown', (e) => handlePointer(e.clientX, e.clientY));

  btnUndo.addEventListener('click', () => apply({ type: 'undo' }));
  btnRestart.addEventListener('click', () => apply({ type: 'restart' }));
  btnPause.addEventListener('click', () => apply({ type: 'pause' }));
  btnHint.addEventListener('click', () => apply({ type: 'hint' }));
  btnSolve.addEventListener('click', () => startSolve());

  window.addEventListener('resize', draw);
  window.addEventListener('beforeunload', stopSolve);
  draw();
}
