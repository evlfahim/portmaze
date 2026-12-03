import { createRng, shuffle, type Rng } from './rng';

export type Algorithm = 'dfs' | 'prim' | 'recursive-division';

export interface Cell {
  x: number; // odd coordinate
  y: number; // odd coordinate
  walls: { N: boolean; E: boolean; S: boolean; W: boolean };
}

export interface Maze {
  cols: number;
  rows: number;
  algorithm: Algorithm;
  seed: number;
  cells: Cell[][]; // indexed [y][x], only odd coords are cells
}

export interface GenerateOptions {
  cols: number;
  rows: number;
  algorithm?: Algorithm;
  seed?: number;
}

function assertOdd(n: number, name: string): void {
  if (!Number.isInteger(n) || n < 3 || n % 2 === 0) {
    throw new Error(`${name} must be an odd integer >= 3 (got ${n})`);
  }
}

function cellCount(cols: number, rows: number) {
  return { cw: (cols - 1) / 2, ch: (rows - 1) / 2 };
}

function makeCells(cols: number, rows: number): Cell[][] {
  const grid: Cell[][] = [];
  for (let y = 0; y < rows; y++) {
    grid.push([]);
    for (let x = 0; x < cols; x++) {
      if (x % 2 === 1 && y % 2 === 1) {
        grid[y].push({ x, y, walls: { N: true, E: true, S: true, W: true } });
      } else {
        grid[y].push(null as unknown as Cell);
      }
    }
  }
  return grid;
}

function neighbors(grid: Cell[][], cell: Cell): { cell: Cell; dir: 'N' | 'E' | 'S' | 'W' }[] {
  const out: { cell: Cell; dir: 'N' | 'E' | 'S' | 'W' }[] = [];
  const { x, y } = cell;
  if (y - 2 >= 1 && grid[y - 2]?.[x]) out.push({ cell: grid[y - 2][x], dir: 'N' });
  if (x + 2 <= grid[0].length - 2 && grid[y]?.[x + 2]) out.push({ cell: grid[y][x + 2], dir: 'E' });
  if (y + 2 <= grid.length - 2 && grid[y + 2]?.[x]) out.push({ cell: grid[y + 2][x], dir: 'S' });
  if (x - 2 >= 1 && grid[y]?.[x - 2]) out.push({ cell: grid[y][x - 2], dir: 'W' });
  return out;
}

function removeWall(a: Cell, b: Cell, dir: 'N' | 'E' | 'S' | 'W'): void {
  const opp = { N: 'S', E: 'W', S: 'N', W: 'E' } as const;
  a.walls[dir] = false;
  b.walls[opp[dir]] = false;
}

function genDfs(grid: Cell[][], rng: Rng): void {
  const start = grid[1][1];
  const visited = new Set<Cell>([start]);
  const stack = [start];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const unvisited = neighbors(grid, cur).filter((n) => !visited.has(n.cell));
    if (!unvisited.length) {
      stack.pop();
      continue;
    }
    const { cell: next, dir } = unvisited[Math.floor(rng() * unvisited.length)];
    removeWall(cur, next, dir);
    visited.add(next);
    stack.push(next);
  }
}

function genPrim(grid: Cell[][], rng: Rng): void {
  const start = grid[1][1];
  const inMaze = new Set<Cell>([start]);
  const frontier: { cell: Cell; dir: 'N' | 'E' | 'S' | 'W' }[] = [];
  const pushFrontier = (cell: Cell) => {
    for (const n of neighbors(grid, cell)) {
      if (!inMaze.has(n.cell)) frontier.push(n);
    }
  };
  pushFrontier(start);
  while (frontier.length) {
    const idx = Math.floor(rng() * frontier.length);
    const { cell: next } = frontier.splice(idx, 1)[0];
    if (inMaze.has(next)) continue;
    const inMazeNeighbor = neighbors(grid, next).find((n) => inMaze.has(n.cell));
    if (!inMazeNeighbor) continue;
    const opp = { N: 'S', E: 'W', S: 'N', W: 'E' } as const;
    const dir: 'N' | 'E' | 'S' | 'W' =
      next.y < inMazeNeighbor.cell.y ? 'N' :
      next.y > inMazeNeighbor.cell.y ? 'S' :
      next.x > inMazeNeighbor.cell.x ? 'E' : 'W';
    inMazeNeighbor.cell.walls[dir] = false;
    next.walls[opp[dir]] = false;
    inMaze.add(next);
    pushFrontier(next);
  }
}

function genRecursiveDivision(grid: Cell[][], rng: Rng): void {
  const cols = grid[0].length;
  const rows = grid.length;
  const divide = (x0: number, y0: number, x1: number, y1: number): void => {
    const nx = (x1 - x0) / 2 + 1;
    const ny = (y1 - y0) / 2 + 1;
    if (nx <= 1 && ny <= 1) return;
    const horizontal = ny > nx ? true : nx > ny ? false : rng() < 0.5;
    if (horizontal) {
      const wallRows: number[] = [];
      for (let y = y0 + 1; y < y1; y += 2) wallRows.push(y);
      if (!wallRows.length) return;
      const wy = wallRows[Math.floor(rng() * wallRows.length)];
      for (let x = x0; x <= x1; x += 2) {
        const above = grid[wy - 1]?.[x];
        const below = grid[wy + 1]?.[x];
        if (above) above.walls.S = true;
        if (below) below.walls.N = true;
      }
      const gapX = x0 + 2 * Math.floor(rng() * nx);
      const gapAbove = grid[wy - 1]?.[gapX];
      const gapBelow = grid[wy + 1]?.[gapX];
      if (gapAbove && gapBelow) {
        gapAbove.walls.S = false;
        gapBelow.walls.N = false;
      }
      divide(x0, y0, x1, wy - 1);
      divide(x0, wy + 1, x1, y1);
    } else {
      const wallCols: number[] = [];
      for (let x = x0 + 1; x < x1; x += 2) wallCols.push(x);
      if (!wallCols.length) return;
      const wx = wallCols[Math.floor(rng() * wallCols.length)];
      for (let y = y0; y <= y1; y += 2) {
        const left = grid[y]?.[wx - 1];
        const right = grid[y]?.[wx + 1];
        if (left) left.walls.E = true;
        if (right) right.walls.W = true;
      }
      const gapY = y0 + 2 * Math.floor(rng() * ny);
      const gapLeft = grid[gapY]?.[wx - 1];
      const gapRight = grid[gapY]?.[wx + 1];
      if (gapLeft && gapRight) {
        gapLeft.walls.E = false;
        gapRight.walls.W = false;
      }
      divide(x0, y0, wx - 1, y1);
      divide(wx + 1, y0, x1, y1);
    }
  };
  divide(1, 1, cols - 2, rows - 2);
}

export function generateMaze(opts: GenerateOptions): Maze {
  const { cols, rows } = opts;
  const algorithm = opts.algorithm ?? 'dfs';
  const seed = opts.seed ?? 1;
  assertOdd(cols, 'cols');
  assertOdd(rows, 'rows');
  const rng = createRng(seed);
  const grid = makeCells(cols, rows);
  if (algorithm === 'dfs') genDfs(grid, rng);
  else if (algorithm === 'prim') genPrim(grid, rng);
  else if (algorithm === 'recursive-division') genRecursiveDivision(grid, rng);
  else throw new Error(`Unknown algorithm: ${algorithm}`);
  return { cols, rows, algorithm, seed, cells: grid };
}

export function isCell(grid: Cell[][], x: number, y: number): boolean {
  return y >= 0 && y < grid.length && x >= 0 && x < grid[0].length && !!grid[y][x];
}

export function cellAt(maze: Maze, x: number, y: number): Cell | null {
  return isCell(maze.cells, x, y) ? maze.cells[y][x] : null;
}

export function neighborsOf(maze: Maze, cell: Cell): { cell: Cell; dir: 'N' | 'E' | 'S' | 'W' }[] {
  return neighbors(maze.cells, cell);
}

/** BFS shortest path from start (1,1) to target (cols-2, rows-2) through open walls. */
export function bfsPath(maze: Maze): { x: number; y: number }[] {
  const start = { x: 1, y: 1 };
  const target = { x: maze.cols - 2, y: maze.rows - 2 };
  const key = (x: number, y: number) => `${x},${y}`;
  const prev = new Map<string, string | null>();
  const queue = [start];
  prev.set(key(start.x, start.y), null);
  const dirs: { dir: 'N' | 'E' | 'S' | 'W'; dx: number; dy: number }[] = [
    { dir: 'N', dx: 0, dy: -2 },
    { dir: 'E', dx: 2, dy: 0 },
    { dir: 'S', dx: 0, dy: 2 },
    { dir: 'W', dx: -2, dy: 0 },
  ];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.x === target.x && cur.y === target.y) break;
    const cell = cellAt(maze, cur.x, cur.y);
    if (!cell) continue;
    for (const { dir, dx, dy } of dirs) {
      if (cell.walls[dir]) continue;
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const nk = key(nx, ny);
      if (prev.has(nk)) continue;
      if (!cellAt(maze, nx, ny)) continue;
      prev.set(nk, key(cur.x, cur.y));
      queue.push({ x: nx, y: ny });
    }
  }
  const tk = key(target.x, target.y);
  if (!prev.has(tk)) return [];
  const path: { x: number; y: number }[] = [];
  let cur: string | null = tk;
  while (cur) {
    const [x, y] = cur.split(',').map(Number);
    path.unshift({ x, y });
    cur = prev.get(cur) ?? null;
  }
  return path;
}

export function isConnected(maze: Maze): boolean {
  const start = maze.cells[1][1];
  if (!start) return false;
  const seen = new Set<Cell>([start]);
  const stack = [start];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const n of neighbors(maze.cells, cur)) {
      if (seen.has(n.cell)) continue;
      // check wall between
      const opp = { N: 'S', E: 'W', S: 'N', W: 'E' } as const;
      if (cur.walls[n.dir] || n.cell.walls[opp[n.dir]]) continue;
      seen.add(n.cell);
      stack.push(n.cell);
    }
  }
  let total = 0;
  for (const row of maze.cells) for (const c of row) if (c) total++;
  return seen.size === total;
}
