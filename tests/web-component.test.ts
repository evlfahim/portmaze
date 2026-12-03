// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';

describe('<port-maze> web component', () => {
  beforeAll(async () => {
    await import('../src/ui/web-component');
  });

  it('registers and mounts an App inside shadow DOM', () => {
    const el = document.createElement('port-maze') as any;
    el.setAttribute('seed', '5');
    el.setAttribute('cols', '11');
    el.setAttribute('rows', '11');
    document.body.appendChild(el);
    expect(el.shadowRoot).toBeTruthy();
    expect(el.getState()).toBeTruthy();
    expect(el.getState().maze.cols).toBe(11);
    el.destroy();
    el.remove();
  });
});

describe('<port-maze> attribute changes after mount', () => {
  it('re-creates the app without throwing and applies new settings', async () => {
    await import('../src/ui/web-component');
    const el = document.createElement('port-maze') as any;
    el.setAttribute('seed', '5');
    el.setAttribute('cols', '11');
    el.setAttribute('rows', '11');
    document.body.appendChild(el);
    expect(el.getState().maze.cols).toBe(11);
    expect(() => el.setAttribute('cols', '21')).not.toThrow();
    expect(el.getState().maze.cols).toBe(21);
    expect(el.shadowRoot).toBeTruthy();
    el.destroy();
    el.remove();
  });
});
