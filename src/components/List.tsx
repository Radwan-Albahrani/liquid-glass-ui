import * as stylex from '@stylexjs/stylex';
import { renderElement, type PartProps } from '@ui-sdk/react/primitive';
import { useId, type ReactNode } from 'react';
import { colors, duration, font, media, radius, size, space, text, type } from '../tokens/tokens.stylex';
import { Icon } from './Icon';
import { Spinner } from './Progress';
import { SwipeRow, type SwipeAction } from './SwipeRow';
import { merge } from './merge';
import { Switch } from './Switch';

const styles = stylex.create({
  // an inset grouped list, iOS's settings look: rows on one rounded panel, hairlines inset past the tile
  list: {
    display: 'grid',
    margin: 0,
    padding: 0,
    listStyle: 'none',
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    boxShadow: colors.shadow,
    overflow: 'hidden',
  },
  group: { display: 'grid', gap: 7, minWidth: 0 },
  header: {
    margin: 0,
    paddingInline: space.xl,
    fontFamily: font.sans,
    fontSize: type.groupHeader,
    lineHeight: 1.35,
    fontWeight: 600,
    letterSpacing: '0.02em',
    textTransform: 'uppercase',
    color: colors.muted,
  },
  footnote: {
    margin: 0,
    paddingInline: space.xl,
    fontFamily: font.sans,
    fontSize: type.footnote,
    lineHeight: 1.38,
    color: colors.muted,
  },
  row: {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: space.lg,
    minHeight: size.row,
    paddingBlock: space.md,
    paddingInline: space.xl,
    boxSizing: 'border-box',
    color: colors.fg,
    textDecoration: 'none',
    backgroundColor: {
      default: 'transparent',
      [media.hover]: { default: 'transparent', ':is(a, button):hover': colors.hover },
      ':is(a, button):active': colors.press,
      ':is([data-pressed])': colors.press,
      // the open item of a split view, or the page a list links to
      ':is([aria-current]:not([aria-current=false]))': colors.accentSoft,
    },
    transitionProperty: 'background-color',
    transitionDuration: { default: duration.quick, ':active': '0s' },
    borderWidth: 0,
    width: '100%',
    textAlign: 'start',
    font: 'inherit',
    WebkitTapHighlightColor: 'transparent',
    cursor: { default: 'default', ':is(a, button)': 'pointer', ':is([aria-disabled=true])': 'default' },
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
      backgroundColor: colors.separator,
      transform: 'scaleY(0.5)',
      transformOrigin: '0 100%',
    },
  },
  two: { minHeight: size.rowTwo },
  item: { display: 'grid', minWidth: 0 },
  // the last row's hairline would be the group's edge: none, whether or not the row says it is last
  autoLast: { '::after': { display: { default: 'block', ':is(li:last-child > *)': 'none' } } },
  lastRow: { '::after': { display: 'none' } },
  inset: { '--row-inset': size.inset },
  disabled: { opacity: 0.45, pointerEvents: 'none' },
  icon: { display: 'inline-grid', placeItems: 'center', minWidth: 0 },
  noIcon: { width: 0, marginInlineEnd: `calc(-1 * ${space.lg})` },
  body: { display: 'grid', gap: 1, minWidth: 0 },
  title: {
    fontFamily: font.sans,
    fontSize: type.body,
    lineHeight: 1.3,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  wrapTitle: { whiteSpace: 'normal' },
  detail: {
    fontSize: type.subhead,
    lineHeight: 1.33,
    color: colors.muted,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums',
  },
  // the control side never wraps under the label: the label truncates first
  trail: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: space.sm,
    flexShrink: 0,
    color: colors.muted,
    fontSize: type.body,
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  },
  // a value gives way to its label: the label says what the row is
  value: { maxWidth: '34vw', overflow: 'hidden', textOverflow: 'ellipsis' },
  chevron: { color: colors.faint, fontSize: text.subhead, marginInlineEnd: -4 },
  action: { color: colors.accent },
  destructive: { color: colors.bad, justifyItems: 'center', textAlign: 'center' },
  centred: { gridTemplateColumns: 'minmax(0, 1fr)' },
  centredTitle: { textAlign: 'center' },
  // a tile: a glyph on a small rounded square, neutral unless its colour means something
  tile: {
    display: 'inline-grid',
    placeItems: 'center',
    width: size.tile,
    height: size.tile,
    borderRadius: radius.tile,
    color: '#ffffff',
    fontSize: text.subhead,
    flexShrink: 0,
  },
  tileColor: (color: string) => ({ backgroundColor: color }),
  neutral: { backgroundColor: colors.tileFill },
  accent: { backgroundColor: colors.accentFill },
  ok: { backgroundColor: colors.okFill },
  warn: { backgroundColor: colors.warnFill },
  bad: { backgroundColor: colors.badFill },
  info: { backgroundColor: colors.infoFill },
});

export type TileTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'bad' | 'info';

/** A glyph on a small rounded square, for a row's leading edge. Neutral grey unless its colour means something. */
export function Tile({ children, tone = 'neutral', color }: { children: ReactNode; tone?: TileTone; color?: string }) {
  return (
    <span aria-hidden {...stylex.props(styles.tile, color ? styles.tileColor(color) : styles[tone])}>
      {children}
    </span>
  );
}

/** A group's caption: settings-style, small capitals, above the group. */
export const GroupHeader = ({ children, id }: { children: ReactNode; id?: string }) => (
  <h3 id={id} {...stylex.props(styles.header)}>
    {children}
  </h3>
);

/** One quiet line under a group: what the rows above need explained, said once. */
export const Footnote = ({ children }: { children: ReactNode }) => <p {...stylex.props(styles.footnote)}>{children}</p>;

/** GroupHeader under its earlier name. */
export const ListHeader = GroupHeader;

export function List({ children, ...props }: { children: ReactNode; 'aria-label'?: string; 'aria-labelledby'?: string }) {
  return (
    <ul {...props} {...stylex.props(styles.list)}>
      {children}
    </ul>
  );
}

/** Rows on one rounded panel, with an optional caption above and a footnote below. */
export function Group({ header, footer, children }: { header?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section {...stylex.props(styles.group)}>
      {header && <GroupHeader id={id}>{header}</GroupHeader>}
      <List aria-labelledby={header ? id : undefined}>{children}</List>
      {footer && <Footnote>{footer}</Footnote>}
    </section>
  );
}

export type RowVariant = 'default' | 'action' | 'destructive';

export type RowProps = Omit<PartProps<'div'>, 'title'> & {
  /** The leading element: a Tile, an Avatar, an icon. */
  icon?: ReactNode;
  /** Puts `icon` on a tile of this colour; a `Tile` as the icon says more (tone, neutral). */
  iconColor?: string;
  title: ReactNode;
  /** One line under the title: who · where · when, never a sentence. */
  detail?: ReactNode;
  /** A value shown at the trailing edge, in secondary text. */
  value?: ReactNode;
  /** Anything else at the trailing edge (a switch, a count, a button). */
  trailing?: ReactNode;
  /** A chevron at the trailing edge: the row opens a page. */
  chevron?: boolean;
  /** `action` is a row that does something (accent text, no chevron); `destructive` is red, centred, last. */
  variant?: RowVariant;
  disabled?: boolean;
  /** Working: a spinner at the trailing edge, and the row says it's busy. */
  loading?: boolean;
  /** Lets a long title wrap instead of truncating. */
  wrap?: boolean;
  last?: boolean;
  /** Swipe actions on a phone: a shortcut, so what they do must be offered elsewhere too. */
  swipe?: { leading?: SwipeAction[]; trailing?: SwipeAction[] };
};

/**
 * One row of a Group: a leading tile or avatar, a title over one detail line, and a trailing value, control or
 * chevron, always on the right at every width. Render it as a link or button with `render` to make it pressable.
 */
export function Row({
  icon,
  iconColor,
  title,
  detail,
  value,
  trailing,
  chevron,
  variant = 'default',
  disabled,
  loading,
  wrap,
  last,
  swipe,
  render,
  className,
  style,
  ...props
}: RowProps) {
  const centred = variant === 'destructive' && !icon;
  const leading = iconColor && icon ? <Tile color={iconColor}>{icon}</Tile> : icon;
  const end = loading ? <Spinner /> : trailing;
  const row = renderElement(
    'div',
    {
      ...props,
      'aria-disabled': disabled ? true : undefined,
      'aria-busy': loading ? true : undefined,
      ...merge(
        stylex.props(
          styles.row,
          styles.autoLast,
          !!detail && styles.two,
          last && styles.lastRow,
          !!icon && styles.inset,
          disabled && styles.disabled,
          centred && styles.centred,
        ),
        { className, style },
      ),
      children: (
        <>
          {!centred && <span {...stylex.props(styles.icon, !icon && styles.noIcon)}>{leading}</span>}
          <span
            {...stylex.props(styles.body, variant === 'action' && styles.action, variant === 'destructive' && styles.destructive)}
          >
            <span {...stylex.props(styles.title, wrap && styles.wrapTitle, centred && styles.centredTitle)}>{title}</span>
            {detail && <span {...stylex.props(styles.detail)}>{detail}</span>}
          </span>
          {!centred && (value != null || end != null || chevron) && (
            <span {...stylex.props(styles.trail)}>
              {value != null && <span {...stylex.props(styles.value)}>{value}</span>}
              {end}
              {chevron && <Icon name="forward" aria-hidden {...stylex.props(styles.chevron)} />}
            </span>
          )}
        </>
      ),
    },
    render,
  );
  return (
    <li {...stylex.props(styles.item)}>
      {swipe ? (
        <SwipeRow leading={swipe.leading} trailing={swipe.trailing}>
          {row}
        </SwipeRow>
      ) : (
        row
      )}
    </li>
  );
}

/** A row whose control is a switch, labelled by the row's title. Tapping the switch toggles it; the row stays still. */
export function SwitchRow({
  checked,
  onCheckedChange,
  disabled,
  ...row
}: Omit<RowProps, 'trailing' | 'value' | 'chevron' | 'variant' | 'render'> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <Row
      {...row}
      disabled={disabled}
      title={<span id={id}>{row.title}</span>}
      trailing={
        <Switch
          aria-labelledby={id}
          checked={checked}
          disabled={disabled}
          onCheckedChange={(on: boolean) => {
            onCheckedChange(on);
          }}
        />
      }
    />
  );
}
