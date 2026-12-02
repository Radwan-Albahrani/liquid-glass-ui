import { describe, expect, it } from 'vitest';
import { morphFrame, type Box } from './morph';

const card = { w: 250, h: 300 };
const near = (box: Box, want: Box) => {
  for (const k of ['x', 'y', 'w', 'h'] as const) expect(box[k]).toBeCloseTo(want[k], 5);
};

describe('morphFrame', () => {
  // a 44px button at the card's top end, as a menu opened over it sits
  const end: Box = { x: card.w - 44, y: 0, w: 44, h: 44 };
  // and one at its bottom start, as when the card opens upwards from a button on the left
  const footStart: Box = { x: 0, y: card.h - 44, w: 44, h: 44 };

  it('starts as the button and lands as the card', () => {
    for (const from of [end, footStart]) {
      const first = morphFrame(0, from, card, 22);
      near(first.surface, from);
      expect(first.surface.lean).toBe(0);
      expect(first.trigger).toBe(1);
      expect(first.content.opacity).toBe(0);
      const last = morphFrame(1, from, card, 22);
      near(last.surface, { x: 0, y: 0, ...card });
      expect(last.surface.lean).toBe(0);
      expect(last.surface.radius.startsWith('22px /')).toBe(true);
      expect(last.content.opacity).toBe(1);
      expect(last.trigger).toBe(0);
    }
  });

  it('leans back towards the button while it falls', () => {
    const mid = (from: Box) => morphFrame(0.25, from, card, 22).surface.lean;
    expect(mid(end)).toBeGreaterThan(5);
    expect(mid(footStart)).toBeGreaterThan(5);
    expect(mid({ ...end, x: 0 })).toBeLessThan(-5);
  });

  it('keeps the glass inside the card on the button side as it grows', () => {
    for (let t = 0; t <= 1; t += 0.05) {
      const s = morphFrame(t, end, card, 22).surface;
      expect(s.x + s.w).toBeLessThanOrEqual(card.w + 1e-6);
      expect(s.y).toBeGreaterThanOrEqual(-1e-6);
    }
  });

  it('lets the items go early when it runs back', () => {
    expect(morphFrame(0.5, end, card, 22, true).content.opacity).toBe(0);
    expect(morphFrame(0.5, end, card, 22).content.opacity).toBeGreaterThan(0);
  });
});
