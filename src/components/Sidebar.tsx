import * as stylex from '@stylexjs/stylex';
import { renderElement, type PartProps } from '@ui-sdk/react/primitive';
import { useRef, type ReactNode } from 'react';
import { boxWithin, useLiquid } from '../motion/liquid';
import { colors, font, glass, radius, space, text } from '../tokens/tokens.stylex';
import { GlassLayer, glassHost } from './Glass';
import { merge } from './merge';

const styles = stylex.create({
  // floats inset from the window's edges, as macOS 26's sidebar does; the page runs on underneath it
  sidebar: {
    position: 'fixed',
    zIndex: 20,
    top: space.md,
    bottom: space.md,
    left: space.md,
    width: 248,
    display: 'flex',
    flexDirection: 'column',
    gap: space.xs,
    paddingBlock: space.lg,
    paddingInline: space.md,
    borderRadius: radius.lg,
    overflowY: 'auto',
    scrollbarWidth: 'none',
  },
  nav: { position: 'relative', display: 'grid', gap: 1 },
  pill: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0 0',
    willChange: 'transform',
    borderRadius: radius.sm,
    opacity: 0,
    pointerEvents: 'none',
  },
  fill: { position: 'absolute', inset: 0, borderRadius: 'inherit', backgroundColor: glass.highlight },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: space.md,
    paddingInline: space.md,
    paddingBottom: space.md,
    fontFamily: font.display,
    fontSize: text.subhead,
    fontWeight: 700,
    color: glass.fg,
  },
  label: {
    paddingInline: space.md,
    paddingTop: space.lg,
    paddingBottom: space.xs,
    fontSize: text.caption,
    fontWeight: 600,
    color: glass.muted,
  },
  item: {
    position: 'relative',
    zIndex: 1,
    display: 'flex',
    alignItems: 'center',
    gap: space.md,
    height: 32,
    paddingInline: space.md,
    borderRadius: radius.sm,
    fontFamily: font.sans,
    fontSize: text.footnote,
    fontWeight: { default: 500, ':is([aria-current="page"])': 600 },
    color: glass.fg,
    textDecoration: 'none',
    cursor: 'pointer',
    backgroundColor: { default: 'transparent', ':hover:not([aria-current="page"])': colors.hover },
    outline: 'none',
    boxShadow: { default: 'none', ':focus-visible': `inset 0 0 0 2px ${colors.focus}` },
    WebkitTapHighlightColor: 'transparent',
  },
  icon: {
    display: 'inline-flex',
    fontSize: text.subhead,
    color: { default: glass.muted, ':is([aria-current="page"] *)': glass.accent },
  },
  // the text takes the room, so what ends the row sits at the end and a long name is cut, not the row
  text: { flexGrow: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  trailing: { display: 'inline-flex', alignItems: 'center', gap: space.xs, flexShrink: 0 },
  badge: {
    marginInlineStart: 'auto',
    minWidth: 20,
    height: 20,
    paddingInline: 6,
    display: 'inline-grid',
    placeItems: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.badFill,
    color: colors.onAccent,
    fontSize: text.caption,
    fontWeight: 700,
    fontVariantNumeric: 'tabular-nums',
  },
});

/** A floating glass sidebar for wide screens. Its items are links; the current one gets a fill that glides to it. */
export function Sidebar({ children, className, style, ...props }: PartProps<'aside'> & { children?: ReactNode }) {
  return renderElement('aside', {
    ...props,
    ...merge(stylex.props(glassHost, styles.sidebar), { className, style }),
    children: (
      <>
        <GlassLayer />
        {children}
      </>
    ),
  });
}

export const SidebarHeader = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.header)}>{children}</div>;

export const SidebarLabel = ({ children, id }: { children: ReactNode; id?: string }) => (
  <div id={id} {...stylex.props(styles.label)}>
    {children}
  </div>
);

/** A list of links (name it with aria-label or aria-labelledby). */
export function SidebarNav({ children, ...props }: { children: ReactNode; 'aria-label'?: string; 'aria-labelledby'?: string }) {
  const nav = useRef<HTMLElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  useLiquid(nav, pill, {
    axis: 'y',
    lift: 0.02,
    attributes: ['aria-current'],
    measure: (el) => {
      const on = el.querySelector('[aria-current="page"]');
      return on ? { box: boxWithin(on, el), key: on } : null;
    },
  });
  return (
    <nav ref={nav} {...props} {...stylex.props(styles.nav)}>
      <span ref={pill} {...stylex.props(styles.pill)} data-liquid-pill="">
        <span {...stylex.props(styles.fill)} />
      </span>
      {children}
    </nav>
  );
}

export function SidebarItem({
  current,
  icon,
  badge,
  trailing,
  render,
  children,
  className,
  style,
  ...props
}: PartProps<'a'> & {
  current?: boolean;
  icon?: ReactNode;
  /** A red count, as on an app icon: something there is urgent. */
  badge?: ReactNode;
  /** What else ends the row, unstyled: a quiet count, a state. */
  trailing?: ReactNode;
  children?: ReactNode;
}) {
  return renderElement(
    'a',
    {
      ...props,
      'aria-current': current ? 'page' : undefined,
      ...merge(stylex.props(styles.item), { className, style }),
      children: (
        <>
          {icon && <span {...stylex.props(styles.icon)}>{icon}</span>}
          <span {...stylex.props(styles.text)}>{children}</span>
          {badge !== undefined && <span {...stylex.props(styles.badge)}>{badge}</span>}
          {trailing !== undefined && <span {...stylex.props(styles.trailing)}>{trailing}</span>}
        </>
      ),
    },
    render,
  );
}
