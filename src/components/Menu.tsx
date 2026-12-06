import * as stylex from '@stylexjs/stylex';
import {
  Menu as Root,
  MenuCheckboxItem as CheckboxItemPart,
  MenuContent as ContentPart,
  MenuContextTrigger as ContextTriggerPart,
  MenuGroup,
  MenuGroupLabel as GroupLabelPart,
  MenuItem as ItemPart,
  MenuItemIcon as ItemIconPart,
  MenuItemIndicator as IndicatorPart,
  MenuRadioGroup,
  MenuRadioItem as RadioItemPart,
  MenuSeparator as SeparatorPart,
  MenuTrigger as TriggerPart,
} from '@ui-sdk/react/menu';
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from 'react';
import { boxWithin, useLiquid } from '../motion/liquid';
import { morphFrame } from '../motion/morph';
import { springs } from '../motion/presets';
import { createSpring, reducedMotion } from '../motion/spring';
import { easing } from '../tokens/motion.stylex';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { buttonLook, ButtonFace, type ButtonSize, type ButtonVariant } from './Button';
import { GlassLayer, glassHost, type GlassWeight } from './Glass';
import { Icon } from './Icon';
import { merge } from './merge';
import { pressRef } from './press';

// how long springs.morphBack takes to run back through its start (it stops there)
const MORPH_BACK_MS = 320;

const entering = ':is([data-starting-style])';
const leaving = ':is([data-ending-style])';
const lit = ':is([data-highlighted])';
const off = ':is([data-disabled])';

/**
 * The popup motion every glass popup shares (menus, selects, popovers, tooltips), at iOS's pace: it grows out of
 * the point it was opened from, from 0.9 of its size in about 0.2 s, its content fading (and on a desktop
 * sharpening) in as it does, and shrinks back there in about 0.15 s. Transform and opacity only: the frost is
 * never animated.
 */
export const popupMotion = stylex.create({
  surface: {
    transformOrigin: 'var(--transform-origin)',
    transitionProperty: 'transform',
    transitionDuration: { default: easing.popupMs, [leaving]: easing.popupOutMs, [media.still]: '0s' },
    transitionTimingFunction: { default: easing.popup, [leaving]: easing.popupOut },
    transform: { default: 'none', [entering]: 'scale(0.9)', [leaving]: 'scale(0.9)' },
  },
  wrap: { position: 'absolute', inset: 0, borderRadius: 'inherit', zIndex: -1 },
  // the material and the content fade on their own: an opacity on the popup itself would stop its frost
  layer: {
    transitionProperty: 'opacity',
    transitionDuration: { default: '120ms', [stylex.when.ancestor(':is([data-ending-style])')]: '150ms', [media.still]: '0s' },
    opacity: {
      default: 1,
      [stylex.when.ancestor(':is([data-starting-style])')]: 0,
      [stylex.when.ancestor(':is([data-ending-style])')]: 0,
    },
  },
  content: {
    transitionProperty: 'opacity, filter',
    transitionDuration: { default: '160ms', [stylex.when.ancestor(':is([data-ending-style])')]: '120ms', [media.still]: '0s' },
    transitionTimingFunction: 'ease-out',
    opacity: {
      default: 1,
      [stylex.when.ancestor(':is([data-starting-style])')]: 0,
      [stylex.when.ancestor(':is([data-ending-style])')]: 0,
    },
    // a blur redrawn each frame is too dear on a phone: there it only fades
    filter: {
      default: 'none',
      [media.desktop]: {
        default: 'none',
        [stylex.when.ancestor(':is([data-starting-style])')]: 'blur(4px)',
        [stylex.when.ancestor(':is([data-ending-style])')]: 'blur(2px)',
      },
    },
  },
});

const styles = stylex.create({
  popup: {
    minWidth: { default: 250, [media.desktop]: 210 },
    maxWidth: 'min(320px, calc(100vw - 24px))',
    margin: 0,
    padding: 0,
    borderRadius: { default: radius.menu, [media.desktop]: radius.md },
    outline: 'none',
  },
  // the list scrolls, not the card, so the glass can leave the card's box while it morphs
  list: {
    position: 'relative',
    display: 'grid',
    maxHeight: 'var(--available-height)',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    padding: { default: space.sm, [media.desktop]: space.xs },
    borderRadius: 'inherit',
    scrollbarWidth: 'none',
  },
  // morphing: the shadow and edge go with the glass
  morphHost: { boxShadow: 'none' },
  morphSurface: { boxShadow: `0 0 0 0.5px ${glass.edge}, ${glass.shadow}`, transformOrigin: '50% 50%' },
  morphList: { transformOrigin: '0 0' },
  glyph: {
    position: 'absolute',
    top: 0,
    left: 0,
    display: 'grid',
    placeItems: 'center',
    color: glass.fg,
    pointerEvents: 'none',
    transformOrigin: '50% 50%',
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0 0',
    borderRadius: { default: radius.md, [media.desktop]: radius.xs },
    backgroundColor: glass.highlight,
    opacity: 0,
    pointerEvents: 'none',
  },
  item: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: space.lg,
    minHeight: { default: 44, [media.desktop]: 28 },
    paddingInline: { default: space.xl, [media.desktop]: space.md },
    borderRadius: { default: radius.md, [media.desktop]: radius.xs },
    fontFamily: font.sans,
    fontSize: { default: text.body, [media.desktop]: text.footnote },
    color: { default: glass.fg, [off]: glass.muted },
    opacity: { default: 1, [off]: 0.6 },
    cursor: { default: 'default', [off]: 'default' },
    outline: 'none',
    userSelect: 'none',
    WebkitTapHighlightColor: 'transparent',
  },
  destructive: { color: { default: glass.bad, [off]: glass.muted } },
  // without the glide (reduced motion), the item itself lights
  itemStill: { backgroundColor: { default: 'transparent', [media.still]: { default: 'transparent', [lit]: glass.highlight } } },
  icon: { display: 'inline-flex', marginInlineStart: 'auto', fontSize: { default: text.body, [media.desktop]: text.subhead } },
  tick: { display: 'inline-flex', width: 18, marginInlineEnd: -4, color: glass.fg },
  label: {
    paddingInline: { default: space.xl, [media.desktop]: space.md },
    paddingBlock: space.sm,
    fontSize: text.footnote,
    fontWeight: 600,
    color: glass.muted,
  },
  separator: {
    height: { default: 8, [media.desktop]: 1 },
    marginBlock: { default: space.xs, [media.desktop]: space.xs },
    marginInline: { default: -8, [media.desktop]: space.md },
    backgroundColor: { default: glass.separator, [media.desktop]: glass.separator },
    opacity: { default: 0.5, [media.desktop]: 1 },
  },
  context: {
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 2,
    transitionProperty: 'transform',
    transitionDuration: { default: easing.popMs, [media.still]: '0s' },
    transitionTimingFunction: easing.pop,
    transform: { default: 'none', ':is([data-open])': 'scale(1.025)' },
  },
  unstyledTrigger: {
    margin: 0,
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: 'inherit',
    font: 'inherit',
    textAlign: 'inherit',
    cursor: 'pointer',
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 4,
    borderRadius: radius.xs,
  },
});

export { MenuGroup, MenuRadioGroup };

// The button that opened the menu, and what it shows, for the glass to leave it from.
interface Opener {
  element: HTMLElement | null;
  glyph: ReactNode;
  /** The last thing pressed to open it: the glass button, or a right-click or long press on a context area. */
  via: 'button' | 'context';
  /** The open card's: runs its glass back into the button as the menu starts to close. */
  close: (() => void) | null;
  /** The closing card's: runs its glass back out of the button when the menu opens again before it has gone. */
  reopen: (() => void) | null;
}
interface OpenerStore {
  read: () => Opener;
  set: (part: Partial<Opener>) => void;
}
function openerStore(): OpenerStore {
  let now: Opener = { element: null, glyph: null, via: 'button', close: null, reopen: null };
  return {
    read: () => now,
    set: (part) => {
      now = { ...now, ...part };
    },
  };
}
// `morph` is measured as the menu opens, where the button is then, and kept while it closes
const OpenerContext = createContext<{ store: OpenerStore; morph: Morph | null } | null>(null);

export function Menu({ onOpenChange, ...props }: ComponentProps<typeof Root>) {
  const [store] = useState(openerStore);
  const [morph, setMorph] = useState<Morph | null>(null);
  const value = useMemo(() => ({ store, morph }), [store, morph]);
  return (
    <OpenerContext.Provider value={value}>
      <Root
        {...props}
        onOpenChange={(next, details) => {
          onOpenChange?.(next, details);
          if (next) {
            setMorph(placement(store));
            store.read().reopen?.();
          } else store.read().close?.();
        }}
      />
    </OpenerContext.Provider>
  );
}

function assign<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

export type MenuTriggerProps = Omit<ComponentProps<typeof TriggerPart>, 'children'> & {
  /** How the trigger looks; `none` leaves it to its children, like a large title that opens a menu. */
  variant?: ButtonVariant | 'none';
  size?: ButtonSize;
  bare?: boolean;
  children?: ReactNode;
};

export function MenuTrigger({ variant = 'circle', size, bare, className, style, children, ref, ...props }: MenuTriggerProps) {
  const opener = useContext(OpenerContext)?.store;
  // a glass button hands its glass to the menu; a bare title doesn't have one to give
  const glassy = variant !== 'none';
  useLayoutEffect(() => {
    opener?.set({ glyph: glassy ? children : null });
  });
  const pressed = () => opener?.set({ via: 'button' });
  // one function across renders: a new one would take the press away and give it back (a fresh rehearsal) each time
  const attach = useCallback(
    (element: HTMLButtonElement | null) => {
      opener?.set({ element });
      assign(ref, element);
      return pressRef(element);
    },
    [opener, ref],
  );
  if (!glassy)
    return (
      <TriggerPart
        ref={ref}
        onPointerDownCapture={pressed}
        onKeyDownCapture={pressed}
        {...props}
        {...merge(stylex.props(styles.unstyledTrigger), { className, style })}
      >
        {children}
      </TriggerPart>
    );
  const look = buttonLook({ variant, size, bare });
  return (
    <TriggerPart
      ref={attach}
      onPointerDownCapture={pressed}
      onKeyDownCapture={pressed}
      {...look}
      {...props}
      {...merge(look, { className, style })}
    >
      <ButtonFace variant={variant} bare={bare}>
        {children}
      </ButtonFace>
    </TriggerPart>
  );
}

export type MenuContentProps = Omit<ComponentProps<typeof ContentPart>, 'children'> & {
  weight?: GlassWeight;
  children?: ReactNode;
};

// Where a menu opened from a glass button sits: over the button, lined up with the edge of it nearer the screen's
// edge, as on iOS. Null when there is no glass button to leave (or motion is reduced): it grows from a point instead.
interface Morph {
  glyph: ReactNode;
  offset: number;
  align: 'start' | 'end';
}

function placement(opener: OpenerStore | undefined): Morph | null {
  const { element, glyph, via } = opener?.read() ?? { element: null, glyph: null, via: 'context' };
  if (via !== 'button' || !element?.isConnected || reducedMotion()) return null;
  const at = element.getBoundingClientRect();
  return { glyph, offset: -at.height, align: at.left + at.width / 2 < innerWidth / 2 ? 'start' : 'end' };
}

/**
 * The glass card, and a highlight that glides between its items. Opened from a glass button it morphs out of the
 * button (see motion/morph.ts) and back into it; from a right-click, a long press or a bare title it grows out of
 * that point. It carries `data-settled` once it has finished opening, until it starts to close.
 */
export function MenuContent({
  weight = 'thick',
  className,
  style,
  children,
  align,
  sideOffset,
  collisionPadding = 12,
  ...props
}: MenuContentProps) {
  const morph = useContext(OpenerContext)?.morph ?? null;
  const own = stylex.props(stylex.defaultMarker(), glassHost, styles.popup, morph ? styles.morphHost : popupMotion.surface);
  return (
    <ContentPart
      align={align ?? morph?.align}
      sideOffset={sideOffset ?? morph?.offset ?? 8}
      collisionPadding={collisionPadding}
      data-glisse-aside=""
      {...props}
      {...merge(own, { className, style })}
    >
      <Card weight={weight} morph={morph}>
        {children}
      </Card>
    </ContentPart>
  );
}

// The card's glass and items. Its own component so it mounts with each opening (the popup renders its children
// only while open), and so each opening morphs from where the button is then.
function Card({ weight, morph, children }: { weight: GlassWeight; morph: Morph | null; children?: ReactNode }) {
  const opener = useContext(OpenerContext)?.store;
  const surface = useRef<HTMLSpanElement>(null);
  const glyph = useRef<HTMLSpanElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const morphing = !!morph;

  useLayoutEffect(() => {
    const card = surface.current?.parentElement;
    const trigger = opener?.read().element;
    if (!morphing || !trigger || !card || !surface.current || !glyph.current || !content.current) return;
    const s = surface.current.style;
    const g = glyph.current.style;
    const c = content.current.style;
    const radius = Number.parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
    let leaving = false;
    // where the button and the card are, measured as it opens and again only once the card is placed anew, or the
    // page scrolls or resizes
    const blurs = matchMedia('(min-width: 900px)').matches;
    let from: { x: number; y: number; w: number; h: number } | null = null;
    let to = { w: 0, h: 0 };
    const moved = () => {
      from = null;
    };
    addEventListener('resize', moved);
    addEventListener('scroll', moved, { capture: true, passive: true });
    const placed = new MutationObserver(moved);
    for (const at of [card, card.parentElement]) if (at) placed.observe(at, { attributes: true, attributeFilter: ['style'] });
    // the button fades by a held animation: a style written on it each frame would have UI SDK place the card anew
    const fade =
      typeof trigger.animate === 'function'
        ? trigger.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, fill: 'both' })
        : null;
    fade?.pause();
    const hide = (opacity: number) => {
      if (fade) fade.currentTime = (1 - Math.min(1, Math.max(0, opacity))) * 1000;
      else trigger.style.opacity = String(opacity);
    };
    const clear = () => {
      for (const st of [s, g, c]) st.cssText = '';
      g.opacity = '0';
    };
    const paint = (value: number) => {
      if (value >= 1 && !leaving) {
        clear();
        hide(0);
        card.toggleAttribute('data-settled', true);
        return;
      }
      card.removeAttribute('data-settled');
      if (leaving && value <= 0) {
        s.opacity = '0';
        c.opacity = '0';
        g.opacity = '0';
        hide(1);
        spring.stop();
        return;
      }
      if (!from) {
        const box = card.getBoundingClientRect();
        const at = trigger.getBoundingClientRect();
        from = { x: at.left - box.left, y: at.top - box.top, w: at.width, h: at.height };
        to = { w: card.offsetWidth, h: card.offsetHeight };
      }
      const f = morphFrame(value, from, to, radius, leaving);
      s.inset = 'auto';
      s.left = '0';
      s.top = '0';
      s.width = `${f.surface.w}px`;
      s.height = `${f.surface.h}px`;
      s.transform = `translate(${f.surface.x}px, ${f.surface.y}px) rotate(${f.surface.lean}deg)`;
      s.borderRadius = f.surface.radius;
      s.opacity = String(f.surface.opacity);
      g.width = `${from.w}px`;
      g.height = `${from.h}px`;
      g.transform = f.glyph.transform;
      g.opacity = String(f.glyph.opacity);
      // a blur redrawn each frame is too dear on a phone: there the glyph and the items only fade
      g.filter = blurs ? `blur(${f.glyph.blur}px)` : '';
      c.transform = f.content.transform;
      c.clipPath = f.content.clip;
      c.opacity = String(f.content.opacity);
      c.filter = blurs && f.content.blur ? `blur(${f.content.blur}px)` : '';
      hide(f.trigger);
    };
    const spring = createSpring(0, springs.morph, paint, 0.01);
    paint(0);
    spring.set(1);
    // called as the menu starts to close; UI SDK keeps the card mounted while an animation on it runs, so a still
    // one as long as the way back holds it there
    let hold: Animation | null = null;
    opener.set({
      close: () => {
        if (leaving) return;
        leaving = true;
        card.removeAttribute('data-settled');
        spring.tune(springs.morphBack);
        spring.set(0);
        hold = card.animate([{ translate: '0 0' }, { translate: '0 0' }], { duration: MORPH_BACK_MS });
      },
      // opened again mid-way back: the same card stays, so its glass has to come back out
      reopen: () => {
        if (!leaving) return;
        leaving = false;
        hold?.cancel();
        spring.tune(springs.morph);
        spring.set(1);
      },
    });
    return () => {
      removeEventListener('resize', moved);
      removeEventListener('scroll', moved, { capture: true });
      placed.disconnect();
      opener.set({ close: null, reopen: null });
      spring.stop();
      fade?.cancel();
      trigger.style.removeProperty('opacity');
      card.removeAttribute('data-settled');
    };
  }, [opener, morphing]);

  // Grown from a point, the card is settled once UI SDK has dropped its starting style and the grow has finished.
  useLayoutEffect(() => {
    const card = surface.current?.parentElement;
    if (morphing || !card) return;
    let round = 0;
    const opening = () => card.hasAttribute('data-open') && !card.hasAttribute('data-ending-style');
    const check = () => {
      const run = ++round;
      if (!opening()) {
        card.removeAttribute('data-settled');
        return;
      }
      if (card.hasAttribute('data-starting-style') || card.hasAttribute('data-settled')) return;
      // a looping animation inside the menu, like a spinner, never finishes
      const growing = card
        .getAnimations({ subtree: true })
        .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
      void Promise.allSettled(growing.map((animation) => animation.finished)).then(() => {
        if (run === round && opening() && !card.hasAttribute('data-starting-style')) card.toggleAttribute('data-settled', true);
      });
    };
    const states = new MutationObserver(check);
    states.observe(card, { attributes: true, attributeFilter: ['data-open', 'data-starting-style', 'data-ending-style'] });
    check();
    return () => {
      round++;
      states.disconnect();
      card.removeAttribute('data-settled');
    };
  }, [morphing]);

  // The card renders where its menu is, so a list reordered around the menu moves the card with it, and the browser
  // takes a moved popover out of the top layer without telling UI SDK: the menu stayed open with nothing shown, and
  // a right-click on its area did nothing. While the menu is open, the card goes back up, with the focus it had.
  useLayoutEffect(() => {
    const card = surface.current?.parentElement;
    if (!card) return;
    const doc = card.ownerDocument;
    let focused: HTMLElement | null = null;
    const focusIn = (event: FocusEvent) => {
      focused = event.target instanceof HTMLElement ? event.target : null;
    };
    card.addEventListener('focusin', focusIn);
    const moved = new MutationObserver(() => {
      const host = card.closest<HTMLElement>('[popover]');
      if (!host?.isConnected || !card.hasAttribute('data-open') || host.matches(':popover-open')) return;
      host.showPopover();
      const active = doc.activeElement;
      if (focused?.isConnected && card.contains(focused) && (!active || active === doc.body))
        focused.focus({ preventScroll: true });
    });
    moved.observe(doc, { childList: true, subtree: true });
    return () => {
      card.removeEventListener('focusin', focusIn);
      moved.disconnect();
    };
  }, []);

  return (
    <>
      <span ref={surface} {...stylex.props(popupMotion.wrap, morph ? styles.morphSurface : popupMotion.layer)}>
        <GlassLayer weight={weight} flat />
      </span>
      {morph && (
        <span ref={glyph} {...stylex.props(styles.glyph)} aria-hidden>
          {morph.glyph}
        </span>
      )}
      <MenuList ref={content} morphing={morphing}>
        {children}
      </MenuList>
    </>
  );
}

function MenuList({ children, morphing, ref }: { children?: ReactNode; morphing: boolean; ref: Ref<HTMLDivElement> }) {
  const list = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  useLiquid(list, highlight, {
    axis: 'y',
    lift: 0,
    travel: { lead: springs.glide, trail: springs.glideTrail },
    attributes: ['data-highlighted'],
    measure: (el) => {
      const item = el.querySelector('[data-highlighted]:not([data-disabled])');
      return item ? { box: boxWithin(item, el), key: item } : null;
    },
  });
  return (
    <div
      ref={(element) => {
        list.current = element;
        assign(ref, element);
      }}
      {...stylex.props(styles.list, morphing ? styles.morphList : popupMotion.content)}
    >
      <span ref={highlight} {...stylex.props(styles.highlight)} aria-hidden />
      {children}
    </div>
  );
}

export function MenuItem({ className, style, ...props }: ComponentProps<typeof ItemPart>) {
  const own = stylex.props(styles.item, styles.itemStill, props.destructive && styles.destructive);
  return <ItemPart {...props} {...merge(own, { className, style })} />;
}

export function MenuItemIcon({ className, style, ...props }: ComponentProps<typeof ItemIconPart>) {
  return <ItemIconPart {...props} {...merge(stylex.props(styles.icon), { className, style })} />;
}

export function MenuRadioItem({ className, style, children, ...props }: ComponentProps<typeof RadioItemPart>) {
  return (
    <RadioItemPart {...props} {...merge(stylex.props(styles.item, styles.itemStill), { className, style })}>
      {(state) => (
        <>
          <span {...stylex.props(styles.tick)}>
            <IndicatorPart>
              <Icon name="check" size={16} />
            </IndicatorPart>
          </span>
          {typeof children === 'function' ? children(state) : children}
        </>
      )}
    </RadioItemPart>
  );
}

export function MenuCheckboxItem({ className, style, children, ...props }: ComponentProps<typeof CheckboxItemPart>) {
  return (
    <CheckboxItemPart {...props} {...merge(stylex.props(styles.item, styles.itemStill), { className, style })}>
      {(state) => (
        <>
          <span {...stylex.props(styles.tick)}>
            <IndicatorPart>
              <Icon name="check" size={16} />
            </IndicatorPart>
          </span>
          {typeof children === 'function' ? children(state) : children}
        </>
      )}
    </CheckboxItemPart>
  );
}

export function MenuGroupLabel({ className, style, ...props }: ComponentProps<typeof GroupLabelPart>) {
  return <GroupLabelPart {...props} {...merge(stylex.props(styles.label), { className, style })} />;
}

export function MenuSeparator({ className, style, ...props }: ComponentProps<typeof SeparatorPart>) {
  return <SeparatorPart {...props} {...merge(stylex.props(styles.separator), { className, style })} />;
}

/** An area that opens the menu on a right-click or a long press; it lifts a little while its menu is open. */
export function MenuContextTrigger({ className, style, ...props }: ComponentProps<typeof ContextTriggerPart>) {
  const opener = useContext(OpenerContext)?.store;
  const pressed = () => opener?.set({ via: 'context' });
  return (
    <ContextTriggerPart
      onPointerDownCapture={pressed}
      onContextMenuCapture={pressed}
      onKeyDownCapture={pressed}
      {...props}
      {...merge(stylex.props(styles.context), { className, style })}
    />
  );
}
