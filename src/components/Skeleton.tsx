import * as stylex from '@stylexjs/stylex';
import { colors, media, radius } from '../tokens/tokens.stylex';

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
