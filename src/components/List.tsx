import * as stylex from '@stylexjs/stylex';
import { renderElement, type PartProps } from '@ui-sdk/react/primitive';
import type { ReactNode } from 'react';
import { colors, font, media, radius, space, text } from '../tokens/tokens.stylex';
import { merge } from './merge';

const styles = stylex.create({
  // an inset grouped list, iOS's settings look: rows on one rounded panel, hairlines inset past the icon
  list: {
    display: 'grid',
    margin: 0,
    padding: 0,
    listStyle: 'none',
    borderRadius: radius.lg,
    backgroundColor: colors.panel,
    boxShadow: colors.shadow,
    overflow: 'hidden',
  },
  header: {
    margin: 0,
    paddingInline: space.xl,
    paddingBottom: space.sm,
    fontSize: text.footnote,
    fontWeight: 600,
    color: colors.muted,
  },
  row: {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: space.lg,
    minHeight: { default: 52, [media.desktop]: 44 },
    paddingBlock: space.md,
    paddingInline: space.xl,
    color: colors.fg,
    textDecoration: 'none',
    backgroundColor: { default: 'transparent', ':is(a, button):hover': colors.hover, ':is(a, button):active': colors.press },
    borderWidth: 0,
    width: '100%',
    textAlign: 'start',
    font: 'inherit',
    cursor: { default: 'default', ':is(a, button)': 'pointer' },
    outline: 'none',
    boxShadow: { default: 'none', ':focus-visible': `inset 0 0 0 2px ${colors.focus}` },
    // the hairline between rows, starting where the text does
    '::after': {
      content: '""',
      position: 'absolute',
      bottom: 0,
      right: 0,
      left: 'var(--row-inset, 16px)',
      height: 1,
      backgroundColor: colors.line,
      transform: 'scaleY(0.5)',
    },
  },
  last: { '::after': { display: 'none' } },
  inset: { '--row-inset': '58px' },
  tile: (color: string) => ({ backgroundColor: color }),
  icon: {
    display: 'inline-grid',
    placeItems: 'center',
    width: 30,
    height: 30,
    borderRadius: 8,
    color: colors.onAccent,
    fontSize: text.subhead,
  },
  noIcon: { width: 0, marginInlineEnd: -12 },
  body: { display: 'grid', gap: 2, minWidth: 0 },
  title: {
    fontFamily: font.sans,
    fontSize: { default: text.body, [media.desktop]: text.subhead },
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  detail: { fontSize: { default: text.subhead, [media.desktop]: text.footnote }, color: colors.muted },
  trail: { display: 'inline-flex', alignItems: 'center', gap: space.sm, color: colors.muted, fontSize: text.subhead },
});

export const ListHeader = ({ children }: { children: ReactNode }) => <h4 {...stylex.props(styles.header)}>{children}</h4>;

export function List({ children, ...props }: { children: ReactNode; 'aria-label'?: string }) {
  return (
    <ul {...props} {...stylex.props(styles.list)}>
      {children}
    </ul>
  );
}

/**
 * One row of a List: an icon tile, a title over a detail line, and something trailing (a value, a switch, a
 * chevron). Render it as a link or button with `render` to make the whole row pressable.
 */
export function Row({
  icon,
  iconColor,
  title,
  detail,
  trailing,
  last,
  render,
  className,
  style,
  ...props
}: Omit<PartProps<'div'>, 'title'> & {
  icon?: ReactNode;
  iconColor?: string;
  title: ReactNode;
  detail?: ReactNode;
  trailing?: ReactNode;
  last?: boolean;
}) {
  return (
    <li>
      {renderElement(
        'div',
        {
          ...props,
          ...merge(stylex.props(styles.row, last && styles.last, !!icon && styles.inset), { className, style }),
          children: (
            <>
              <span {...stylex.props(styles.icon, !icon && styles.noIcon, !!iconColor && styles.tile(iconColor))}>{icon}</span>
              <span {...stylex.props(styles.body)}>
                <span {...stylex.props(styles.title)}>{title}</span>
                {detail && <span {...stylex.props(styles.detail)}>{detail}</span>}
              </span>
              <span {...stylex.props(styles.trail)}>{trailing}</span>
            </>
          ),
        },
        render,
      )}
    </li>
  );
}
