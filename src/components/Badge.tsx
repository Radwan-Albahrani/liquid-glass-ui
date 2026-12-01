import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { colors, font, radius, space, text } from '../tokens/tokens.stylex';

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

export const Count = ({ n }: { n: number }) => <span {...stylex.props(styles.count)}>{n}</span>;

export const Tag = ({ children }: { children: ReactNode }) => <span {...stylex.props(styles.tag)}>{children}</span>;
