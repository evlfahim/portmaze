import type { GameState } from '../core/game';
import { scoreRun } from '../core/scoring';
import { tileAt } from '../core/game';
import type { Direction } from '../core/ports';

export interface RenderOptions {
  /** Optional hint path (cells) to draw faintly. */
  hintPath?: { x: number; y: number }[];
}

export interface Layout {
  hudHeight: number;
  mazeX: number;
  mazeY: number;
  cellSize: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
}

export const HUD_HEIGHT = 72;

export function computeLayout(width: number, height: number, cols: number, rows: number): Layout {
  const hudHeight = HUD_HEIGHT;
  const availW = Math.max(1, width);
  const availH = Math.max(1, height - hudHeight);
  const cellSize = Math.min(availW / cols, availH / rows);
  const mazeW = cellSize * cols;
  const mazeH = cellSize * rows;
  return {
    hudHeight,
    mazeX: (width - mazeW) / 2,
    mazeY: hudHeight + (availH - mazeH) / 2,
    cellSize,
    cols,
    rows,
    width,
    height,
  };
}

const DIR_VEC: Record<Direction, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -1 },
  E: { dx: 1, dy: 0 },
  S: { dx: 0, dy: 1 },
  W: { dx: -1, dy: 0 },
};

function cellCenter(layout: Layout, x: number, y: number) {
  return {
    cx: layout.mazeX + (x + 0.5) * layout.cellSize,
    cy: layout.mazeY + (y + 0.5) * layout.cellSize,
  };
}

/** Minimal 2D context interface so the renderer is testable without a DOM. */
export interface Ctx2D {
  canvas?: { width: number; height: number };
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  globalAlpha: number;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, r: number, start: number, end: number): void;
  closePath(): void;
  fill(): void;
  stroke(): void;
  fillText(text: string, x: number, y: number): void;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(angle: number): void;
}

export function renderGame(ctx: Ctx2D, state: GameState, opts: RenderOptions = {}): void {
  const { maze } = state;
  const width = ctx.canvas?.width ?? 0;
  const height = ctx.canvas?.height ?? 0;
  const layout = computeLayout(width, height, maze.cols, maze.rows);

  ctx.save();
  // background
  ctx.fillStyle = '#0d1117';
  ctx.fillRect(0, 0, layout.width, layout.height);

  drawHud(ctx, state, layout);
  drawMaze(ctx, state, layout);
  if (opts.hintPath && opts.hintPath.length) drawHint(ctx, opts.hintPath, layout);
  drawPath(ctx, state, layout);
  drawSignal(ctx, state, layout);
  ctx.restore();
}

function drawHud(ctx: Ctx2D, state: GameState, layout: Layout): void {
  const score = scoreRun(state);
  ctx.fillStyle = '#161b22';
  ctx.fillRect(0, 0, layout.width, layout.hudHeight);
  ctx.strokeStyle = '#30363d';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, layout.hudHeight + 0.5);
  ctx.lineTo(layout.width, layout.hudHeight + 0.5);
  ctx.stroke();

  const pad = 16;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e6edf3';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('PortMaze', pad, 20);

  const acc = Math.round(score.accuracy * 100);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = score.accuracy >= 0.85 ? '#3fb950' : score.accuracy >= 0.55 ? '#d29922' : '#f85149';
  ctx.fillText(`${acc}%`, pad, 46);

  // accuracy bar
  const barX = pad + 70;
  const barW = Math.max(40, layout.width * 0.35);
  const barY = 38;
  const barH = 12;
  ctx.fillStyle = '#21262d';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = '#58a6ff';
  ctx.fillRect(barX, barY, barW * score.accuracy, barH);
  ctx.strokeStyle = '#30363d';
  ctx.strokeRect(barX, barY, barW, barH);

  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#8b949e';
  ctx.textAlign = 'right';
  ctx.fillText(`Grade ${score.grade}`, layout.width - pad, 18);
  ctx.fillText(`${score.correct}/${score.attempts} ports`, layout.width - pad, 40);
  ctx.fillStyle = state.status === 'won' ? '#3fb950' : state.status === 'paused' ? '#d29922' : '#8b949e';
  ctx.fillText(state.status.toUpperCase(), layout.width - pad, 58);
  ctx.textAlign = 'left';
}

function drawMaze(ctx: Ctx2D, state: GameState, layout: Layout): void {
  const { maze } = state;
  const cs = layout.cellSize;

  // maze background
  ctx.fillStyle = '#0d1117';
  ctx.fillRect(layout.mazeX, layout.mazeY, cs * maze.cols, cs * maze.rows);

  // walls
  ctx.strokeStyle = '#58a6ff';
  ctx.lineWidth = Math.max(1, cs * 0.08);
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const cell = maze.cells[y][x];
      if (!cell) continue;
      const px = layout.mazeX + x * cs;
      const py = layout.mazeY + y * cs;
      if (cell.walls.N) { ctx.moveTo(px, py); ctx.lineTo(px + cs, py); }
      if (cell.walls.S) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
      if (cell.walls.W) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
      if (cell.walls.E) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
    }
  }
  ctx.stroke();

  // ports
  for (const tile of state.tiles) {
    const { cx, cy } = cellCenter(layout, tile.x, tile.y);
    const r = cs * 0.18;
    // entry port (green notch)
    const ev = DIR_VEC[tile.entry];
    ctx.fillStyle = '#3fb950';
    ctx.beginPath();
    ctx.arc(cx + ev.dx * cs * 0.32, cy + ev.dy * cs * 0.32, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    // exit port (blue notch)
    const xv = DIR_VEC[tile.exit];
    ctx.fillStyle = '#58a6ff';
    ctx.beginPath();
    ctx.arc(cx + xv.dx * cs * 0.32, cy + xv.dy * cs * 0.32, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // target marker
  const { cx, cy } = cellCenter(layout, state.target.x, state.target.y);
  ctx.strokeStyle = '#d29922';
  ctx.lineWidth = Math.max(1.5, cs * 0.06);
  ctx.beginPath();
  ctx.arc(cx, cy, cs * 0.3, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHint(ctx: Ctx2D, hint: { x: number; y: number }[], layout: Layout): void {
  ctx.fillStyle = '#8b949e';
  ctx.globalAlpha = 0.35;
  for (const p of hint) {
    const { cx, cy } = cellCenter(layout, p.x, p.y);
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1.5, layout.cellSize * 0.08), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPath(ctx: Ctx2D, state: GameState, layout: Layout): void {
  if (state.path.length < 2) return;
  ctx.strokeStyle = '#3fb950';
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = Math.max(1, layout.cellSize * 0.1);
  ctx.beginPath();
  const first = cellCenter(layout, state.path[0].x, state.path[0].y);
  ctx.moveTo(first.cx, first.cy);
  for (let i = 1; i < state.path.length; i++) {
    const p = cellCenter(layout, state.path[i].x, state.path[i].y);
    ctx.lineTo(p.cx, p.cy);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawSignal(ctx: Ctx2D, state: GameState, layout: Layout): void {
  const { cx, cy } = cellCenter(layout, state.x, state.y);
  const r = layout.cellSize * 0.26;
  ctx.fillStyle = state.status === 'won' ? '#3fb950' : '#f85149';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1, layout.cellSize * 0.05);
  ctx.stroke();
}

/** Resize canvas backing store to match its CSS size and devicePixelRatio. */
export function fitCanvas(canvas: HTMLCanvasElement): void {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width * dpr));
  const h = Math.max(1, Math.floor(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

/** Convenience: render a game into a canvas element. */
export function renderToCanvas(canvas: HTMLCanvasElement, state: GameState, opts: RenderOptions = {}): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  fitCanvas(canvas);
  const logical = { width: canvas.width / dpr, height: canvas.height / dpr };
  const wrapped: Ctx2D = new Proxy(ctx as unknown as Ctx2D, {
    get(target, prop) {
      if (prop === 'canvas') return logical;
      const v = (target as unknown as Record<string | symbol, unknown>)[prop as string];
      return typeof v === 'function' ? v.bind(target) : v;
    },
    set(target, prop, value) {
      (target as unknown as Record<string | symbol, unknown>)[prop as string] = value;
      return true;
    },
  });
  ctx.save();
  ctx.scale(dpr, dpr);
  renderGame(wrapped, state, opts);
  ctx.restore();
}

export { tileAt };
