// Wires an indicator to the page: measures where it belongs whenever the selection, the layout or the size
// changes, and moves it there. A change of selection travels; a resize only re-places it.
import { useLayoutEffect, useRef, type RefObject } from 'react';
import { attachIndicator, type Box, type Indicator, type IndicatorOptions } from './indicator';

export interface Target {
  box: Box;
  /** What is selected: travel only when this changes. */
  key: unknown;
  /** False for a first placement the component wants without travel. */
  animate?: boolean;
}

/** Which of `items` sits under `box`: the selection as drawn, whatever order its attributes changed in. */
export function itemAt(box: Box, items: Iterable<Element>, container: HTMLElement): Element | null {
  for (const item of items) {
    const b = boxWithin(item, container);
    if (Math.abs(b.x - box.x) < 1 && Math.abs(b.y - box.y) < 1) return item;
  }
  return null;
}

/** The box of a measured indicator part (UI SDK sets `--<prefix>-left/top/width/height` on it). */
export function boxFromVars(element: Element, prefix: string): Box | null {
  const style = getComputedStyle(element);
  const read = (side: string) => Number.parseFloat(style.getPropertyValue(`--${prefix}-${side}`));
  const box = { x: read('left'), y: read('top'), w: read('width'), h: read('height') };
  return [box.x, box.y, box.w, box.h].every(Number.isFinite) && box.w > 0 ? box : null;
}

/** The box of `element` inside `container`'s scrolled content, undoing any scale the container is drawn at. */
export function boxWithin(element: Element, container: HTMLElement): Box {
  const outer = container.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  const scale = container.offsetWidth ? outer.width / container.offsetWidth : 1;
  return {
    x: (inner.left - outer.left) / scale - container.clientLeft + container.scrollLeft,
    y: (inner.top - outer.top) / scale - container.clientTop + container.scrollTop,
    w: inner.width / scale,
    h: inner.height / scale,
  };
}

export function useLiquid(
  container: RefObject<HTMLElement | null>,
  pill: RefObject<HTMLElement | null>,
  options: Omit<IndicatorOptions, 'fill' | 'lens'> & {
    measure: (container: HTMLElement) => Target | null;
    /** Attributes whose change inside the container means the selection or its size may have moved. */
    attributes: string[];
    fill?: RefObject<HTMLElement | null>;
    lens?: RefObject<HTMLElement | null>;
  },
): RefObject<Indicator | null> {
  const indicator = useRef<Indicator | null>(null);
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  useLayoutEffect(() => {
    const root = container.current;
    const element = pill.current;
    if (!root || !element) return;
    const { axis, lift, onLift, attributes, travel } = latest.current;
    const liquid = attachIndicator(element, {
      axis,
      lift,
      onLift,
      travel,
      fill: latest.current.fill?.current,
      lens: latest.current.lens?.current,
    });
    indicator.current = liquid;
    let last: unknown;
    let had = false;
    let lastBox: Box | null = null;
    const sync = () => {
      const target = latest.current.measure(root);
      if (!target) {
        liquid.hide();
        had = false;
        return;
      }
      // the selection and its measured box can change in separate mutations: travel when the box moves to a new key
      const { box } = target;
      if (had && lastBox && box.x === lastBox.x && box.y === lastBox.y && box.w === lastBox.w && box.h === lastBox.h) return;
      liquid.move(box, had && target.key !== last && target.animate !== false);
      last = target.key;
      lastBox = box;
      had = true;
    };
    sync();
    // the pill repaints its own style every frame: only changes outside it count
    const changes = new MutationObserver((records) => {
      if (records.some((r) => !element.contains(r.target))) sync();
    });
    changes.observe(root, { subtree: true, attributes: true, attributeFilter: attributes });
    const sizes = new ResizeObserver(sync);
    sizes.observe(root);
    for (const child of root.children) if (child !== element) sizes.observe(child);
    return () => {
      changes.disconnect();
      sizes.disconnect();
      liquid.destroy();
      indicator.current = null;
    };
  }, [container, pill]);
  return indicator;
}
