import * as stylex from '@stylexjs/stylex';
import { forwardRef, useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { colors, font, glass, media, space, text } from '../tokens/tokens.stylex';

const styles = stylex.create({
  bar: {
    position: 'fixed',
    zIndex: 20,
    top: 0,
    left: 0,
    right: 0,
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
    alignItems: 'center',
    gap: space.md,
    paddingTop: `calc(env(safe-area-inset-top) + ${space.md})`,
    paddingBottom: space.md,
    paddingInline: `max(${space.xl}, env(safe-area-inset-left))`,
    pointerEvents: 'none',
  },
  side: { display: 'flex', alignItems: 'center', gap: space.md, pointerEvents: 'auto' },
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
    opacity: 0,
    willChange: 'transform, opacity',
  },
  large: {
    margin: 0,
    paddingTop: space.xs,
    paddingBottom: space.md,
    fontFamily: font.display,
    fontSize: text.large,
    lineHeight: 1.2,
    fontWeight: 700,
    letterSpacing: '0.011em',
    transformOrigin: '0 100%',
    willChange: 'transform, opacity',
  },
  // the edge effect: blur that grows toward the screen edge, as iOS 26 fades content under its bars
  edge: { position: 'fixed', zIndex: 15, left: 0, right: 0, pointerEvents: 'none' },
  top: { top: 0, height: 'calc(env(safe-area-inset-top) + 96px)' },
  bottom: { bottom: 0, height: 'calc(env(safe-area-inset-bottom) + 88px)' },
  desktopTop: { height: { default: 'calc(env(safe-area-inset-top) + 96px)', [media.desktop]: 76 } },
  band: (blur: string, mask: string) => ({
    position: 'absolute',
    inset: 0,
    backdropFilter: blur,
    maskImage: mask,
    WebkitMaskImage: mask,
    opacity: 0,
  }),
  tint: (gradient: string) => ({ position: 'absolute', inset: 0, backgroundImage: gradient, opacity: 0 }),
});

const BLURS = [1, 2, 4, 8, 16];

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

/**
 * The phone's navigation bar: glass circles at either end and a title that rises in as the large title scrolls
 * away under it. No bar material of its own: the scroll edge blur sits behind it.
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
  const small = useRef<HTMLDivElement>(null);
  useScrollFrame(scroller, (top) => {
    const big = largeTitle?.current;
    const distance = big ? big.offsetHeight : 44;
    const p = Math.min(1, Math.max(0, top / distance));
    if (big) {
      // pulled down past the top, the large title grows a little, as UIKit's does
      const pull = Math.min(0.06, Math.max(0, -top / 600));
      big.style.setProperty('transform', `scale(${1 - 0.12 * p + pull})`);
      big.style.setProperty('opacity', String(1 - smooth(0.3, 0.8, p)));
    }
    const t = smooth(0.55, 1, p);
    if (small.current) {
      small.current.style.opacity = String(t);
      small.current.style.transform = `translateY(${(1 - t) * 8}px) scale(${0.94 + 0.06 * t})`;
    }
  });
  return (
    <header {...stylex.props(styles.bar)}>
      <div {...stylex.props(styles.side)}>{leading}</div>
      <div ref={small} {...stylex.props(styles.title)} aria-hidden={largeTitle ? true : undefined}>
        {title}
      </div>
      <div {...stylex.props(styles.side, styles.end)}>{trailing}</div>
    </header>
  );
}

/**
 * Progressive blur along a screen edge: stacked backdrop blurs, each masked to a band, strongest at the edge, over
 * a soft wash of the page colour. It fades in only once content is under it. Blur radii never animate.
 */
export function ScrollEdge({
  side,
  scroller,
  color = colors.bg,
}: {
  side: 'top' | 'bottom';
  scroller: RefObject<HTMLElement | null> | 'window';
  /** The colour the edge washes toward: the page behind. */
  color?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  useScrollFrame(scroller, (top, room) => {
    const shown = side === 'top' ? smooth(0, 40, top) : smooth(0, 40, room);
    for (const layer of root.current?.children ?? []) (layer as HTMLElement).style.opacity = String(shown);
  });
  const toward = side === 'top' ? 'to top' : 'to bottom';
  const step = 100 / (BLURS.length + 1);
  const gradient = `linear-gradient(${side === 'top' ? 'to bottom' : 'to top'}, color-mix(in srgb, ${color} 90%, transparent), color-mix(in srgb, ${color} 55%, transparent) 50%, transparent)`;
  return (
    <div ref={root} aria-hidden {...stylex.props(styles.edge, side === 'top' ? [styles.top, styles.desktopTop] : styles.bottom)}>
      {BLURS.map((b, i) => {
        const last = i === BLURS.length - 1;
        const mask = `linear-gradient(${toward}, transparent ${i * step}%, #000 ${(i + 1) * step}%, #000 ${(i + 2) * step}%, ${last ? '#000' : 'transparent'} ${last ? 100 : (i + 3) * step}%)`;
        return <div key={b} {...stylex.props(styles.band(`blur(${b}px)`, mask))} />;
      })}
      <div {...stylex.props(styles.tint(gradient))} />
    </div>
  );
}
