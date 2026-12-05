import * as stylex from '@stylexjs/stylex';
import { Glass as Material } from '../glisse';
import { renderElement, type PartProps } from '@ui-sdk/react/primitive';
import { useSyncExternalStore, type ReactNode } from 'react';
import { colors, glass, media } from '../tokens/tokens.stylex';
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
    // what a pressed control's glass lights up to (see press.ts)
    '--lg-glass-active': { default: glass.active, [media.contrast]: glass.solid },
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
  // a pointer over a pressable control lights its glass, as a press does
  hover: {
    '--lg-glass': {
      default: glass.tint,
      [media.contrast]: glass.solid,
      [media.hover]: { default: glass.tint, [stylex.when.ancestor(':hover')]: glass.active },
    },
  },
  // what the press (press.ts) needs of its control: a long press keeps pressing rather than selecting the label
  press: {
    WebkitTapHighlightColor: 'transparent',
    touchAction: 'manipulation',
    userSelect: 'none',
  },
  backdropBase: { backgroundColor: colors.bg },
});

/** The glass host style: give it to the part that floats, then put a <GlassLayer /> first inside it. */
export const glassHost = styles.host;
/** The style a control given `pressRef` wants; mark it with `stylex.defaultMarker()` for the glass to light on hover. */
export const pressable = styles.press;
export const backdropSurface = styles.backdropBase;

export type GlassWeight = 'regular' | 'thick';

/**
 * The material behind a part's content. `thick` is for anything with muted or accent text. `flat` frosts without
 * bending: for popups, which grow from a point and are too thickly tinted for the bend to show.
 */
export function GlassLayer({ weight = 'regular', flat, hover }: { weight?: GlassWeight; flat?: boolean; hover?: boolean }) {
  const solid = useSolid();
  return (
    <Material
      aria-hidden
      data-glisse-refraction={flat ? 'off' : undefined}
      {...stylex.props(styles.layer, hover && styles.hover, weight === 'thick' && styles.thick, solid && styles.solid)}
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

export { pressRef } from './press';

/** Loads what moves and bends glass now, rather than the first time the page is used (see glisse/load.ts). */
export { loadEngine as loadGlass } from '../glisse';
