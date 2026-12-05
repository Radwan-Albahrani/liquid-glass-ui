import * as stylex from '@stylexjs/stylex';
import { Switch as Root } from '@ui-sdk/react/switch';
import { useEffect, useRef, type ComponentProps } from 'react';
import { createSpring, held, whenEngine, type Engine, type Lens, type LensOptions, type Optic, type Rehearsal } from '../glisse';
import { colors } from '../tokens/tokens.stylex';
import { merge } from './merge';
import { withClass } from './Selection';

// iOS 26's switch, ported from Glisse's (github.com/0kzh/glisse, MIT): drawn 160 by 67 at the scale that makes it
// 26px high, its white thumb lifts while held into a lens of clear glass that shows the track a little smaller,
// ringed by the glass and bent at its rim, and follows a drag past the ends on a rubber band. The look is
// Glisse's stylesheet (lg-switch); UI SDK's switch owns the state, its role, keys and form value.

// how far the thumb travels: 57.9 of the 160 it's drawn at, at the scale it's shown at
const TRAVEL = 57.9 * (26 / 67);
const unit = (value: number) => Math.min(1, Math.max(0, value));

// lifted, the thumb is a lens over the track; --lg-switch-bend overrides the strength
const LENS: LensOptions = {
  strength: 0.45,
  strengthProperty: '--lg-switch-bend',
  dispersion: 1,
  depth: 2,
  dome: 6,
  splay: 0.4,
};

// WebKit filters too slowly to keep up with a drag, so there the thumb draws the same lens itself
const OPTIC: Optic['tune'] = { depth: 0.35, bend: 0.6, dispersion: 0.5, blur: 1, zoom: 0.8, saturate: 1.45, rim: 0.9 };

const STEPS = 20;

const styles = stylex.create({
  root: { '--lg-ring': colors.focus, flexShrink: 0 },
});

const isOn = (el: Element) => el.getAttribute('aria-checked') === 'true';
const isOff = (el: Element) => el.matches(':disabled, [data-disabled], [data-readonly]');

/** Draws a switch's first lift ahead of its first press on a hidden copy, as a bar's is (see Selection.tsx). */
function rehearse(
  { quiet, unseen, understudy, createLens, idleFrame, rehearsing, kindOf }: Engine,
  el: HTMLElement,
  busy: () => boolean,
): Rehearsal {
  let copy: HTMLElement | null = null;
  let lens: Lens | null = null;
  let stopFrame: (() => void) | null = null;
  const end = () => {
    stopFrame?.();
    lens?.destroy();
    copy?.remove();
    lens = copy = null;
  };
  const run = (done: (drew?: boolean) => void) => {
    const parts = quiet() || busy() || unseen(el) ? null : partsOf((copy = understudy(el)));
    if (!copy || !parts) {
      end();
      done();
      return;
    }
    const { thumb, face, inset, bed } = parts;
    const shown = copy;
    const drawn = createLens(thumb, inset, LENS, bed);
    lens = drawn;
    let step = 0;
    stopFrame = idleFrame(function next() {
      if (step === STEPS) {
        end();
        done(true);
        return;
      }
      const amount = ++step / STEPS;
      thumb.style.transform = `translate(${amount * TRAVEL}px, -50%) scale(${0.65 + 0.25 * amount})`;
      face.style.opacity = String(1 - 0.85 * amount);
      shown.style.setProperty('--lg-lift', String(amount));
      drawn.setActive(true);
      drawn.update();
      stopFrame = idleFrame(next);
    });
  };
  return rehearsing(run, end, () => kindOf(el, el.querySelector('.lg-switch-thumb') ?? el), el);
}

/** A switch's parts, found by Glisse's classes. */
function partsOf(el: HTMLElement) {
  const part = (selector: string) => el.querySelector<HTMLElement>(selector);
  const [bed, track, fill, inset, insetFill, thumb, face] = [
    '.lg-switch-bed',
    '.lg-switch-track',
    '.lg-switch-fill',
    '.lg-switch-inset',
    '.lg-switch-inset .lg-switch-fill',
    '.lg-switch-thumb',
    '.lg-thumb-face',
  ].map(part);
  if (!bed || !track || !fill || !inset || !insetFill || !thumb || !face) return null;
  return { bed, track, fill, inset, insetFill, thumb, face };
}

/**
 * An iOS 26 switch (UI SDK's switch): tap it, or hold the thumb, which lifts into a lens, and drag it across.
 * Label it: wrap it with its text in a <label>, or give it aria-label.
 */
export function Switch({ className, style, ...props }: Omit<ComponentProps<typeof Root>, 'children'>) {
  const ref = useRef<HTMLButtonElement>(null);
  const rehearsal = useRef<Rehearsal | null>(null);

  useEffect(() => {
    const el = ref.current;
    const parts = el && partsOf(el);
    if (!el || !parts) return;
    const { bed, track, fill, inset, insetFill, thumb, face } = parts;
    const fills = [fill, insetFill];
    // the lens comes with the rest of Glisse, once the page is used: the thumb springs and lifts before then
    let lens: Lens | null = null;
    let x = 0;
    let scale = 0.65;
    const paint = () => {
      thumb.style.transform = `translate(${x}px, -50%) scale(${scale})`;
      lens?.update();
    };

    const initial = isOn(el) ? 1 : 0;
    const position = createSpring(initial, 1000, 80, (value) => {
      x = value * TRAVEL;
      paint();
    });
    const color = createSpring(initial, 1000, 80, (value) => {
      for (const f of fills) f.style.opacity = String(unit(value));
    });
    const lift = createSpring(0, 2000, 80, (value) => {
      scale = 0.65 + 0.25 * value;
      face.style.opacity = String(1 - 0.85 * unit(value));
      el.style.setProperty('--lg-lift', String(unit(value)));
      lens?.setActive(value > 0.01);
      paint();
    });
    position.paint();
    color.paint();
    lift.paint();

    let gesture: {
      id: number;
      x: number;
      y: number;
      from: number;
      moved: boolean;
      at: number;
      box: DOMRect;
      scale: number;
    } | null = null;
    let ignoreClick = false;
    let ours = false;
    const busy = () => !!gesture || isOff(el);
    let ready: () => void = () => undefined;
    const unwait = whenEngine((engine) => {
      const filtered = () => engine.createLens(thumb, inset, LENS, bed);
      const drawn = engine.boxUnits() && engine.drawsGlass();
      lens = drawn
        ? engine.createOpticLens(thumb, null, LENS, {
            layers: () => [track, fill],
            replaces: bed,
            tune: OPTIC,
            instead: filtered,
          })
        : filtered();
      ready = drawn
        ? engine.liftAhead((amount) => {
            lift.set(amount, true);
          }, busy)
        : (rehearsal.current = rehearse(engine, el, busy));
      lift.paint();
    });

    // UI SDK's switch says whether it's on: follow it, whatever changed it
    const sync = () => {
      position.set(isOn(el) ? 1 : 0);
      color.set(isOn(el) ? 1 : 0);
    };
    const checks = new MutationObserver(() => {
      if (!gesture) sync();
    });
    checks.observe(el, { attributeFilter: ['aria-checked'] });

    const settle = (next?: boolean) => {
      const old = gesture;
      gesture = null;
      lift.set(0);
      if (old && el.hasPointerCapture(old.id)) el.releasePointerCapture(old.id);
      if (next === undefined || next === isOn(el)) {
        sync();
        return;
      }
      // a press that changes it ends in a click of our own, UI SDK's toggle; the pointer's is let go
      ours = true;
      el.click();
      ours = false;
      requestAnimationFrame(sync);
    };

    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || isOff(el)) return;
      event.preventDefault();
      ignoreClick = false;
      const box = el.getBoundingClientRect();
      gesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        from: isOn(el) ? 1 : 0,
        moved: false,
        at: performance.now(),
        box,
        // the pointer moves in the screen's px, the thumb in the switch's own
        scale: el.offsetWidth && box.width ? box.width / el.offsetWidth : 1,
      };
      el.setPointerCapture(event.pointerId);
      lift.set(1);
    };

    const move = (event: PointerEvent) => {
      if (event.pointerId !== gesture?.id) return;
      const dx = (event.clientX - gesture.x) / gesture.scale;
      const dy = Math.abs(event.clientY - gesture.y);
      // a quick vertical swipe is a scroll; once held, the switch keeps it
      if (!held(gesture.at, gesture.moved) && dy > 10 && dy > Math.abs(dx) + 4) {
        ignoreClick = true;
        settle();
        return;
      }
      if (!gesture.moved && Math.abs(dx) < 4) return;
      gesture.moved = true;
      const value = gesture.from + dx / TRAVEL;
      const overshoot = value < 0 ? value : value > 1 ? value - 1 : 0;
      position.set(unit(value) + overshoot / 22);
      color.set(value > 0.5 ? 1 : 0);
    };

    const up = (event: PointerEvent) => {
      if (event.pointerId !== gesture?.id) return;
      ignoreClick = true;
      const { from, x: x0, moved, box, scale: s } = gesture;
      const value = from + (event.clientX - x0) / s / TRAVEL;
      // a drag lands where it's let go; a tap only counts on the switch
      const near = event.clientY >= box.top - 24 && event.clientY <= box.bottom + 24;
      settle(moved ? value > 0.5 : near ? !isOn(el) : undefined);
    };

    const keep = (event: TouchEvent) => {
      if (gesture && event.cancelable && held(gesture.at, gesture.moved)) event.preventDefault();
    };

    const cancel = () => {
      if (!gesture) return;
      ignoreClick = true;
      settle();
    };

    // the pointer's click after a press was answered at release; ours and the keys' clicks pass
    const click = (event: MouseEvent) => {
      if (ours || event.detail === 0 || !ignoreClick) return;
      ignoreClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('lostpointercapture', cancel);
    el.addEventListener('touchmove', keep, { passive: false });
    el.addEventListener('click', click, true);
    return () => {
      rehearsal.current = null;
      unwait();
      ready();
      checks.disconnect();
      for (const spring of [position, color, lift]) spring.stop();
      lens?.destroy();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
      el.removeEventListener('lostpointercapture', cancel);
      el.removeEventListener('touchmove', keep);
      el.removeEventListener('click', click, true);
    };
  }, []);

  // a switch that was disabled as the page went idle rehearses once it no longer is
  useEffect(() => {
    if (!props.disabled) rehearsal.current?.retry();
  }, [props.disabled]);

  return (
    <Root ref={ref} {...props} {...merge(withClass('lg-switch', stylex.props(styles.root)), { className, style })}>
      <span className="lg-switch-bed" aria-hidden>
        <span className="lg-switch-track">
          <span className="lg-switch-fill" />
        </span>
      </span>
      <span className="lg-switch-bed lg-switch-inset" aria-hidden>
        <span className="lg-switch-track">
          <span className="lg-switch-fill" />
        </span>
      </span>
      <span className="lg-switch-thumb" aria-hidden>
        <span className="lg-thumb-face" />
      </span>
    </Root>
  );
}
