import * as stylex from '@stylexjs/stylex';
import { colors, media, radius, size, space } from '../tokens/tokens.stylex';

const shimmer = stylex.keyframes({ from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(100%)' } });

const styles = stylex.create({
  block: (width: string, height: string) => ({
    position: 'relative',
    display: 'block',
    width,
    height,
    borderRadius: radius.xs,
    backgroundColor: colors.idleSoft,
    overflow: 'hidden',
  }),
  // a soft band of light sweeping across: transform only, and still under reduced motion
  sheen: {
    position: 'absolute',
    inset: 0,
    backgroundImage:
      'linear-gradient(90deg, transparent, light-dark(rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.06)), transparent)',
    animationName: { default: shimmer, [media.still]: 'none' },
    animationDuration: '1.4s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-in-out',
  },
  round: { borderRadius: 999 },
});

/** A placeholder while content loads. Hidden from screen readers: say "Loading" once on the region instead. */
export function Skeleton({ width = '100%', height = '1em', round }: { width?: string; height?: string; round?: boolean }) {
  return (
    <span aria-hidden {...stylex.props(styles.block(width, height), round && styles.round)}>
      <span {...stylex.props(styles.sheen)} />
    </span>
  );
}

const rows = stylex.create({
  list: {
    display: 'grid',
    margin: 0,
    padding: 0,
    listStyle: 'none',
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    overflow: 'hidden',
  },
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr)',
    alignItems: 'center',
    gap: space.lg,
    minHeight: size.rowTwo,
    paddingInline: space.xl,
    boxSizing: 'border-box',
  },
  lines: { display: 'grid', gap: space.sm },
});

/**
 * Rows of a Group while they load, the size the real rows will be, so nothing moves when they come. Says "Loading"
 * once for screen readers.
 */
export function SkeletonRows({ count = 4, leading = true }: { count?: number; leading?: boolean }) {
  return (
    <ul aria-busy="true" aria-label="Loading" {...stylex.props(rows.list)}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} {...stylex.props(rows.row)}>
          {leading ? <Skeleton width="29px" height="29px" /> : <span />}
          <span {...stylex.props(rows.lines)}>
            <Skeleton width={`${55 + ((i * 17) % 30)}%`} height="14px" />
            <Skeleton width={`${30 + ((i * 23) % 25)}%`} height="11px" />
          </span>
        </li>
      ))}
    </ul>
  );
}
