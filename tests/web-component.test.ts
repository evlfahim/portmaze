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
