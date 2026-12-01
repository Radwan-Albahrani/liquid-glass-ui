import * as stylex from '@stylexjs/stylex';
import { Collapsible as Root, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible';
import type { ReactNode } from 'react';
import { easing } from '../tokens/motion.stylex';
import { colors, font, media, space, text } from '../tokens/tokens.stylex';
import { Icon } from './Icon';

const styles = stylex.create({
  trigger: {
    display: 'flex',
    alignItems: 'center',
    gap: space.sm,
    width: '100%',
    minHeight: 44,
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: colors.fg,
    fontFamily: font.sans,
    fontSize: text.subhead,
    fontWeight: 600,
    textAlign: 'start',
    cursor: 'pointer',
    outline: 'none',
    borderRadius: 8,
    boxShadow: { default: 'none', ':focus-visible': `0 0 0 2px ${colors.focus}` },
  },
  chevron: {
    display: 'inline-flex',
    color: colors.muted,
    transitionProperty: 'transform',
    transitionDuration: { default: easing.pressMs, [media.still]: '0s' },
    transitionTimingFunction: easing.press,
    transform: 'rotate(-90deg)',
  },
  chevronOpen: { transform: 'none' },
  // the panel's height is UI SDK's measured variable; it is the one layout animation in the kit, kept short
  panel: {
    overflow: 'hidden',
    height: 'var(--collapsible-panel-height)',
    transitionProperty: 'height, opacity',
    transitionDuration: { default: '260ms', [media.still]: '0s' },
    transitionTimingFunction: 'cubic-bezier(0.2, 0, 0, 1)',
    opacity: { default: 1, ':is([data-starting-style], [data-ending-style])': 0 },
  },
  inner: { paddingBottom: space.md, color: colors.muted, fontSize: text.subhead, lineHeight: 1.45 },
});

/** A row that folds what's under it away (UI SDK's collapsible); the chevron turns as it opens. */
export function Disclosure({
  summary,
  defaultOpen,
  children,
}: {
  summary: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <Root defaultOpen={defaultOpen}>
      <CollapsibleTrigger {...stylex.props(styles.trigger)}>
        {(state) => (
          <>
            <span {...stylex.props(styles.chevron, state.open && styles.chevronOpen)}>
              <Icon name="down" size={16} />
            </span>
            {summary}
          </>
        )}
      </CollapsibleTrigger>
      <CollapsiblePanel {...stylex.props(styles.panel)}>
        <div {...stylex.props(styles.inner)}>{children}</div>
      </CollapsiblePanel>
    </Root>
  );
}
