import * as stylex from '@stylexjs/stylex';
import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { springs } from '../motion/presets';
import { createSpring, reducedMotion, springEasing, type Spring } from '../motion/spring';
import { colors, font, glass, media, space, text, type } from '../tokens/tokens.stylex';
import { Button, type ButtonProps } from './Button';
import { Icon } from './Icon';
import { merge } from './merge';

// the bar title comes in as the large title goes up under the bar: Glisse's docs bar (github.com/0kzh/glisse, MIT)
const NAMED = '180ms';

const styles = stylex.create({
  bar: {
    position: 'fixed',
    zIndex: 20,
    top: 0,
    left: 0,
    right: 0,
    display: 'grid',
    // the sides keep room for their buttons; a narrow phone cuts the centred title short instead
    gridTemplateColumns: 'minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr)',
    alignItems: 'center',
    gap: space.md,
    paddingTop: `calc(env(safe-area-inset-top) + ${space.md})`,
    paddingBottom: space.md,
    paddingInline: `max(${space.xl}, env(safe-area-inset-left))`,
    pointerEvents: 'none',
  },
  side: { display: 'flex', alignItems: 'center', gap: space.md, minWidth: 0, pointerEvents: 'auto' },
  end: { justifyContent: 'flex-end' },
  title: {
    minWidth: 0,
    maxWidth: '52vw',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontFamily: font.sans,
    fontSize: text.body,
    fontWeight: 600,
    color: glass.fg,
    opacity: { default: 0, ':is([data-named])': 1 },
    visibility: { default: 'hidden', ':is([data-named])': 'visible' },
    transform: { default: 'translateY(4px)', ':is([data-named])': 'none', [media.still]: 'none' },
    transitionProperty: 'opacity, transform, visibility',
    transitionDuration: { default: NAMED, [media.still]: '0s' },
    transitionTimingFunction: 'ease',
    // hidden only once it has faded out; shown at once
    transitionDelay: { default: `0s, 0s, ${NAMED}`, ':is([data-named])': '0s' },
  },
  large: {
    margin: 0,
    paddingTop: space.xs,
    paddingBottom: space.md,
    fontFamily: font.display,
    // 34 on a phone, 28 on a desktop (the type scale's large title)
    fontSize: type.largeTitle,
    lineHeight: 1.2,
    fontWeight: 700,
    letterSpacing: '0.011em',
    transformOrigin: '0 100%',
    willChange: 'transform, opacity',
  },
  // a back button holding its label at its near end while its width springs to the new one (Glisse's button)
  back: {
    justifyContent: { default: null, ':is([data-morphing])': 'flex-start' },
    overflow: { default: null, ':is([data-morphing])': 'clip' },
    // the chevron stays where the circle centres it, with a label or on the way to or from one
    '--back-circle': { default: '44px', [media.desktop]: '34px' },
    paddingInlineStart: { default: null, ':is([data-label], [data-morphing])': 'calc((var(--back-circle) - 1.25em) / 2)' },
    gap: { default: null, ':is([data-label])': 2 },
    // a label gives way to the title, down to its chevron
    flexShrink: { default: null, ':is([data-label])': 1 },
    minWidth: { default: null, ':is([data-label])': 0 },
  },
  chevron: { flexShrink: 0 },
  backLabel: {
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontWeight: 500,
  },
  // the edge effect: blur that grows toward the screen edge, as iOS 26 fades content under its bars
  edge: { position: 'fixed', zIndex: 15, left: 0, right: 0, pointerEvents: 'none' },
  top: { top: 0, height: 'calc(env(safe-area-inset-top) + 96px)' },
  bottom: { bottom: 0, height: 'calc(env(safe-area-inset-bottom) + 88px)' },
  desktopTop: { height: { default: 'calc(env(safe-area-inset-top) + 96px)', [media.desktop]: 76 } },
  band: (mask: string) => ({
    position: 'absolute',
    inset: 0,
    backdropFilter: 'blur(8px)',
    maskImage: mask,
    WebkitMaskImage: mask,
    opacity: 0,
  }),
  // no blur where transparency is turned down: the wash alone, a little stronger
  noBlur: { display: { default: null, [media.clear]: 'none' } },
  tint: (gradient: string) => ({ position: 'absolute', inset: 0, backgroundImage: gradient, opacity: 0 }),
});

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Calls `paint` with the scroller's position once per frame while it scrolls, and once at the start. */
export function useScrollFrame(scroller: RefObject<HTMLElement | null> | 'window', paint: (top: number, room: number) => void) {
  const latest = useRef(paint);
  useLayoutEffect(() => {
    latest.current = paint;
  });
  useEffect(() => {
    const el = scroller === 'window' ? null : scroller.current;
    const target: HTMLElement | Window = el ?? window;
    let frame = 0;
    const read = () => {
      frame = 0;
      const top = el ? el.scrollTop : scrollY;
      const room = el ? el.scrollHeight - el.clientHeight - top : document.documentElement.scrollHeight - innerHeight - top;
      latest.current(top, room);
    };
    const on = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    target.addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => {
      target.removeEventListener('scroll', on);
      removeEventListener('resize', on);
      cancelAnimationFrame(frame);
    };
  }, [scroller]);
}

/** The large title at the top of the scrolling content. The TopBar given its ref collapses it as you scroll. */
export const LargeTitle = forwardRef<HTMLHeadingElement, { children: ReactNode; id?: string }>(function LargeTitle(
  { children, id },
  ref,
) {
  return (
    <h1 ref={ref} id={id} {...stylex.props(styles.large)}>
      {children}
    </h1>
  );
});

/* Items coming into the bar and leaving it: grown from half size on the pop spring, their glass and content fading
   on their own (an opacity on the item would stop its frost), as the kit's popups do. */

interface BarItems {
  /** Whether the bar has been on screen a frame: items mounted after that came in, and animate. */
  shown: RefObject<boolean>;
  /** Set around an item the bar keeps on screen only while it leaves. */
  leaving: boolean;
}

const BarContext = createContext<BarItems | null>(null);

const pop = springEasing(springs.pop);
const dismiss = springEasing(springs.dismiss);

function enter(el: HTMLElement) {
  if (reducedMotion()) return;
  el.animate({ transform: ['scale(0.5)', 'none'] }, { duration: pop.duration, easing: pop.easing });
  [...el.children].forEach((child, i) =>
    child.animate(i === 0 ? { opacity: [0, 1] } : { opacity: [0, 1], filter: ['blur(4px)', 'none'] }, {
      duration: i === 0 ? 140 : 220,
      easing: 'ease-out',
    }),
  );
}

function leave(el: HTMLElement): Promise<unknown> {
  if (reducedMotion()) return Promise.resolve();
  [...el.children].forEach((child, i) =>
    child.animate({ opacity: [1, 0] }, { duration: i === 0 ? 160 : 120, easing: 'ease-in', fill: 'forwards' }),
  );
  return el.animate(
    { transform: ['none', 'scale(0.5)'] },
    { duration: dismiss.duration, easing: dismiss.easing, fill: 'forwards' },
  ).finished;
}

/** Plays `enter` on the item when it comes into a bar that is already showing. */
function useBarEntry(ref: RefObject<HTMLElement | null>) {
  const bar = useContext(BarContext);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && bar?.shown.current && !bar.leaving) enter(el);
    // only on mount: later renders are the same item
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * The bar's back button: a glass circle with a chevron, or a capsule with the previous page's title as `label`.
 * Coming into a bar that is showing, it grows in; a new label springs it to its new width.
 */
export function BackButton({
  label,
  'aria-label': ariaLabel = 'Back',
  className,
  style,
  ...props
}: Omit<ButtonProps, 'variant' | 'children' | 'ref'> & { label?: ReactNode }) {
  const button = useRef<HTMLButtonElement>(null);
  useBarEntry(button);
  useWidthMorph(button, label);
  return (
    <Button
      ref={button}
      variant={label ? 'glass' : 'circle'}
      aria-label={label ? undefined : ariaLabel}
      data-label={label ? '' : undefined}
      {...props}
      {...merge(stylex.props(styles.back), { className, style })}
    >
      <Icon name="back" {...stylex.props(styles.chevron)} />
      {label && <span {...stylex.props(styles.backLabel)}>{label}</span>}
    </Button>
  );
}

const widthOf = (el: Element) => parseFloat(getComputedStyle(el).width) || (el as HTMLElement).offsetWidth;

const unpin = (el: HTMLElement) => {
  for (const child of el.querySelectorAll<HTMLElement>(':scope > [data-pinned]')) {
    delete child.dataset.pinned;
    child.style.removeProperty('flex');
    child.style.removeProperty('width');
  }
};

/** When `key` changes, springs the element's width from what it was to what it now lays out to (Glisse's button). */
function useWidthMorph(ref: RefObject<HTMLElement | null>, key: unknown) {
  const last = useRef(0);
  const spring = useRef<Spring | null>(null);
  const goal = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    last.current = widthOf(el);
    const seen = new ResizeObserver(() => {
      last.current = widthOf(el);
    });
    seen.observe(el);
    const settle = () => {
      el.removeAttribute('data-morphing');
      el.style.removeProperty('width');
      unpin(el);
    };
    spring.current = createSpring(0, springs.morph, (value) => {
      if (value === goal.current) settle();
      else el.style.width = `${value}px`;
    });
    return () => {
      seen.disconnect();
      spring.current?.stop();
      settle();
    };
  }, [ref]);
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = ref.current;
    const s = spring.current;
    if (first.current || !el || !s) {
      first.current = false;
      return;
    }
    const from = el.hasAttribute('data-morphing') ? s.value : last.current;
    el.removeAttribute('data-morphing');
    el.style.removeProperty('width');
    unpin(el);
    const to = widthOf(el);
    goal.current = to;
    if (!from || Math.abs(from - to) < 0.5) {
      s.set(to, { instant: true });
      return;
    }
    // what it holds is laid out as it will be at the end, and cut off by the edge until then
    const flowing = [...el.children].filter((child) => getComputedStyle(child).position !== 'absolute') as HTMLElement[];
    const sizes = flowing.map(widthOf);
    flowing.forEach((child, i) => {
      child.dataset.pinned = '';
      child.style.flex = 'none';
      child.style.width = `${sizes[i]}px`;
    });
    el.setAttribute('data-morphing', '');
    el.style.width = `${from}px`;
    if (!s.moving) s.set(from, { instant: true });
    s.set(to);
  }, [ref, key]);
}

/**
 * The phone's navigation bar: glass circles at either end and a title that comes in once the large title has gone
 * up under it. No bar material of its own: the scroll edge blur sits behind it. Items given to it after it is on
 * screen (a back button on a new page) grow in, and leading items taken away shrink out.
 */
export function TopBar({
  title,
  leading,
  trailing,
  scroller,
  largeTitle,
}: {
  title: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  scroller: RefObject<HTMLElement | null> | 'window';
  largeTitle?: RefObject<HTMLElement | null>;
}) {
  const header = useRef<HTMLElement>(null);
  const small = useRef<HTMLDivElement>(null);
  const shown = useRef(false);
  const items = useMemo<BarItems>(() => ({ shown, leaving: false }), []);
  const leavingItems = useMemo<BarItems>(() => ({ shown, leaving: true }), []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      shown.current = true;
    });
    return () => {
      cancelAnimationFrame(frame);
      shown.current = false;
    };
  }, []);

  // the large title scales back as it goes, and grows a little pulled past the top, as UIKit's does
  const named = useRef<boolean | null>(null);
  const place = (top: number) => {
    const big = largeTitle?.current;
    // read before the writes below, which would have it laid out again within the frame
    const foot = big?.getBoundingClientRect().bottom ?? 0;
    const under = header.current?.offsetHeight ?? 0;
    if (big) {
      const p = Math.min(1, Math.max(0, top / big.offsetHeight));
      const pull = Math.min(0.06, Math.max(0, -top / 600));
      big.style.setProperty('transform', `scale(${1 - 0.12 * p + pull})`);
      big.style.setProperty('opacity', String(1 - smooth(0.3, 0.8, p)));
    }
    // named once the large title's foot has gone up under the bar; with none, always
    const now = !big || foot < under;
    if (now !== named.current && small.current) {
      named.current = now;
      small.current.toggleAttribute('data-named', now);
    }
  };
  useScrollFrame(scroller, place);

  // a new title rises into place as Glisse's does, and the bar looks again at what it is under
  const titleKey = typeof title === 'string' || typeof title === 'number' ? title : null;
  const firstTitle = useRef(true);
  useLayoutEffect(() => {
    named.current = null;
    place(scroller === 'window' ? scrollY : (scroller.current?.scrollTop ?? 0));
    const el = small.current;
    if (firstTitle.current) firstTitle.current = false;
    else if (el?.hasAttribute('data-named') && !reducedMotion())
      el.animate({ opacity: [0, 1], transform: ['translateY(4px)', 'none'] }, { duration: 180, easing: 'ease' });
    // the title is the only thing that should re-run this
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titleKey]);

  // a leading item taken away stays a moment, shrinking out, then goes
  const previous = useRef<ReactNode>(null);
  const [gone, setGone] = useState<ReactNode>(null);
  const leavingSlot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (leading == null && previous.current != null && shown.current) setGone(previous.current);
    if (leading != null) setGone(null);
    previous.current = leading ?? null;
  }, [leading]);
  useLayoutEffect(() => {
    const items = [...(leavingSlot.current?.children ?? [])] as HTMLElement[];
    if (!gone || !items.length) return;
    let live = true;
    void Promise.all(items.map(leave)).then(() => {
      if (live) setGone(null);
    });
    return () => {
      live = false;
    };
  }, [gone]);

  return (
    <header ref={header} {...stylex.props(styles.bar)}>
      <BarContext.Provider value={items}>
        {leading != null ? (
          <div {...stylex.props(styles.side)}>{leading}</div>
        ) : (
          <BarContext.Provider value={leavingItems}>
            <div ref={leavingSlot} inert {...stylex.props(styles.side)}>
              {gone}
            </div>
          </BarContext.Provider>
        )}
        <div key={titleKey ?? undefined} ref={small} {...stylex.props(styles.title)} aria-hidden={largeTitle ? true : undefined}>
          {title}
        </div>
        <div {...stylex.props(styles.side, styles.end)}>{trailing}</div>
      </BarContext.Provider>
    </header>
  );
}

/**
 * The edge effect along a screen edge, as iOS 26 fades content under its bars: one backdrop blur whose mask fades
 * it out away from the edge, over a soft wash of the page colour. It fades in only once content is under it.
 * `blur={false}` keeps the wash alone, with no backdrop filter at all: the cheapest edge, for long lists on phones.
 * (It was five stacked blurs of 1 to 16px; one masked blur reads the same at a fifth of the compositing.)
 */
export function ScrollEdge({
  side,
  scroller,
  color = colors.bg,
  blur = true,
}: {
  side: 'top' | 'bottom';
  scroller: RefObject<HTMLElement | null> | 'window';
  /** The colour the edge washes toward: the page behind. */
  color?: string;
  blur?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const shownNow = useRef(-1);
  useScrollFrame(scroller, (top, room) => {
    const shown = Math.round((side === 'top' ? smooth(0, 40, top) : smooth(0, 40, room)) * 100) / 100;
    if (shown === shownNow.current) return;
    shownNow.current = shown;
    // on each layer, not the root: an opacity on the root would cut the blur off from what is behind it
    for (const layer of root.current?.children ?? []) (layer as HTMLElement).style.opacity = String(shown);
  });
  const toward = side === 'top' ? 'to bottom' : 'to top';
  const mask = `linear-gradient(${toward}, #000 0%, #000 35%, transparent 100%)`;
  const wash = blur ? [90, 55] : [94, 70];
  const gradient = `linear-gradient(${toward}, color-mix(in srgb, ${color} ${wash[0]}%, transparent), color-mix(in srgb, ${color} ${wash[1]}%, transparent) 50%, transparent)`;
  return (
    <div ref={root} aria-hidden {...stylex.props(styles.edge, side === 'top' ? [styles.top, styles.desktopTop] : styles.bottom)}>
      {blur && <div {...stylex.props(styles.band(mask), styles.noBlur)} />}
      <div {...stylex.props(styles.tint(gradient))} />
    </div>
  );
}
