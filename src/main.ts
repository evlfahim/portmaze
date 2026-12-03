import { generateMaze } from './core/maze';
import { assignPorts } from './core/ports';
import { createGame, moveSignal, undo, togglePause, restart, optimalPath, type GameState } from './core/game';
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
      </div>
    </div>`;
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
  const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  const btnHint = document.getElementById('btn-hint') as HTMLButtonElement;

  const maze = generateMaze({ cols: 21, rows: 21, algorithm: 'dfs', seed: 42 });
  const tiles = assignPorts(maze, 42);
  let state: GameState = createGame(maze, tiles);
  let hintOn = false;

  const layout = (): Layout => {
    const rect = canvas.getBoundingClientRect();
    return computeLayout(rect.width, rect.height, maze.cols, maze.rows);
  };

  const draw = () => {
    renderToCanvas(canvas, state, hintOn ? { hintPath: optimalPath(state.maze) } : {});
    btnPause.textContent = state.status === 'paused' ? 'Resume' : 'Pause';
    btnHint.classList.toggle('active', hintOn);
    btnUndo.disabled = state.history.length === 0;
  };

  const apply = (action: InputAction) => {
    switch (action.type) {
      case 'move': state = moveSignal(state, action.dir); break;
      case 'undo': state = undo(state); break;
      case 'restart': state = restart(maze, tiles); hintOn = false; break;
      case 'pause': state = togglePause(state); break;
      case 'hint': hintOn = !hintOn; break;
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

  window.addEventListener('resize', draw);
  draw();
}
