import * as stylex from '@stylexjs/stylex';
import { Dialog as Root, DialogBackdrop, DialogContent, DialogTitle } from '@ui-sdk/react/dialog';
import { createContext, use, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { colors, glass, media, radius, size, space } from '../tokens/tokens.stylex';
import { backdrop } from './backdrop';
import { Button } from './Button';
import { Icon } from './Icon';

// Linear's and Mail's compose screen: the whole phone screen, fitted to what the keyboard leaves, its dock of chips
// and keys on the keyboard's top; a centred dialog on a desktop. Solid, as a form is content (DESIGN.md).

const fading = ':is([data-starting-style], [data-ending-style])';
const closing = ':is([data-ending-style])';

const styles = stylex.create({
  backdrop: {
    opacity: { default: 1, [fading]: 0 },
    transitionProperty: 'opacity',
    transitionDuration: { default: '200ms', [media.still]: '0s' },
  },
  // the top layer's dialog defaults (a max size, auto margins, a frame) give way to the visible part of the screen
  phone: {
    position: 'fixed',
    insetInline: 0,
    bottom: 'auto',
    width: '100%',
    maxWidth: 'none',
    maxHeight: 'none',
    margin: 0,
    padding: 0,
    borderWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: colors.bg,
    color: colors.fg,
    outline: 'none',
    overflow: 'hidden',
    transform: { default: 'none', [fading]: 'translateY(100%)' },
    // leaving, a tap goes through to the page it is uncovering
    pointerEvents: { default: null, [closing]: 'none' },
    transitionProperty: 'transform',
    transitionDuration: { default: '320ms', [closing]: '220ms', [media.still]: '0s' },
    transitionTimingFunction: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
  },
  desk: {
    position: 'fixed',
    inset: 0,
    margin: 'auto',
    width: 'min(720px, calc(100vw - 32px))',
    height: 'fit-content',
    maxWidth: 'none',
    maxHeight: 'min(760px, calc(100dvh - 64px))',
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: colors.line,
    backgroundColor: colors.panel,
    color: colors.fg,
    boxShadow: glass.liftShadow,
    outline: 'none',
    overflow: 'hidden',
    opacity: { default: 1, [fading]: 0 },
    transform: { default: 'none', [fading]: 'scale(0.97)' },
    pointerEvents: { default: null, [closing]: 'none' },
    transitionProperty: 'opacity, transform',
    transitionDuration: { default: '180ms', [media.still]: '0s' },
    transitionTimingFunction: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
  },
  bar: {
    display: 'grid',
    gridTemplateColumns: 'minmax(44px, 1fr) minmax(0, auto) minmax(44px, 1fr)',
    alignItems: 'center',
    gap: space.sm,
    flexShrink: 0,
    paddingBlock: space.md,
    paddingInline: space.lg,
  },
  barPhone: { paddingTop: `calc(env(safe-area-inset-top) + ${space.md})` },
  start: { display: 'flex', justifyContent: 'flex-start', minWidth: 0 },
  middle: { display: 'flex', justifyContent: 'center', minWidth: 0 },
  end: { display: 'flex', justifyContent: 'flex-end', minWidth: 0 },
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' },
  close: { width: size.touch, height: size.touch, paddingInline: 0 },
  // its own size in the circle, whatever padding the button's size gives
  glyph: { flexShrink: 0 },
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: space.lg,
    flexGrow: 1,
    minHeight: 0,
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    paddingInline: space.xl,
    paddingBlockStart: space.xs,
  },
  // a fieldset groups and names its controls; none of its own frame
  set: { minWidth: 0, margin: 0, padding: 0, borderWidth: 0 },
  // the dock stays on the body's foot, which is the keyboard's top while it is up
  dock: {
    position: 'sticky',
    bottom: 0,
    zIndex: 1,
    display: 'grid',
    gap: space.xs,
    marginTop: 'auto',
    marginInline: `calc(-1 * ${space.xl})`,
    paddingBlockStart: space.md,
    paddingInline: space.lg,
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    borderTopColor: colors.line,
  },
  dockPhone: { backgroundColor: colors.bg },
  dockDesk: { backgroundColor: colors.panel, paddingBlockEnd: space.md },
  // a row that scrolls sideways under a thumb, its scrollbar hidden as iOS's
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: space.md,
    minWidth: 0,
    overflowX: 'auto',
    overscrollBehaviorX: 'contain',
    scrollbarWidth: 'none',
    marginInline: `calc(-1 * ${space.lg})`,
    paddingInline: space.lg,
    // room for a focus ring, which the sideways scroll would clip
    paddingBlock: 3,
  },
  wrap: { flexWrap: 'wrap', overflowX: 'visible', marginInline: 0, paddingInline: 0 },
});

/** The part of the page in sight (the visual viewport) and how much of the screen's foot the keyboard covers. */
interface Visible {
  top: number;
  height: number;
  keyboard: number;
}

const readVisible = (): Visible => {
  const v = typeof visualViewport === 'object' ? visualViewport : null;
  const full = typeof document === 'object' ? document.documentElement.clientHeight : 0;
  if (!v) return { top: 0, height: full, keyboard: 0 };
  return { top: v.offsetTop, height: v.height, keyboard: Math.max(0, Math.round(full - v.offsetTop - v.height)) };
};

function useVisible(on: boolean): Visible {
  const [seen, setSeen] = useState(readVisible);
  useEffect(() => {
    const v = typeof visualViewport === 'object' ? visualViewport : null;
    if (!on || !v) return;
    const update = () => {
      setSeen(readVisible());
    };
    update();
    v.addEventListener('resize', update);
    v.addEventListener('scroll', update);
    return () => {
      v.removeEventListener('resize', update);
      v.removeEventListener('scroll', update);
    };
  }, [on]);
  return seen;
}

const DESKTOP = '(min-width: 900px)';

function useDesktop() {
  return useSyncExternalStore(
    (listener) => {
      const q = matchMedia(DESKTOP);
      q.addEventListener('change', listener);
      return () => {
        q.removeEventListener('change', listener);
      };
    },
    () => matchMedia(DESKTOP).matches,
    () => false,
  );
}

// the keyboard's height while the sheet fills a phone, null on a desktop
const Keyboard = createContext<number | null>(null);

/**
 * Something being written, as Linear's and Mail's compose screens are: a gray close circle at the start of its bar,
 * `center` (what it goes in, as a chip) in the middle, `action` (the send circle) at the end, then the fields, and a
 * `FullSheetDock` last. The whole screen on a phone, fitted above the on-screen keyboard (the visual viewport), so its
 * dock rides the keyboard; a centred dialog on a desktop. Escape, a press outside and the circle call `onClose`.
 */
export function FullSheet({
  open,
  onClose,
  label,
  closeLabel = 'Close',
  center,
  action,
  initialFocus = 'textarea, input',
  children,
}: {
  open: boolean;
  onClose: () => unknown;
  /** Names it for assistive technology. */
  label: string;
  closeLabel?: string;
  center?: ReactNode;
  action?: ReactNode;
  /** A selector of what takes the focus first. */
  initialFocus?: string;
  children: ReactNode;
}) {
  const desktop = useDesktop();
  const seen = useVisible(open && !desktop);
  const place: CSSProperties | undefined = desktop ? undefined : { top: seen.top, height: seen.height };
  const body = useRef<HTMLDivElement>(null);
  // the sheet shrinks above the keyboard: the field being typed in stays in sight, clear of the dock
  useEffect(() => {
    const active = document.activeElement;
    const box = body.current;
    if (seen.keyboard === 0 || !box || !(active instanceof HTMLElement) || !box.contains(active)) return;
    const field = active.getBoundingClientRect();
    const view = box.getBoundingClientRect();
    // only the body scrolls (scrollIntoView would move the sheet too), and only when the field is out of sight
    if (field.top < view.top || field.bottom > view.bottom - 120)
      box.scrollTop += field.top + field.height / 2 - (view.top + view.height / 2);
  }, [seen.keyboard, seen.height]);
  return (
    <Root
      open={open}
      onOpenChange={(o) => {
        if (!o) void onClose();
      }}
    >
      <DialogBackdrop {...stylex.props(backdrop.dim, styles.backdrop)} />
      <DialogContent
        initialFocus={initialFocus}
        data-keyboard-up={seen.keyboard > 0 || undefined}
        style={place}
        {...stylex.props(desktop ? styles.desk : styles.phone)}
      >
        <div {...stylex.props(styles.bar, !desktop && styles.barPhone)}>
          <span {...stylex.props(styles.start)}>
            <Button
              variant="gray"
              aria-label={closeLabel}
              title={closeLabel}
              onClick={() => void onClose()}
              {...stylex.props(styles.close)}
            >
              <Icon name="close" size={20} {...stylex.props(styles.glyph)} />
            </Button>
          </span>
          <span {...stylex.props(styles.middle)}>
            <DialogTitle {...stylex.props(styles.hidden)}>{label}</DialogTitle>
            {center}
          </span>
          <span {...stylex.props(styles.end)}>{action}</span>
        </div>
        <Keyboard value={desktop ? null : seen.keyboard}>
          <div ref={body} {...stylex.props(styles.body)}>
            {children}
          </div>
        </Keyboard>
      </DialogContent>
    </Root>
  );
}

/** A FullSheet's foot, named by `label`: on top of the keyboard while one is up, else over the home indicator. */
export function FullSheetDock({ label, children }: { label: string; children: ReactNode }) {
  const keyboard = use(Keyboard);
  const foot = keyboard === null ? undefined : { paddingBottom: keyboard > 0 ? 6 : 'max(8px, env(safe-area-inset-bottom))' };
  return (
    <fieldset
      aria-label={label}
      data-dock=""
      style={foot}
      {...stylex.props(styles.set, styles.dock, keyboard === null ? styles.dockDesk : styles.dockPhone)}
    >
      {children}
    </fieldset>
  );
}

/** Controls named by `label` in one line that scrolls sideways under a thumb (`wrap`: lines that wrap instead). */
export function ScrollRow({ label, wrap, children }: { label: string; wrap?: boolean; children: ReactNode }) {
  return (
    <fieldset aria-label={label} {...stylex.props(styles.set, styles.row, wrap && styles.wrap)}>
      {children}
    </fieldset>
  );
}
