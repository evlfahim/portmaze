/**
 * <port-maze> — Web Component wrapper around the PortMaze App.
 *
 * Attributes:
 *   seed, cols, rows, algorithm (dfs|prim|recursive-division), difficulty (easy|medium|hard)
 * Events:
 *   'portmaze-win'  — detail: ScoreResult (bubbles, composed)
 * Methods:
 *   getState(): GameState | null
 *   restart(): void
 *   destroy(): void
 *
 * Usage:
 *   <script type="module">import './web-component';</script>
 *   <port-maze seed="42" cols="21" rows="21" algorithm="dfs"></port-maze>
 */
import { App } from './app';
import type { Settings } from '../core/settings';
import type { ScoreResult } from '../core/scoring';
import type { GameState } from '../core/game';
import type { StorageAdapter } from '../core/storage';
import styleText from '../style.css?raw';

export class PortMazeElement extends HTMLElement {
  private app: App | null = null;
  private host: HTMLDivElement | null = null;

  static get observedAttributes(): string[] {
    return ['seed', 'cols', 'rows', 'algorithm', 'difficulty'];
  }

  connectedCallback(): void {
    if (this.app) return;
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = styleText;
      shadow.appendChild(style);
      const host = document.createElement('div');
      host.className = 'port-maze-host';
      shadow.appendChild(host);
      this.host = host;
    }
    this.host = this.host ?? (this.shadowRoot?.querySelector('.port-maze-host') as HTMLDivElement | null) ?? null;
    if (!this.host) return;
    this.app = new App(this.host, {
      settings: this.settingsFromAttributes(),
      onWin: (score) => this.dispatchEvent(new CustomEvent<ScoreResult>('portmaze-win', { detail: score, bubbles: true, composed: true })),
    });
    this.app.mount();
  }

  disconnectedCallback(): void {
    this.app?.destroy();
    this.app = null;
  }

  attributeChangedCallback(): void {
    // Re-create the app when configuration attributes change (after first mount).
    if (!this.app || !this.host) return;
    this.app.destroy();
    this.app = null;
    this.app = new App(this.host, {
      settings: this.settingsFromAttributes(),
      onWin: (score) => this.dispatchEvent(new CustomEvent<ScoreResult>('portmaze-win', { detail: score, bubbles: true, composed: true })),
    });
    this.app.mount();
  }

  private settingsFromAttributes(): Partial<Settings> {
    const s: Partial<Settings> = {};
    const seed = this.getAttribute('seed');
    const cols = this.getAttribute('cols');
    const rows = this.getAttribute('rows');
    const algorithm = this.getAttribute('algorithm');
    const difficulty = this.getAttribute('difficulty');
    if (seed !== null && Number.isInteger(Number(seed))) s.seed = Number(seed);
    if (cols !== null && Number.isInteger(Number(cols))) s.cols = Number(cols);
    if (rows !== null && Number.isInteger(Number(rows))) s.rows = Number(rows);
    if (algorithm === 'dfs' || algorithm === 'prim' || algorithm === 'recursive-division') s.algorithm = algorithm;
    if (difficulty === 'easy' || difficulty === 'medium' || difficulty === 'hard') s.difficulty = difficulty;
    return s;
  }

  getState(): GameState | null { return this.app?.getState() ?? null; }

  restart(): void { this.app?.restart(); }

  destroy(): void {
    this.app?.destroy();
    this.app = null;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('port-maze')) {
  customElements.define('port-maze', PortMazeElement);
}

export type { StorageAdapter };
