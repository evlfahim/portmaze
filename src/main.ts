import { generateMaze } from './core/maze';
import { assignPorts } from './core/ports';
import { createGame } from './core/game';
import { renderToCanvas } from './ui/renderer';

const app = document.getElementById('app');
if (app) {
  app.innerHTML = `
    <div class="stage">
      <canvas id="game"></canvas>
    </div>`;
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const maze = generateMaze({ cols: 21, rows: 21, algorithm: 'dfs', seed: 42 });
  const tiles = assignPorts(maze, 42);
  const state = createGame(maze, tiles);
  const draw = () => renderToCanvas(canvas, state);
  draw();
  window.addEventListener('resize', draw);
}
