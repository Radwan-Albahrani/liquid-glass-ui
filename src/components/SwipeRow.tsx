import * as stylex from '@stylexjs/stylex';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createSpring, type Spring } from '../motion/spring';
import { colors, font, media, text } from '../tokens/tokens.stylex';

export interface SwipeAction {
  label: string;
  icon?: ReactNode;
  tone?: 'accent' | 'ok' | 'warn' | 'bad' | 'info' | 'idle';
  onAction: () => void;
}

const ACTION = 74; // px each revealed action takes
const SLOP = 8; // px a finger moves before the row decides it is a swipe
const FULL = 0.55; // of the row's width: past it, letting go runs the side's first action

// the release spring, iOS's swipe: quick, barely overshooting
const SETTLE = { stiffness: 520, damping: 46, mass: 1 };

const styles = stylex.create({
  // the page scrolls vertically; a sideways drag is the row's
  root: {
    position: 'relative',
    overflow: 'hidden',
    touchAction: 'pan-y',
    minWidth: 0,
    '--lg-swipe-reach': 'inset(50%)',
  },
  // a hovered row shows its actions to a mouse (reach reads it)
  hover: { '--lg-swipe-reach': { default: 'inset(50%)', ':hover': { default: 'inset(50%)', [media.hover]: 'none' } } },
  // the actions wait under the row; only the side being revealed shows
  side: {
    position: 'absolute',
    insetBlock: 0,
    display: 'flex',
    visibility: { default: 'hidden', ':is([data-shown])': 'visible' },
  },
  start: { left: 0 },
  end: { right: 0, flexDirection: 'row-reverse' },
  // the same actions for a key, a mouse or a screen reader: out of sight until focused or the row is hovered
  reach: {
    position: 'absolute',
    insetBlock: 0,
    right: 0,
    zIndex: 1,
    display: 'flex',
    minWidth: 0,
    margin: 0,
    padding: 0,
    borderWidth: 0,
    // a key's focus shows them; a click's does not, so they never stay over the row once the mouse leaves
    clipPath: { default: 'var(--lg-swipe-reach, inset(50%))', ':has(:focus-visible)': 'none' },
    whiteSpace: 'nowrap',
  },
  action: {
    display: 'grid',
    justifyItems: 'center',
    alignContent: 'center',
    gap: 3,
    width: ACTION,
    flexShrink: 0,
    padding: 0,
    borderWidth: 0,
    color: '#ffffff',
    fontFamily: font.sans,
    fontSize: text.caption,
    fontWeight: 600,
    cursor: 'pointer',
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: -4,
    transformOrigin: 'center',
    transitionProperty: 'transform',
    transitionDuration: { default: '180ms', [media.still]: '0s' },
  },
  // the first action grows as the row passes the point where letting go runs it
  first: { transform: { default: 'none', ':is([data-armed])': 'scale(1.12)' } },
  accent: { backgroundColor: colors.accentFill },
  ok: { backgroundColor: colors.okFill },
  warn: { backgroundColor: colors.warnFill },
  bad: { backgroundColor: colors.badFill },
  info: { backgroundColor: colors.infoFill },
  idle: { backgroundColor: colors.tileFill },
  // opaque, so the actions show only where the row has moved off them; a layer only while it moves
  over: { position: 'relative', backgroundColor: colors.panel, minWidth: 0 },
});

// one row open at a time, as in Mail
let openRow: (() => void) | null = null;

/**
 * Swipe actions on a list row, touch only: drag right for `leading`, left for `trailing`. A short swipe reveals the
 * actions, a long one runs the first. A key, a mouse (on hover) or a screen reader reaches them as buttons after the row.
 * `hover={false}`: the row shows a mouse its own controls for them, so a hover leaves the row as it is.
 */
export function SwipeRow({
  leading = [],
  trailing = [],
  hover = true,
  children,
}: {
  leading?: SwipeAction[];
  trailing?: SwipeAction[];
  hover?: boolean;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLDivElement>(null);
  const startSide = useRef<HTMLDivElement>(null);
  const endSide = useRef<HTMLDivElement>(null);
  const spring = useRef<Spring | null>(null);
  const latest = useRef({ leading, trailing });
  useLayoutEffect(() => {
    latest.current = { leading, trailing };
  });

  useEffect(() => {
    const el = root.current;
    const row = over.current;
    if (!el || !row) return;
    const paint = (x: number) => {
      row.style.transform = x ? `translateX(${x}px)` : '';
      row.style.willChange = x ? 'transform' : '';
      startSide.current?.toggleAttribute('data-shown', x > 0);
      endSide.current?.toggleAttribute('data-shown', x < 0);
      const width = el.offsetWidth || 1;
      const armed = Math.abs(x) > width * FULL;
      const first = (x > 0 ? startSide.current : endSide.current)?.firstElementChild;
      first?.toggleAttribute('data-armed', armed);
    };
    const s = createSpring(0, SETTLE, paint);
    spring.current = s;
    const close = () => {
      s.set(0);
    };

    let drag: { x: number; y: number; from: number; swiping: boolean; at: number; lastX: number; lastAt: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || !e.isPrimary) return;
      drag = {
        x: e.clientX,
        y: e.clientY,
        from: s.value,
        swiping: false,
        at: e.timeStamp,
        lastX: e.clientX,
        lastAt: e.timeStamp,
      };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.swiping) {
        if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) {
          drag = null; // a scroll
          return;
        }
        if (Math.abs(dx) < SLOP) return;
        drag.swiping = true;
        if (openRow && openRow !== close) openRow();
        openRow = close;
        el.setPointerCapture(e.pointerId);
      }
      const { leading: l, trailing: t } = latest.current;
      let x = drag.from + dx;
      if ((x > 0 && !l.length) || (x < 0 && !t.length)) x = 0;
      // past the actions the row follows the finger at a third of its pace, as a rubber band
      const reach = (x > 0 ? l.length : t.length) * ACTION;
      const over = Math.abs(x) - reach;
      if (over > 0 && Math.abs(x) < el.offsetWidth * FULL) x = Math.sign(x) * (reach + over * 0.85);
      drag.lastAt = e.timeStamp;
      drag.lastX = e.clientX;
      s.set(x, { instant: true });
    };
    const up = (e: PointerEvent) => {
      const d = drag;
      drag = null;
      if (!d?.swiping) return;
      const { leading: l, trailing: t } = latest.current;
      const x = s.value;
      const velocity = ((e.clientX - d.lastX) / Math.max(1, e.timeStamp - d.lastAt)) * 1000;
      const actions = x > 0 ? l : t;
      const width = el.offsetWidth;
      if (Math.abs(x) > width * FULL && actions[0]) {
        const run = actions[0].onAction;
        s.set(Math.sign(x) * width, { velocity });
        setTimeout(() => {
          run();
          s.set(0, { instant: true });
        }, 160);
        openRow = null;
        return;
      }
      const reach = actions.length * ACTION;
      const keepOpen = Math.abs(x) > reach / 2 && Math.sign(velocity || x) === Math.sign(x);
      s.set(keepOpen ? Math.sign(x) * reach : 0, { velocity });
      if (!keepOpen) openRow = null;
    };
    // a tap on an open row closes it instead of opening the row
    const click = (e: MouseEvent) => {
      if (s.value !== 0 && !(e.target as Element).closest('[data-swipe-action]')) {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true);
    return () => {
      s.stop();
      if (openRow === close) openRow = null;
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true);
    };
  }, []);

  const side = (actions: SwipeAction[], ref: typeof startSide, place: stylex.StyleXStyles) =>
    actions.length > 0 && (
      <div ref={ref} aria-hidden {...stylex.props(styles.side, place)}>
        {actions.map((a, i) => (
          <button
            key={a.label}
            type="button"
            tabIndex={-1}
            data-swipe-action=""
            onClick={() => {
              spring.current?.set(0);
              a.onAction();
            }}
            {...stylex.props(styles.action, styles[a.tone ?? 'idle'], i === 0 && styles.first)}
          >
            {a.icon}
            {a.label}
          </button>
        ))}
      </div>
    );

  return (
    <div ref={root} {...stylex.props(styles.root, hover && styles.hover)}>
      {side(leading, startSide, styles.start)}
      {side(trailing, endSide, styles.end)}
      <div ref={over} {...stylex.props(styles.over)}>
        {children}
      </div>
      <fieldset aria-label="Actions" {...stylex.props(styles.reach)}>
        {[...leading, ...trailing].map((a) => (
          <button key={a.label} type="button" onClick={a.onAction} {...stylex.props(styles.action, styles[a.tone ?? 'idle'])}>
            {a.icon}
            {a.label}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
