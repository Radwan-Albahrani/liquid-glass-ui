import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { colors, font, space, type } from '../tokens/tokens.stylex';
import type { Tone } from './Badge';

const styles = stylex.create({
  empty: {
    display: 'grid',
    justifyItems: 'center',
    gap: space.md,
    paddingBlock: space.huge,
    paddingInline: space.xxl,
    textAlign: 'center',
    fontFamily: font.sans,
  },
  // the icon in a soft tinted circle
  mark: {
    display: 'grid',
    placeItems: 'center',
    width: 56,
    height: 56,
    marginBottom: space.xs,
    borderRadius: 999,
    fontSize: 26,
  },
  ok: { backgroundColor: colors.okSoft, color: colors.ok },
  warn: { backgroundColor: colors.warnSoft, color: colors.warn },
  bad: { backgroundColor: colors.badSoft, color: colors.bad },
  info: { backgroundColor: colors.infoSoft, color: colors.info },
  accent: { backgroundColor: colors.accentSoft, color: colors.accent },
  idle: { backgroundColor: colors.idleSoft, color: colors.muted },
  title: { margin: 0, fontSize: type.headline, lineHeight: 1.3, fontWeight: 600, color: colors.fg, textWrap: 'balance' },
  line: { margin: 0, maxWidth: 320, fontSize: type.subhead, lineHeight: 1.4, color: colors.muted, textWrap: 'pretty' },
  action: { marginTop: space.sm },
});

/**
 * What a place shows with nothing in it: an icon in a soft tinted circle, one sentence of what's true, one secondary
 * line, and at most one action. A good empty state is a status ("You're all caught up"), not an apology.
 */
export function EmptyState({
  icon,
  tone = 'idle',
  title,
  children,
  action,
}: {
  icon: ReactNode;
  tone?: Tone;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div {...stylex.props(styles.empty)}>
      <span aria-hidden {...stylex.props(styles.mark, styles[tone])}>
        {icon}
      </span>
      <p {...stylex.props(styles.title)}>{title}</p>
      {children && <p {...stylex.props(styles.line)}>{children}</p>}
      {action && <div {...stylex.props(styles.action)}>{action}</div>}
    </div>
  );
}
