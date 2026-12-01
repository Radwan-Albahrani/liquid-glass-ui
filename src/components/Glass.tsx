import * as stylex from '@stylexjs/stylex';
import { Glass as Material } from 'glisse';
import { renderElement, type PartProps } from '@ui-sdk/react/primitive';
import { useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { colors, glass, media } from '../tokens/tokens.stylex';
import { easing } from '../tokens/motion.stylex';
import { merge } from './merge';

// Glisse draws the material only: frost, rim light and, where the engine allows, the bend of what is behind.
// It sits as the first child of a UI SDK part, behind the part's own content, so the part keeps its element,
// its ARIA and its behaviour, and a transform on the part (a menu growing) never turns off the frost.

const styles = stylex.create({
  // the element that carries the glass: a positioning context the material and the content stack in
  host: {
    position: 'relative',
    isolation: 'isolate',
    color: glass.fg,
    backgroundColor: 'transparent',
    borderWidth: 0,
    boxShadow: `0 0 0 0.5px ${glass.edge}, ${glass.shadow}`,
  },
  layer: {
    position: 'absolute',
    inset: 0,
    zIndex: -1,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    '--lg-glass': { default: glass.tint, [media.contrast]: glass.solid },
    '--lg-blur': glass.blur,
    '--lg-saturate': glass.saturate,
    // a lit lip along the top, as iOS 27 draws it
    '::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      borderRadius: 'inherit',
      boxShadow: `inset 0 0.5px 0 ${glass.lip}`,
      pointerEvents: 'none',
    },
  },
  thick: {
    '--lg-glass': { default: glass.thick, [media.contrast]: glass.solid },
    '--lg-blur': glass.thickBlur,
  },
  solid: {
    '--lg-glass': glass.solid,
    backdropFilter: 'none',
    boxShadow: `inset 0 0 0 1px ${glass.solidEdge}`,
  },
  // a press swells the control and springs it back
  press: {
    transitionProperty: 'transform',
    transitionDuration: easing.pressMs,
    transitionTimingFunction: easing.press,
    transform: { default: 'none', ':is([data-press])': 'scale(1.08)' },
    WebkitTapHighlightColor: 'transparent',
    touchAction: 'manipulation',
    userSelect: 'none',
  },
  pressSmall: { transform: { default: 'none', ':is([data-press])': 'scale(1.04)' } },
  still: { transitionDuration: { default: null, [media.still]: '0s' } },
  backdropBase: { backgroundColor: colors.bg },
});

/** The glass host style: give it to the part that floats, then put a <GlassLayer /> first inside it. */
export const glassHost = styles.host;
export const pressable = [styles.press, styles.still];
export const pressableWide = [styles.press, styles.pressSmall, styles.still];
export const backdropSurface = styles.backdropBase;

export type GlassWeight = 'regular' | 'thick';

/**
 * The material behind a part's content. `thick` is for anything with muted or accent text. `flat` frosts without
 * bending: for popups, which grow from a point and are too thickly tinted for the bend to show.
 */
export function GlassLayer({ weight = 'regular', flat }: { weight?: GlassWeight; flat?: boolean }) {
  const solid = useSolid();
  return (
    <Material
      aria-hidden
      data-glisse-refraction={flat ? 'off' : undefined}
      {...stylex.props(styles.layer, weight === 'thick' && styles.thick, solid && styles.solid)}
    />
  );
}

/** A plain glass surface (a div, or any element through `render`). */
export function Glass({ weight, render, children, ...props }: PartProps<'div'> & { weight?: GlassWeight; children?: ReactNode }) {
  return renderElement(
    'div',
    {
      ...props,
      ...merge(stylex.props(styles.host), props),
      children: (
        <>
          <GlassLayer weight={weight} />
          {children}
        </>
      ),
    },
    render,
  );
}

/** Marks the scrolling content glass sits over, so WebKit can bend it too (see the README). */
export const backdrop = { 'data-glisse-backdrop': '' } as const;

/* Solid surfaces: Safari never reports Reduce Transparency, so the switch is the app's. */

const listeners = new Set<() => void>();
let solidOn = false;

export function setSolid(on: boolean) {
  solidOn = on;
  const root = document.documentElement;
  root.toggleAttribute('data-solid', on);
  if (on) root.setAttribute('data-glisse-refraction', 'off');
  else root.removeAttribute('data-glisse-refraction');
  for (const listener of listeners) listener();
}

export function useSolid() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => solidOn,
    () => false,
  );
}

/** Sets data-press while a pointer holds the element: the press swell (UI SDK buttons have no pressed state). */
export const pressHandlers = {
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
    e.currentTarget.setAttribute('data-press', '');
  },
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
    e.currentTarget.removeAttribute('data-press');
  },
  onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
    e.currentTarget.removeAttribute('data-press');
  },
  onPointerLeave: (e: ReactPointerEvent<HTMLElement>) => {
    e.currentTarget.removeAttribute('data-press');
  },
};
