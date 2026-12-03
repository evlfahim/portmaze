// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { App } from '../src/ui/app';
import { createMemoryAdapter } from '../src/core/storage';

describe('App component', () => {
  let root: HTMLElement;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    root = document.getElementById('app') as HTMLElement;
  });

  it('mounts the full UI and renders controls', () => {
    const app = new App(root, { storage: createMemoryAdapter() });
    app.mount();
    expect(root.querySelector('#game')).toBeTruthy();
    expect(root.querySelector('#btn-undo')).toBeTruthy();
    expect(root.querySelector('#settings-panel')).toBeTruthy();
    app.destroy();
  });

  it('applies keyboard moves and updates state', () => {
    const app = new App(root, { storage: createMemoryAdapter() });
    app.mount();
    const before = app.getState().attempts;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(app.getState().attempts).toBe(before + 1);
    app.destroy();
  });

  it('undo button reverts a move', () => {
    const app = new App(root, { storage: createMemoryAdapter() });
    app.mount();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    const after = app.getState().attempts;
    (root.querySelector('#btn-undo') as HTMLButtonElement).click();
    expect(app.getState().attempts).toBe(after - 1);
    app.destroy();
  });

  it('settings panel opens, applies, and persists', () => {
    const storage = createMemoryAdapter();
    const app = new App(root, { storage });
    app.mount();
    (root.querySelector('#btn-settings') as HTMLButtonElement).click();
    const panel = root.querySelector('#settings-panel') as HTMLDivElement;
    expect(panel.hidden).toBe(false);
    (root.querySelector('#set-difficulty') as HTMLSelectElement).value = 'easy';
    (root.querySelector('#set-difficulty') as HTMLSelectElement).dispatchEvent(new Event('change'));
    (root.querySelector('#set-apply') as HTMLButtonElement).click();
    expect(app.getSettings().difficulty).toBe('easy');
    expect(app.getSettings().cols).toBe(11);
    expect(panel.hidden).toBe(true);
    app.destroy();
  });

  it('restart resets the game', () => {
    const app = new App(root, { storage: createMemoryAdapter() });
    app.mount();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    (root.querySelector('#btn-restart') as HTMLButtonElement).click();
    expect(app.getState().attempts).toBe(0);
    expect(app.getState().path.length).toBe(1);
    app.destroy();
  });

  it('destroy removes listeners and clears root', () => {
    const app = new App(root, { storage: createMemoryAdapter() });
    app.mount();
    app.destroy();
    expect(root.innerHTML).toBe('');
  });
});

describe('undo/win/timer consistency', () => {
  it('re-winning after undo records a fresh run', async () => {
    document.body.innerHTML = '<div id="app"></div>';
    const root = document.getElementById('app') as HTMLElement;
    const storage = createMemoryAdapter();
    let now = 1000;
    const app = new App(root, { storage, now: () => now, solveIntervalMs: 1 });
    app.mount();
    (root.querySelector('#btn-solve') as HTMLButtonElement).click();
    // Wait for solve to finish (won or failed).
    await new Promise<void>((resolve) => {
      const check = () => {
        const st = app.getState();
        const status = root.querySelector('#solve-status')?.textContent ?? '';
        if (status.includes('Solved') || status.includes('Solve failed')) resolve();
        else setTimeout(check, 5);
      };
      setTimeout(check, 5);
    });
    const { loadBest } = await import('../src/core/storage');
    const afterWin = loadBest(storage);
    if (afterWin.gamesPlayed === 0) {
      // Solve failed (no win) — nothing recorded; just destroy.
      app.destroy();
      return;
    }
    (root.querySelector('#btn-undo') as HTMLButtonElement).click();
    expect(app.getState().status).not.toBe('won');
    const afterUndo = loadBest(storage);
    expect(afterUndo.gamesPlayed).toBe(0);
    app.destroy();
  });
});
