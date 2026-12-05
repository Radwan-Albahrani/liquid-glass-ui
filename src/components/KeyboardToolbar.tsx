import * as stylex from '@stylexjs/stylex';
import { Toolbar as Root } from '@ui-sdk/react/toolbar';
import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { glass, layer, media, radius, space } from '../tokens/tokens.stylex';
import { GlassLayer, glassHost } from './Glass';

// the keyboard is up when the visible viewport is this much shorter than the layout viewport (and not zoomed)
const KEYBOARD = 120;

const styles = stylex.create({
  bar: {
    position: 'fixed',
    zIndex: layer.toast,
    left: 8,
    right: 8,
    top: 0,
    display: 'flex',
    alignItems: 'center',
    gap: space.xs,
    minHeight: 44,
    paddingInline: space.sm,
    borderRadius: radius.pill,
    overflowX: 'auto',
    scrollbarWidth: 'none',
    // shown only while the keyboard is up, unless it always shows
    visibility: { default: 'hidden', ':is([data-shown])': 'visible' },
    opacity: { default: 0, ':is([data-shown])': 1 },
    transitionProperty: 'opacity',
    transitionDuration: { default: '160ms', [media.still]: '0s' },
    color: glass.fg,
  },
});

function keyboardUp() {
  const v = typeof visualViewport === 'object' ? visualViewport : null;
  return !!v && v.scale <= 1.01 && innerHeight - v.height > KEYBOARD;
}

/** Whether the on-screen keyboard is up (the visible viewport has shrunk under it); always false on a desktop. */
export function useKeyboardUp() {
  return useSyncExternalStore(
    (listener) => {
      const v = typeof visualViewport === 'object' ? visualViewport : null;
      v?.addEventListener('resize', listener);
      addEventListener('resize', listener);
      return () => {
        v?.removeEventListener('resize', listener);
        removeEventListener('resize', listener);
      };
    },
    keyboardUp,
    () => false,
  );
}

/**
 * A glass bar that rides on top of the on-screen keyboard (Notes' and Linear's): quick actions for what is being
 * typed. It sits where the visible viewport ends, so it works inside a sheet too, and shows only while the keyboard
 * is up unless `always`. Name it with aria-label; arrow keys move between its buttons.
 */
export function KeyboardToolbar({
  always,
  children,
  'aria-label': label,
}: {
  always?: boolean;
  children: ReactNode;
  'aria-label': string;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const up = useKeyboardUp();
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    const v = typeof visualViewport === 'object' ? visualViewport : null;
    let frame = 0;
    let lastShift = Number.NaN;
    const place = () => {
      frame = 0;
      const bottom = v ? v.offsetTop + v.height : innerHeight;
      const want = bottom - el.offsetHeight - (up ? 6 : 8);
      // a transformed ancestor (a sheet) moves a fixed element: place it from where it lands
      el.style.top = `${want}px`;
      const landed = el.getBoundingClientRect().top;
      if (Math.abs(landed - want) > 0.5) el.style.top = `${want + (want - landed)}px`;
      // while that ancestor still moves (a sheet springing in), follow it frame by frame until it rests
      const shift = landed - want;
      if (!(Math.abs(shift - lastShift) <= 0.5)) ask();
      lastShift = shift;
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    v?.addEventListener('resize', ask);
    v?.addEventListener('scroll', ask);
    addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      v?.removeEventListener('resize', ask);
      v?.removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
    };
  }, [up]);
  return (
    <Root ref={bar} aria-label={label} data-shown={up || always ? '' : undefined} {...stylex.props(glassHost, styles.bar)}>
      <GlassLayer weight="thick" flat />
      {children}
    </Root>
  );
}
