import { act, fireEvent, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { engine, loadEngine, useBend, whenEngine } from './load';

const calls = vi.hoisted(() => [] as string[]);

vi.mock('./internal/rim', () => ({
  glassUnder: () => null,
  paintRim: () => calls.push('rim'),
}));

vi.mock('./engine', () => ({
  attachRefraction: () => {
    calls.push('bend');
    return { refit: () => calls.push('refit'), stop: () => calls.push('stop') };
  },
}));

function Bent() {
  const ref = useRef<HTMLDivElement>(null);
  useBend(ref);
  return <div ref={ref}>glass</div>;
}

afterEach(() => {
  calls.length = 0;
});

// The engine loads once per module; the first test needs it unloaded, so the file keeps its order.
describe('the engine loads on first use', () => {
  it('paints the rim at once, loads the engine on the first press, then bends', async () => {
    const view = render(<Bent />);
    expect(calls).toContain('rim');
    expect(calls).not.toContain('bend');
    expect(engine()).toBeNull();

    const waited = vi.fn<() => void>();
    const unwait = whenEngine(waited);
    const dropped = vi.fn<() => void>();
    whenEngine(dropped)();

    await act(async () => {
      fireEvent.pointerDown(window);
      await vi.waitFor(() => {
        expect(engine()).not.toBeNull();
      });
    });
    expect(calls).toContain('bend');
    expect(calls.indexOf('rim')).toBeLessThan(calls.indexOf('bend'));
    expect(waited).toHaveBeenCalledOnce();
    expect(dropped).not.toHaveBeenCalled();
    unwait();

    view.unmount();
    expect(calls).toContain('stop');
  });

  it('bends glass made after the engine loaded straight away, with no rim kept for it', async () => {
    await loadEngine();
    calls.length = 0;
    render(<Bent />);
    expect(calls).toEqual(expect.arrayContaining(['bend']));
    expect(calls).not.toContain('rim');
    const now = vi.fn<() => void>();
    whenEngine(now);
    expect(now).toHaveBeenCalledOnce();
  });
});
