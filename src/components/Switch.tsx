import * as stylex from '@stylexjs/stylex';
import { Switch as Root, SwitchThumb } from '@ui-sdk/react/switch';
import type { ComponentProps } from 'react';
import { easing } from '../tokens/motion.stylex';
import { colors, media } from '../tokens/tokens.stylex';
import { pressHandlers } from './Glass';
import { merge } from './merge';

const on = ':is([data-checked])';

const styles = stylex.create({
  track: {
    position: 'relative',
    flexShrink: 0,
    width: { default: 51, [media.desktop]: 38 },
    height: { default: 31, [media.desktop]: 22 },
    padding: 0,
    borderWidth: 0,
    borderRadius: 999,
    backgroundColor: { default: colors.line2, [on]: colors.ok },
    cursor: 'pointer',
    transitionProperty: 'background-color',
    transitionDuration: { default: '220ms', [media.still]: '0s' },
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 2,
    opacity: { default: 1, ':is([data-disabled])': 0.45 },
    WebkitTapHighlightColor: 'transparent',
    touchAction: 'manipulation',
  },
  // the thumb slides on the press spring and stretches while held, as iOS's does
  thumb: {
    position: 'absolute',
    top: 2,
    left: 2,
    width: { default: 27, [media.desktop]: 18 },
    height: { default: 27, [media.desktop]: 18 },
    borderRadius: 999,
    backgroundColor: '#ffffff',
    boxShadow: '0 3px 8px rgb(0 0 0 / 0.15), 0 1px 1px rgb(0 0 0 / 0.16)',
    transformOrigin: { default: '0 50%', [on]: '100% 50%' },
    transitionProperty: 'translate, scale',
    transitionDuration: { default: easing.pressMs, [media.still]: '0s' },
    transitionTimingFunction: easing.press,
    translate: { default: '0', [on]: '20px', [media.desktop]: { default: '0', [on]: '16px' } },
    scale: { default: '1', [stylex.when.ancestor(':is([data-press])')]: '1.28 1' },
  },
});

/** An iOS switch (UI SDK's switch). Label it: wrap it with its text in a <label>, or give it aria-label. */
export function Switch({ className, style, ...props }: Omit<ComponentProps<typeof Root>, 'children'>) {
  return (
    <Root {...pressHandlers} {...props} {...merge(stylex.props(stylex.defaultMarker(), styles.track), { className, style })}>
      <SwitchThumb {...stylex.props(styles.thumb)} />
    </Root>
  );
}
