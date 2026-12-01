import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { attachIndicator } from './indicator';

// The pill is drawn as translate(x, y) scale(sx, sy) over a box of its resting size: read back the drawn rect.
function drawn(pill: HTMLElement) {
  // jsdom shortens what it stores: translate(4px) for translate(4px, 0px), scale(1) for scale(1, 1)
  const m = /translate\(([-\d.e]+)px(?:, ([-\d.e]+)px)?\) scale\(([-\d.e]+)(?:, ([-\d.e]+))?\)/.exec(pill.style.transform);
  if (!m) throw new Error(`no transform: ${pill.style.transform}`);
  const sx = Number(m[3]);
  const sy = m[4] === undefined ? sx : Number(m[4]);
  const w = Number.parseFloat(pill.style.width);
  const h = Number.parseFloat(pill.style.height);
  return { x: Number(m[1]), y: Number(m[2] ?? 0), w: w * sx, h: h * sy };
}

const flush = () => Promise.resolve();

describe('the liquid indicator', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('lands exactly on its box, at any fractional width', async () => {
    const pill = document.createElement('span');
    const liquid = attachIndicator(pill, { axis: 'x' });
    liquid.move({ x: 4, y: 4, w: 117.656, h: 36 }, false);
    await flush();
    expect(drawn(pill)).toEqual({ x: 4, y: 4, w: 117.656, h: 36 });

    liquid.move({ x: 239.328, y: 4, w: 117.672, h: 36 }, true);
    for (let i = 0; i < 120; i++) {
      vi.advanceTimersToNextFrame();
      await flush();
    }
    const end = drawn(pill);
    expect(end.x).toBeCloseTo(239.328, 3);
    expect(end.w).toBeCloseTo(117.672, 3);
    expect(end.h).toBeCloseTo(36, 3);
    expect(pill.style.transform).toMatch(/scale\(1(, 1)?\)$/);
  });

  it('stretches toward its target, then contracts as it lands', async () => {
    const pill = document.createElement('span');
    const liquid = attachIndicator(pill, { axis: 'x', lift: 0 });
    liquid.move({ x: 0, y: 0, w: 100, h: 32 }, false);
    liquid.move({ x: 200, y: 0, w: 100, h: 32 }, true);
    let widest = 0;
    let lowest = 32;
    for (let i = 0; i < 120; i++) {
      vi.advanceTimersToNextFrame();
      await flush();
      const now = drawn(pill);
      widest = Math.max(widest, now.w);
      lowest = Math.min(lowest, now.h);
    }
    expect(widest).toBeGreaterThan(130);
    expect(lowest).toBeLessThan(32);
    expect(drawn(pill).w).toBeCloseTo(100, 3);
  });

  it('keeps moving from where it is when the target changes mid-flight', async () => {
    const pill = document.createElement('span');
    const liquid = attachIndicator(pill, { axis: 'x', lift: 0 });
    liquid.move({ x: 0, y: 0, w: 100, h: 32 }, false);
    liquid.move({ x: 300, y: 0, w: 100, h: 32 }, true);
    for (let i = 0; i < 6; i++) {
      vi.advanceTimersToNextFrame();
      await flush();
    }
    const before = drawn(pill).x;
    liquid.move({ x: 100, y: 0, w: 100, h: 32 }, true);
    vi.advanceTimersToNextFrame();
    await flush();
    // no jump back to the start or ahead to the new target
    expect(Math.abs(drawn(pill).x - before)).toBeLessThan(20);
  });
});
