import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { colors, font, media, radius, space, text, type } from '../tokens/tokens.stylex';

const breathe = stylex.keyframes({ '50%': { opacity: 0.35 } });

export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'accent' | 'idle';

const styles = stylex.create({
  pill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: space.xs,
    height: 22,
    paddingInline: space.md,
    borderRadius: radius.pill,
    fontFamily: font.sans,
    fontSize: text.caption,
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  ok: { backgroundColor: colors.okSoft, color: colors.ok },
  warn: { backgroundColor: colors.warnSoft, color: colors.warn },
  bad: { backgroundColor: colors.badSoft, color: colors.bad },
  info: { backgroundColor: colors.infoSoft, color: colors.info },
  accent: { backgroundColor: colors.accentSoft, color: colors.accent },
  idle: { backgroundColor: colors.idleSoft, color: colors.muted },
  dot: { width: 7, height: 7, borderRadius: 999, backgroundColor: 'currentColor', flexShrink: 0 },
  badge: {
    display: 'inline-grid',
    placeItems: 'center',
    minWidth: 20,
    height: 20,
    paddingInline: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.badFill,
    color: colors.onAccent,
    fontFamily: font.sans,
    fontSize: text.caption,
    fontWeight: 700,
    fontVariantNumeric: 'tabular-nums',
  },
  count: { fontVariantNumeric: 'tabular-nums', color: colors.faint, fontWeight: 500 },
  // a count in a list: a blue capsule (red is the tab bar's alone)
  capsule: {
    display: 'inline-grid',
    placeItems: 'center',
    minWidth: 22,
    height: 22,
    boxSizing: 'border-box',
    paddingInline: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.accentFill,
    color: colors.onAccent,
    fontFamily: font.sans,
    fontSize: text.footnote,
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums',
  },
  // status: a dot and a word in secondary text, never a filled pill
  status: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
    fontFamily: font.sans,
    fontSize: type.subhead,
    color: colors.muted,
    whiteSpace: 'nowrap',
  },
  statusDot: { width: 8, height: 8, borderRadius: 999, flexShrink: 0 },
  okDot: { backgroundColor: colors.ok },
  warnDot: { backgroundColor: colors.warn },
  badDot: { backgroundColor: colors.bad },
  infoDot: { backgroundColor: colors.info },
  accentDot: { backgroundColor: colors.accent },
  idleDot: { backgroundColor: colors.faint },
  // a word that means something takes its tone; the rest of the line stays secondary
  toned: { fontWeight: 500 },
  okWord: { color: colors.ok },
  warnWord: { color: colors.warn },
  badWord: { color: colors.bad },
  infoWord: { color: colors.info },
  accentWord: { color: colors.accent },
  idleWord: { color: colors.muted },
  // breathing while something works: opacity on the dot alone, still under reduced motion
  pulse: {
    animationName: breathe,
    animationDuration: { default: '1.6s', [media.still]: '0s' },
    animationIterationCount: 'infinite',
  },
  tag: {
    display: 'inline-flex',
    alignItems: 'center',
    height: 20,
    paddingInline: space.sm,
    borderRadius: radius.xs,
    backgroundColor: colors.idleSoft,
    color: colors.muted,
    fontFamily: font.mono,
    fontSize: text.caption,
  },
});

/** A status word on its tint. Colour is never the only signal: the word says it (and `dot` repeats it). */
export const Pill = ({ tone = 'idle', dot, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) => (
  <span {...stylex.props(styles.pill, styles[tone])}>
    {dot && <i {...stylex.props(styles.dot)} aria-hidden />}
    {children}
  </span>
);

/** A red count badge, as on an app icon. Give it a label when the number alone would be unclear. */
export const Badge = ({ children, label }: { children: ReactNode; label?: string }) => (
  <span {...stylex.props(styles.badge)} aria-label={label}>
    {children}
  </span>
);

/** A number. `capsule`: the blue count at a list row's end. Give it a label when the number alone would be unclear. */
export const Count = ({ n, capsule, label }: { n: number; capsule?: boolean; label?: string }) => (
  <span aria-label={label} {...stylex.props(capsule ? styles.capsule : styles.count)}>
    {n}
  </span>
);

const dots = {
  ok: styles.okDot,
  warn: styles.warnDot,
  bad: styles.badDot,
  info: styles.infoDot,
  accent: styles.accentDot,
  idle: styles.idleDot,
};
const words = {
  ok: styles.okWord,
  warn: styles.warnWord,
  bad: styles.badWord,
  info: styles.infoWord,
  accent: styles.accentWord,
  idle: styles.idleWord,
};

/**
 * Where something stands: a dot and a word. The word carries the meaning (colour never does alone); `toned` colours
 * it too, for the one word on a screen that asks for attention. `live` makes the dot breathe while work goes on.
 */
export function Status({
  tone = 'idle',
  toned,
  live,
  children,
}: {
  tone?: Tone;
  toned?: boolean;
  live?: boolean;
  children: ReactNode;
}) {
  return (
    <span {...stylex.props(styles.status)}>
      <i aria-hidden {...stylex.props(styles.statusDot, dots[tone], live && styles.pulse)} />
      <span {...stylex.props(toned && styles.toned, toned && words[tone])}>{children}</span>
    </span>
  );
}

export const Tag = ({ children }: { children: ReactNode }) => <span {...stylex.props(styles.tag)}>{children}</span>;
