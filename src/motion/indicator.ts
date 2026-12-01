// The liquid selection: one element that moves to a measured box on springs, transform only. Its two edges along
// the axis of travel ride separate springs, the leading one quicker, so the shape stretches toward its target and
// then contracts as the trailing edge lands. While it travels or is pressed it lifts into a lens: a little larger,
// with its opaque fill fading into a clear one.
import { springs as s } from './presets';
import { createSpring, type Spring, type SpringConfig } from './spring';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface IndicatorOptions {
  /** The axis it travels along. */
  axis: 'x' | 'y';
  /** How much larger it grows when lifted: 0.12 is 12%. */
  lift?: number;
  /** The opaque fill shown at rest, and the clear lens shown while lifted. */
  fill?: HTMLElement | null;
  lens?: HTMLElement | null;
  /** Called with 0..1 as it lifts and settles, for anything else that should follow. */
  onLift?: (amount: number) => void;
  /** The springs its leading and trailing edges travel on (the pill's by default). */
  travel?: { lead: SpringConfig; trail: SpringConfig };
}

export interface Indicator {
  /** Moves to `box`. Without `animate` it jumps: the first placement, or a resize. */
  move: (box: Box, animate: boolean) => void;
  /** Follows a box under the finger while dragging, lifted. */
  follow: (box: Box) => void;
  /** Lifts while a press holds it. */
  press: (on: boolean) => void;
  /** Fades out where it is; the next move places it without travel. */
  hide: () => void;
  /** Where it is drawn right now, relative to its container: for tests and for dragging. */
  rect: () => Box;
  destroy: () => void;
}

export function attachIndicator(pill: HTMLElement, options: IndicatorOptions): Indicator {
  const { axis, lift: grow = 0.1, fill, lens, onLift } = options;
  const travelSprings = options.travel ?? { lead: s.lead, trail: s.trail };
  let queued = false;
  const paint = () => {
    if (queued) return;
    queued = true;
    queueMicrotask(apply);
  };
  // start and end along the axis of travel, then across it
  const a: Spring = createSpring(0, s.trail, paint);
  const b: Spring = createSpring(0, s.lead, paint);
  const c: Spring = createSpring(0, s.cross, paint);
  const d: Spring = createSpring(0, s.cross, paint);
  const up: Spring = createSpring(0, s.lift, paint, 0.01);
  let base = { w: 0, h: 0 };
  let placed = false;
  let shown = false;
  let pressed = false;
  let travel = 0;
  let destination = 0;

  function apply() {
    queued = false;
    const along = b.value - a.value;
    const across = d.value - c.value;
    const restAlong = axis === 'x' ? base.w : base.h;
    const restAcross = axis === 'x' ? base.h : base.w;
    if (!restAlong || !restAcross) return;
    const l = Math.max(0, up.value);
    const g = 1 + grow * l;
    // stretched along, it thins a little across, as a drop of liquid would
    const stretch = Math.max(0, along / restAlong - 1);
    const thin = 1 - Math.min(0.14, stretch * 0.3);
    const w1 = along * g;
    const h1 = across * g * thin;
    const mid = (a.value + b.value) / 2;
    const midAcross = (c.value + d.value) / 2;
    const tx = mid - w1 / 2;
    const ty = midAcross - h1 / 2;
    const [x, y, sx, sy] = axis === 'x' ? [tx, ty, w1 / base.w, h1 / base.h] : [ty, tx, h1 / base.w, w1 / base.h];
    pill.style.transform = `translate(${x}px, ${y}px) scale(${sx}, ${sy})`;
    if (fill) fill.style.opacity = String(1 - 0.85 * Math.min(1, l));
    if (lens) lens.style.opacity = String(Math.min(1, l));
    onLift?.(l);
    // set down once most of the way there, so it lands as a solid thumb
    if (travel && !pressed && Math.abs(destination - mid) < travel * 0.35) {
      travel = 0;
      up.set(0);
    }
  }

  const split = (box: Box) =>
    axis === 'x' ? [box.x, box.x + box.w, box.y, box.y + box.h] : [box.y, box.y + box.h, box.x, box.x + box.w];

  function size(box: Box) {
    if (box.w === base.w && box.h === base.h) return;
    base = { w: box.w, h: box.h };
    pill.style.width = `${box.w}px`;
    pill.style.height = `${box.h}px`;
  }

  function show() {
    if (shown) return;
    shown = true;
    pill.style.opacity = '1';
  }

  return {
    move(box, animate) {
      const [start, end, top, bottom] = split(box) as [number, number, number, number];
      const from = (a.value + b.value) / 2;
      destination = (start + end) / 2;
      // keep the drawn size steady while the element's own size changes under it
      size(box);
      if (!animate || !placed || !shown) {
        a.set(start, { instant: true });
        b.set(end, { instant: true });
        c.set(top, { instant: true });
        d.set(bottom, { instant: true });
        travel = 0;
        if (!pressed) up.set(0, { instant: true });
        placed = true;
        apply();
        show();
        return;
      }
      const forward = destination >= from;
      (forward ? b : a).tune(travelSprings.lead);
      (forward ? a : b).tune(travelSprings.trail);
      a.set(start);
      b.set(end);
      c.set(top);
      d.set(bottom);
      travel = Math.abs(destination - from);
      if (travel > 2) up.set(1);
      show();
    },
    follow(box) {
      const [start, end, top, bottom] = split(box) as [number, number, number, number];
      a.tune(s.lead);
      b.tune(s.lead);
      a.set(start);
      b.set(end);
      c.set(top);
      d.set(bottom);
      up.set(1);
    },
    press(on) {
      pressed = on;
      up.set(on ? 1 : 0);
    },
    hide() {
      shown = false;
      pill.style.opacity = '0';
    },
    rect() {
      return axis === 'x'
        ? { x: a.value, y: c.value, w: b.value - a.value, h: d.value - c.value }
        : { x: c.value, y: a.value, w: d.value - c.value, h: b.value - a.value };
    },
    destroy() {
      for (const spring of [a, b, c, d, up]) spring.stop();
    },
  };
}
