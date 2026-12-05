// Glisse in two parts. What glass looks like at rest (its frost from styles.css, its rim from rim.ts) is here from
// the first frame. What makes it move and bend (lenses, the drawn bend, presses and their rehearsals: engine.ts) is
// most of Glisse's weight and nothing a page shows before it's touched, so it loads the first time the page is
// pressed, typed into or scrolled, or when an app asks for it (loadEngine). Glass made before then takes it as it
// arrives; glass made after, at once.
import { useEffect, useRef, type RefObject } from 'react';

import { useLayout } from './internal/layout';
import { glassUnder, paintRim } from './internal/rim';
import type { Fitted } from './internal/refraction';

export type Engine = typeof import('./engine');

let loaded: Engine | null = null;
let loading: Promise<Engine> | null = null;
const waiting = new Set<(engine: Engine) => void>();

/** Glisse's engine, if it has loaded. */
export const engine = (): Engine | null => loaded;

/** Loads the engine now, as the first press would. */
export function loadEngine(): Promise<Engine> {
  loading ??= import('./engine').then((made) => {
    loaded = made;
    for (const then of Array.from(waiting)) then(made);
    waiting.clear();
    return made;
  });
  return loading;
}

// What says the page is being used: from then on its glass may move.
const STIRS = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'];
let listening = false;

function listen(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  const stirred = () => {
    for (const name of STIRS) window.removeEventListener(name, stirred, true);
    void loadEngine();
  };
  for (const name of STIRS) window.addEventListener(name, stirred, { capture: true, passive: true });
}

/** Calls `then` with the engine: now if it has loaded, else once it has. Returns the function that stops waiting. */
export function whenEngine(then: (engine: Engine) => void): () => void {
  if (loaded) {
    then(loaded);
    return () => undefined;
  }
  waiting.add(then);
  listen();
  return () => waiting.delete(then);
}

// The rim, kept to the glass's size and the page's light or dark until the engine takes over its fitting.
function keepRim(element: HTMLElement): () => void {
  element.toggleAttribute('data-within', !!glassUnder(element));
  paintRim(element);
  let size = '';
  const resized = new ResizeObserver(() => {
    const now = `${element.offsetWidth}x${element.offsetHeight}`;
    if (now !== size && size) paintRim(element);
    size = now;
  });
  resized.observe(element);
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const recolour = () => {
    paintRim(element);
  };
  scheme.addEventListener('change', recolour);
  return () => {
    resized.disconnect();
    scheme.removeEventListener('change', recolour);
  };
}

/**
 * Bends what's behind the element and keeps its rim (see useRefraction, in internal/refraction.ts). Its rim is
 * painted before its first frame; the bend comes with the engine.
 */
export function useBend(ref: RefObject<HTMLElement | null>, selection = false, bendsBackdrop = true): void {
  const fitted = useRef<Fitted | null>(null);
  useLayout(() => {
    const element = ref.current;
    if (!element) return;
    let made: Fitted | null = null;
    // A selection's rims are only seen lifted, which a press does: the engine fits them.
    let unkeep = selection || loaded ? null : keepRim(element);
    const stop = whenEngine((engine) => {
      unkeep?.();
      unkeep = null;
      made = fitted.current = engine.attachRefraction(element, selection, bendsBackdrop);
    });
    return () => {
      stop();
      unkeep?.();
      fitted.current = null;
      made?.stop();
    };
  }, [ref, selection, bendsBackdrop]);
  // After every render: cheap when nothing changed, as the maps are cached.
  useEffect(() => {
    fitted.current?.refit();
  });
}

/** Glisse's press on glass (see usePress, in internal/press.ts), once the engine has loaded. */
export function useGlassPress(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    const element = ref.current;
    if (!element || !active) return;
    let unpress: (() => void) | null = null;
    const stop = whenEngine((engine) => {
      unpress = engine.attachGlassPress(element);
    });
    return () => {
      stop();
      unpress?.();
    };
  }, [ref, active]);
}
