// The selection a row of choices shares, as iOS 26 draws it: a thumb (a segmented control's) or a tinted well (a
// tab bar's) that springs between the choices, follows a drag, and lifts while held into a lens of clear glass
// that magnifies and bends the labels under its rim. Ported from Glisse's segments.tsx (github.com/0kzh/glisse,
// MIT): its springs, lens options, lift and drag are Glisse's; its look is Glisse's stylesheet, by class. Here the
// choices are UI SDK's parts, which own selection, roles and keys: a press or a drag ends in a click on the choice
// it lands on, and the selection is read back off the parts. Choices may differ in width.
import * as stylex from '@stylexjs/stylex';
import { Children, isValidElement, useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { colors, font, radius } from '../tokens/tokens.stylex';
import {
  createSpring,
  held,
  refractsBackdrop,
  useBend,
  whenEngine,
  type BackdropLens,
  type Engine,
  type Lens,
  type LensOptions,
} from '../glisse';

export type SelectionKind = 'segmented' | 'tab-bar';

interface Parts {
  bar: HTMLElement;
  glass: HTMLElement;
  /** A segmented control's thumb, under the labels. A tab bar has none. */
  thumb: HTMLElement | null;
  labels: HTMLElement;
  lensed: HTMLElement;
  lens: HTMLElement;
  tint: HTMLElement;
  row: HTMLElement;
}

interface Controller {
  /** Draws the selection as it's held, this far lifted: for the rehearsal. */
  hold(amount: number): void;
  destroy(): void;
}

/** A choice's place, in the bar's own px from the start of its padding box. */
interface Slot {
  center: number;
  width: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
// Glisse's springs (stiffness, damping; mass 1): the slide and the lift at rest, and while a finger drags it
const REST = [1024, 58.9, 676, 47.8] as const;
const DRAG = [2500, 94, 576, 44.2] as const;
// Glisse's distances: how far a press moves before it's a drag, and how far past the bar a press still counts
const SLOP = 6;
const REACH = 24;
const within = (event: PointerEvent, box: DOMRect) =>
  event.clientX >= box.left - REACH &&
  event.clientX <= box.right + REACH &&
  event.clientY >= box.top - REACH &&
  event.clientY <= box.bottom + REACH;
// how far the lens lifts before it drops under the labels on a light page
const UNDER = 0.5;

// A tab bar's lens bends its labels at the rim as iOS 26.1's does: what's 11px in is drawn out to the rim, pulled
// 7px at the edge, softened and split into colours. --lg-tab-bend overrides the strength, --lg-tab-dispersion the split.
const TAB_LENS: LensOptions = {
  strength: 0.2,
  strengthProperty: '--lg-tab-bend',
  dispersion: 4,
  dispersionProperty: '--lg-tab-dispersion',
  depth: 4,
  dome: 0,
  splay: 1,
  ink: true,
  blur: 3,
  lightLifts: true,
};

// a segmented control's lens: a narrower band and a little dispersion. --lg-segment-bend overrides the strength.
const SEGMENT_LENS: LensOptions = {
  strength: 0.3,
  strengthProperty: '--lg-segment-bend',
  dispersion: 0.1,
  depth: 2.5,
  dome: 0,
  splay: 1,
  lightLifts: true,
};

const CHOSEN = ['data-checked', 'data-selected'];
const chosen = (tab: Element) => CHOSEN.some((name) => tab.hasAttribute(name));
const off = (tab: Element) => tab.hasAttribute('data-disabled');

function attach(
  { bar, glass, thumb, labels, lensed, lens, tint, row }: Parts,
  options: LensOptions,
  bendsBackdrop: boolean,
  ahead = true,
): Controller {
  const tabs = [...labels.querySelectorAll<HTMLElement>('.lg-tab')];
  const copies = [lensed, row].map((parent) => [...parent.querySelectorAll<HTMLElement>(':scope > .lg-tab-copy')]);
  let slots: Slot[] = [];
  // the drawn element's width, the gap between the selection and its slot's edges, and how much it grows lifted
  let drawn = 0;
  let height = 0;
  let inset = 0;
  let padding = 0;
  let growX = 16;
  let growY = 12;
  let active = -1;
  let shown = false;
  let settleFrame = 0;
  let gesture: {
    id: number;
    x: number;
    y: number;
    /** The choice pressed, and its middle. */
    pressed: number;
    anchor: number;
    moved: boolean;
    box: DOMRect;
    scale: number;
    at: number;
  } | null = null;
  const state = { center: 0, width: 0, lift: 0 };
  // the lenses come with the rest of Glisse, once the page is used: the selection moves and lifts before then.
  // Through the lifted lens the labels in full colour stand in for the tint, refracted; on a light page the lifted
  // lens also bends what's behind it, where the browser can
  let refraction: Lens | null = null;
  let backdrop: BackdropLens | null = null;
  let lensing = false;
  const unwait = whenEngine((engine) => {
    refraction = engine.createLens(lens, lensed, options, labels);
    backdrop = bendsBackdrop && refractsBackdrop() ? engine.createBackdropLens(lens, options) : null;
    if (lensing) refraction.setActive(true);
  });

  const slot = (index: number) => slots[clamp(index, 0, slots.length - 1)] ?? { center: 0, width: 0 };
  const widthOf = (index: number) => Math.max(0, slot(index).width - 2 * inset);

  // whether the selection is off the selected choice: over it, it draws that choice's label itself
  const mark = () => bar.toggleAttribute('data-away', active < 0 || Math.abs(state.center - slot(active).center) > 0.5);

  const size = (width: number) => {
    if (!width || width === drawn) return;
    drawn = width;
    for (const el of [lens, tint, thumb]) if (el) el.style.width = `${width}px`;
  };

  const measure = () => {
    const style = getComputedStyle(bar);
    padding = parseFloat(style.paddingLeft) || 0;
    inset = parseFloat(style.getPropertyValue('--lg-thumb-inset')) || 0;
    growX = parseFloat(style.getPropertyValue('--lg-lens-grow-x')) || 0;
    growY = parseFloat(style.getPropertyValue('--lg-lens-grow-y')) || 0;
    const box = bar.getBoundingClientRect();
    const scale = bar.offsetWidth && box.width ? box.width / bar.offsetWidth : 1;
    slots = tabs.map((tab) => {
      const r = tab.getBoundingClientRect();
      const width = r.width / scale;
      return { center: (r.left - box.left) / scale - bar.clientLeft - padding + width / 2, width };
    });
    // the copies are laid out as the choices are, to the fraction of a pixel
    for (const list of copies) list.forEach((copy, i) => (copy.style.width = `${slot(i).width}px`));
    height = lens.offsetHeight;
    if (active >= 0) size(widthOf(active));
  };

  const paint = () => {
    const { center, width, lift } = state;
    if (!drawn || !height) return;
    const sx = (width + growX * lift) / drawn;
    const sy = 1 + (growY / height) * lift;
    // scaled about its middle, the drawn element stands at its slot's inset before it's moved
    const x = center - inset - drawn / 2;
    const transform = `translateX(${x}px) scale(${sx}, ${sy})`;
    lens.style.transform = tint.style.transform = transform;
    if (thumb) thumb.style.transform = transform;
    lens.style.setProperty('--lg-lift', String(clamp(lift, 0, 1)));
    lens.style.setProperty('--lg-lift-y', String(sy));
    // the tint's row of labels sits where the labels do, against the tint's scale about its middle
    row.style.transform = `scale(${1 / sx}, ${1 / sy}) translate(${-x + (sx - 1) * (inset + drawn / 2)}px, ${(sy - 1) * (inset + height / 2)}px)`;
    if (!gesture && lift < 0.01) delete bar.dataset.refracting;
    mark();
    if (lift > 0.01 !== lensing) {
      lensing = lift > 0.01;
      bar.toggleAttribute('data-lensing', lensing);
      refraction?.setActive(lensing);
    }
    // the bend grows as the lens lifts and fades as it settles, never switching on or off at a visible strength
    const amount = clamp(lift, 0, 1);
    const under = clamp((lift - UNDER) / (1 - UNDER), 0, 1);
    lens.style.setProperty('--lg-rest', String(clamp(1 - lift / UNDER, 0, 1)));
    lens.style.setProperty('--lg-under', String(under));
    bar.toggleAttribute('data-under', lift > UNDER);
    refraction?.update(amount);
    backdrop?.update(under);
  };

  const center = createSpring(0, REST[0], REST[1], (value) => {
    state.center = value;
    paint();
  });
  const width = createSpring(0, REST[0], REST[1], (value) => {
    state.width = value;
    paint();
  });
  const lift = createSpring(0, REST[2], REST[3], (value) => {
    state.lift = value;
    paint();
  });

  const move = (to: number, across: number, lifted: boolean, instant = false) => {
    const [slideStiffness, slideDamping, liftStiffness, liftDamping] = gesture ? DRAG : REST;
    center.tune(slideStiffness, slideDamping);
    width.tune(slideStiffness, slideDamping);
    lift.tune(liftStiffness, liftDamping);
    center.set(to, instant);
    width.set(across, instant);
    lift.set(lifted ? 1 : 0, instant);
  };

  const settle = (instant = false) => {
    // a new selection is marked before the next frame, so its label never blinks out ahead of the selection
    mark();
    if (gesture) return;
    const show = active >= 0;
    if (show) delete bar.dataset.hidden;
    else bar.dataset.hidden = '';
    if (show) {
      size(widthOf(active));
      move(slot(active).center, widthOf(active), false, instant || !shown);
    }
    shown = show;
  };

  // where a drag has the selection's middle: the pointer moves in the screen's px, the lens in the bar's own
  const position = (event: PointerEvent, from: NonNullable<typeof gesture>) =>
    clamp(from.anchor + (event.clientX - from.x) / from.scale, slot(0).center, slot(slots.length - 1).center);

  // the nearest choice to a point, and the width a selection has there, between its neighbours'
  const nearest = (at: number) =>
    slots.reduce((best, s, i) => (Math.abs(s.center - at) < Math.abs(slot(best).center - at) ? i : best), 0);
  const widthAt = (at: number) => {
    const i = slots.findIndex((s) => s.center >= at);
    if (i <= 0) return widthOf(Math.max(0, i));
    const a = slot(i - 1);
    const b = slot(i);
    const t = b.center === a.center ? 0 : (at - a.center) / (b.center - a.center);
    return widthOf(i - 1) + (widthOf(i) - widthOf(i - 1)) * t;
  };

  const light = (event: PointerEvent, box: DOMRect, scale: number) => {
    const x = (event.clientX - box.left) / scale;
    glass.style.setProperty('--lg-x', `${clamp((x / (box.width / scale)) * 100, 0, 100)}%`);
    const left = state.center - state.width / 2;
    lens.style.setProperty('--lg-x', `${clamp(((x - padding - left) / (state.width || 1)) * 100, 0, 100)}%`);
  };

  const release = () => {
    const old = gesture;
    gesture = null;
    delete bar.dataset.lifted;
    delete lens.dataset.pressed;
    if (old && bar.hasPointerCapture(old.id)) bar.releasePointerCapture(old.id);
    return old;
  };

  let suppressClick = false;
  // while the click that chooses at release is ours
  let ours = false;

  const fit = () => {
    measure();
    // on a light page the lifted lens bends the bar behind it and takes a brighter rim: read on each hold
    bar.toggleAttribute('data-light', parseFloat(getComputedStyle(lens).getPropertyValue('--lg-lens-shine')) < 0);
    backdrop?.refit();
  };

  const onPointerDown = (event: PointerEvent) => {
    const tab = (event.target as Element).closest<HTMLElement>('.lg-tab');
    if (!event.isPrimary || event.button !== 0 || gesture || !tab || off(tab) || !tabs.includes(tab)) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    cancelAnimationFrame(settleFrame);
    settleFrame = 0;
    fit();
    const box = bar.getBoundingClientRect();
    const index = tabs.indexOf(tab);
    gesture = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      pressed: index,
      anchor: slot(index).center,
      moved: false,
      box,
      scale: bar.offsetWidth && box.width ? box.width / bar.offsetWidth : 1,
      at: performance.now(),
    };
    suppressClick = false;
    bar.dataset.lifted = '';
    bar.dataset.refracting = '';
    delete bar.dataset.hidden;
    lens.dataset.pressed = '';
    light(event, box, gesture.scale);
    if (!shown || active < 0) size(widthOf(index));
    move(gesture.anchor, widthOf(index), true, !shown);
    shown = true;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== gesture?.id) return;
    const dx = Math.abs(event.clientX - gesture.x);
    const dy = Math.abs(event.clientY - gesture.y);
    // a press that sets off up or down is a scroll, and one that leaves the bar chooses nothing: the lens settles
    // back on the choice already made, and the press's own click is swallowed
    if ((!gesture.moved && dy > SLOP && dy >= dx) || !within(event, gesture.box)) {
      release();
      suppressClick = true;
      settle();
      return;
    }
    if (!gesture.moved && dx > SLOP) {
      // in a row that scrolls sideways, a touch that moves before it's held scrolls the row
      if (scrolls && event.pointerType === 'touch' && !held(gesture.at, false)) {
        release();
        settle();
        return;
      }
      gesture.moved = true;
      bar.setPointerCapture(event.pointerId);
    }
    if (gesture.moved) {
      const at = position(event, gesture);
      move(at, widthAt(at), true);
    }
    light(event, gesture.box, gesture.scale);
  };

  const onPointerEnd = (event: PointerEvent) => {
    if (event.pointerId !== gesture?.id) return;
    // touch captures the choice before a drag captures the bar: the choice's loss is a handoff, not the end
    if (event.type === 'lostpointercapture' && event.target !== bar) return;
    // a tap chooses what it pressed, a drag what the lens is nearest when let go
    let index = gesture.moved ? nearest(position(event, gesture)) : gesture.pressed;
    const landed = tabs[index];
    if (landed && off(landed)) index = active;
    const { moved, box } = gesture;
    release();
    // a tap or a drag chooses only if it ends on the bar, as a press that leaves it on the way would have let go
    if (event.type === 'pointerup' && within(event, box)) {
      // chosen at release, before settling: waiting for the browser's click sends the lens back for a moment
      suppressClick = true;
      // a controlled selection may land after the click: settle on what it is then, or back if it was declined
      settleFrame = requestAnimationFrame(() => {
        settleFrame = 0;
        settle();
      });
      // focused as a press focuses, ringless, before UI SDK's part would focus it as a script does
      tabs[index]?.focus({ preventScroll: true, focusVisible: false });
      ours = true;
      tabs[index]?.click();
      ours = false;
    } else {
      suppressClick = moved;
      settle();
    }
  };

  // a quick swipe that starts on the bar still scrolls the page; a press that has rested there keeps the touch
  const onTouchMove = (event: TouchEvent) => {
    if (gesture && event.cancelable && held(gesture.at, gesture.moved)) event.preventDefault();
  };

  // the pointer's own click after a press or drag was answered at release; ours and the keys' clicks pass
  const onClick = (event: MouseEvent) => {
    if (ours || event.detail === 0 || !suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  // UI SDK's parts say what's selected: follow them, by attribute, whatever changed it
  const sync = () => {
    const index = tabs.findIndex(chosen);
    if (index === active) return;
    cancelAnimationFrame(settleFrame);
    settleFrame = 0;
    active = index;
    for (const list of copies) list.forEach((copy, i) => copy.toggleAttribute('data-selected', i === index));
    settle();
  };
  const chosenChanges = new MutationObserver(sync);
  chosenChanges.observe(labels, { subtree: true, attributes: true, attributeFilter: CHOSEN });

  const reset = () => {
    cancelAnimationFrame(settleFrame);
    settleFrame = 0;
    release();
    settle(true);
  };
  const onVisibilityChange = () => {
    if (document.hidden) reset();
  };
  // A row wider than what scrolls it sideways lets a touch pan it: Glisse's pan-y would keep it from scrolling.
  let scrolls = false;
  let scroller: HTMLElement | null = null;
  for (let at: HTMLElement | null = bar; at && !scroller; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowX)) scroller = at;
  }
  const overflow = () => {
    scrolls = !!scroller && scroller.scrollWidth > scroller.clientWidth + 1;
    if (scrolls) bar.style.touchAction = 'pan-x pan-y';
    else bar.style.removeProperty('touch-action');
  };
  const observer = new ResizeObserver(() => {
    measure();
    overflow();
    if (!gesture) settle(true);
  });

  measure();
  overflow();
  if (scroller) observer.observe(scroller);
  bar.dataset.ready = '';
  bar.addEventListener('pointerdown', onPointerDown);
  // a mouse isn't captured until it has moved, so follow it past the bar
  addEventListener('pointermove', onPointerMove);
  addEventListener('pointerup', onPointerEnd);
  addEventListener('pointercancel', onPointerEnd);
  bar.addEventListener('lostpointercapture', onPointerEnd);
  bar.addEventListener('touchmove', onTouchMove, { passive: false });
  bar.addEventListener('click', onClick, true);
  document.addEventListener('visibilitychange', onVisibilityChange);
  addEventListener('blur', reset);
  observer.observe(bar);
  for (const tab of tabs) observer.observe(tab);
  sync();

  let ready: () => void = () => undefined;
  const unrehearse = ahead
    ? whenEngine((engine) => {
        ready = rehearse(engine, bar, options, bendsBackdrop, () => (gesture ? -1 : active));
      })
    : () => undefined;

  return {
    hold(amount) {
      fit();
      bar.dataset.lifted = bar.dataset.refracting = lens.dataset.pressed = '';
      // lifted, and drawn off its choice toward a neighbour, as a drag draws it
      const toward = slot(active + (active ? -1 : 1));
      center.set(slot(active).center + ((toward.center - slot(active).center) * amount) / 2, true);
      width.set(widthOf(active), true);
      lift.set(amount, true);
    },
    destroy() {
      unrehearse();
      ready();
      cancelAnimationFrame(settleFrame);
      center.stop();
      width.stop();
      lift.stop();
      unwait();
      refraction?.destroy();
      backdrop?.destroy();
      observer.disconnect();
      bar.style.removeProperty('touch-action');
      chosenChanges.disconnect();
      for (const key of ['ready', 'hidden', 'lifted', 'refracting', 'lensing', 'away', 'light', 'under']) {
        bar.removeAttribute(`data-${key}`);
      }
      bar.removeEventListener('pointerdown', onPointerDown);
      removeEventListener('pointermove', onPointerMove);
      removeEventListener('pointerup', onPointerEnd);
      removeEventListener('pointercancel', onPointerEnd);
      bar.removeEventListener('lostpointercapture', onPointerEnd);
      bar.removeEventListener('touchmove', onTouchMove);
      bar.removeEventListener('click', onClick, true);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      removeEventListener('blur', reset);
    },
  };
}

const STEPS = 20;

/**
 * Draws a bar's first lift ahead of its first press, where it can't be seen: a browser readies what it draws a lift
 * with on first drawing it, and a press would wait while it did. While the page is idle, a copy of the bar, all but
 * transparent and out of reach, lifts its selection once, a step each frame the page can spare, and is gone.
 */
function rehearse(
  { quiet, unseen, understudy, refractSelection, idleFrame, rehearsing, kindOf }: Engine,
  bar: HTMLElement,
  options: LensOptions,
  bendsBackdrop: boolean,
  selected: () => number,
): () => void {
  let copy: HTMLElement | null = null;
  let instance: Controller | null = null;
  let unfit: (() => void) | null = null;
  let stopFrame: (() => void) | null = null;
  const end = () => {
    stopFrame?.();
    unfit?.();
    instance?.destroy();
    copy?.remove();
    instance = copy = unfit = null;
  };
  const run = (done: (drew?: boolean) => void) => {
    if (quiet() || selected() < 0 || unseen(bar)) {
      done();
      return;
    }
    copy = understudy(bar);
    const parts = partsOf(copy);
    if (!parts) {
      end();
      done();
      return;
    }
    // the lens is fitted as the bar's own is, by useRefraction
    unfit = refractSelection(parts.lens, !bendsBackdrop);
    const held = attach(parts, options, bendsBackdrop, false);
    instance = held;
    let step = 0;
    stopFrame = idleFrame(function next() {
      if (step === STEPS) {
        end();
        done(true);
        return;
      }
      held.hold(++step / STEPS);
      stopFrame = idleFrame(next);
    });
  };
  return rehearsing(run, end, () => kindOf(bar, bar.querySelector('.lg-tab-lens') ?? bar), bar);
}

/** A bar's parts, found by Glisse's classes. */
function partsOf(bar: HTMLElement): Parts | null {
  const part = (selector: string) => bar.querySelector<HTMLElement>(`:scope > ${selector}`);
  const [glass, labels, lensed, lens, tint] = [
    '.lg-tab-bar-glass',
    '.lg-tab-labels',
    '.lg-tab-lensed',
    '.lg-tab-lens',
    '.lg-tab-tint',
  ].map(part);
  const row = tint?.querySelector<HTMLElement>('.lg-tab-row');
  if (!glass || !labels || !lensed || !lens || !tint || !row) return null;
  return { bar, glass, thumb: part('.lg-segmented-thumb'), labels, lensed, lens, tint, row };
}

const styles = stylex.create({
  // the labels fill the bar, which may be stretched across its container
  labels: { flexGrow: 1, minWidth: 0 },
  equal: { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: '1fr' },
  // iOS 26's tab badge: a small red capsule over the icon's top end, or after a label without one
  badge: {
    display: 'inline-grid',
    placeItems: 'center',
    boxSizing: 'border-box',
    minWidth: 17,
    height: 17,
    paddingInline: 5,
    marginInlineStart: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.badFill,
    color: colors.onAccent,
    fontFamily: font.sans,
    fontSize: 12,
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: 0,
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  },
  dot: { minWidth: 10, width: 10, height: 10, paddingInline: 0 },
  badged: { position: 'relative' },
  onIcon: { position: 'absolute', top: -4, insetInlineStart: 'calc(100% - 10px)', marginInlineStart: 0 },
  // read with the label, never seen
  unseen: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
});

/** StyleX's props with one of Glisse's classes before its own, which is how its stylesheet finds the part. */
export const withClass = (name: string, props: { className?: string; style?: CSSProperties }) => ({
  ...props,
  className: props.className ? `${name} ${props.className}` : name,
});

/** A count on a choice, or `true` for a dot. */
export type ChoiceBadge = number | string | true;

/** What a badge adds to its choice's name: the count, or for a dot its label ("new" unless given). */
export const badgeName = (badge: ChoiceBadge | undefined, label?: string) =>
  badge === undefined ? undefined : (label ?? (badge === true ? 'new' : String(badge)));

/** The badge as drawn, on a choice's icon or after its text; its name is read with the label (see badgeName). */
export function BadgeMark({ badge, onIcon }: { badge: ChoiceBadge; onIcon?: boolean }) {
  const dot = badge === true;
  return (
    <span aria-hidden {...stylex.props(styles.badge, dot && styles.dot, onIcon && styles.onIcon)} data-badge="">
      {dot ? null : badge}
    </span>
  );
}

/** A choice's face: its label, under its icon if it has one, in the classes the selection's copies share. */
export function ChoiceFace({
  icon,
  badge,
  badgeLabel,
  children,
}: {
  icon?: ReactNode;
  badge?: ChoiceBadge;
  badgeLabel?: string;
  children?: ReactNode;
}) {
  const label = <NamedLabel named={badgeName(badge, badgeLabel)}>{children}</NamedLabel>;
  if (icon === undefined)
    return (
      <span className="lg-tab-text">
        {label}
        {badge !== undefined && <BadgeMark badge={badge} />}
      </span>
    );
  return (
    <>
      <span aria-hidden {...withClass('lg-tab-icon', stylex.props(badge !== undefined && styles.badged))}>
        {icon}
        {badge !== undefined && <BadgeMark badge={badge} onIcon />}
      </span>
      <span className="lg-tab-label">{label}</span>
    </>
  );
}

/**
 * A label read with its badge's name ("Needs you, 3"). The whole name is one hidden run of text: browsers would put
 * a space before a separate hidden run, as it's out of the line.
 */
export function NamedLabel({ named, children }: { named: string | undefined; children?: ReactNode }) {
  if (named === undefined) return children;
  return (
    <>
      <span aria-hidden>{children}</span>
      <span {...stylex.props(styles.unseen)}>
        {children}, {named}
      </span>
    </>
  );
}

export interface ChoiceFaceData {
  value: string;
  icon?: ReactNode;
  badge?: ChoiceBadge;
  badgeLabel?: string;
  label: ReactNode;
}

/** The faces of the choices among `children`, by their `value`, for the selection's copies of them. */
export function facesOf(children: ReactNode): ChoiceFaceData[] {
  return Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{ value?: unknown; icon?: ReactNode; badge?: ChoiceBadge; badgeLabel?: string; children?: ReactNode }>(
        child,
      )
    )
      return [];
    const { value, icon, badge, badgeLabel, children: label } = child.props;
    return typeof value === 'string' ? [{ value, icon, badge, badgeLabel, label }] : [];
  });
}

/**
 * Everything of the selection that goes inside the bar (`bar`, which takes the `lg-segmented` or `lg-tab-bar`
 * class): its glass, the thumb, the labels around `children` (the choices, each with the `lg-tab` class and a
 * ChoiceFace inside a `lg-tab-face` span), the lens's and the tint's copies of them, and the lens.
 */
export function SelectionParts({
  bar,
  kind,
  faces,
  flat,
  equal,
  children,
}: {
  bar: RefObject<HTMLElement | null>;
  kind: SelectionKind;
  faces: ChoiceFaceData[];
  /** Frosts without bending, for a bar that sits in content rather than floats over it. */
  flat?: boolean;
  /** Every choice as wide as the widest, as iOS lays out a segmented control's. */
  equal?: boolean;
  children?: ReactNode;
}) {
  const segmented = kind === 'segmented';
  const glass = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const signature = faces.map((face) => face.value).join('\n');

  useBend(glass);
  // the lens bends what's behind it where the browser can: the tab bar's with its own lens, in attach
  useBend(lens, true, segmented);

  useEffect(() => {
    const parts = bar.current && partsOf(bar.current);
    if (!parts) return;
    const instance = attach(parts, segmented ? SEGMENT_LENS : TAB_LENS, !segmented);
    return () => {
      instance.destroy();
    };
  }, [bar, signature, segmented]);

  const copies = faces.map((face) => (
    <span key={face.value} className="lg-tab-copy">
      <ChoiceFace icon={face.icon} badge={face.badge} badgeLabel={face.badgeLabel}>
        {face.label}
      </ChoiceFace>
    </span>
  ));
  return (
    <>
      <span ref={glass} className="lg-glass lg-tab-bar-glass" aria-hidden data-glisse-refraction={flat ? 'off' : undefined} />
      {segmented && <span className="lg-segmented-thumb" aria-hidden data-liquid-pill="" />}
      <span role="none" {...withClass('lg-tab-labels', stylex.props(styles.labels, equal && styles.equal))}>
        {children}
      </span>
      <span className="lg-tab-labels lg-tab-lensed" aria-hidden>
        {copies}
      </span>
      <span className="lg-tab-tint" aria-hidden>
        <span className="lg-tab-row">{copies}</span>
      </span>
      <span ref={lens} className="lg-glass lg-tab-lens" aria-hidden>
        <span className="lg-tab-rim" />
      </span>
    </>
  );
}
