import * as stylex from '@stylexjs/stylex';
import { colors } from '../tokens/tokens.stylex';

const closing = ':is([data-closed])';

export const backdrop = stylex.create({
  // closing, the dim is a shadow round an empty box: UI SDK eats taps inside a leaving backdrop's box, the page wants them
  dim: {
    position: 'fixed',
    top: { default: 0, [closing]: '50%' },
    left: { default: 0, [closing]: '50%' },
    right: { default: 0, [closing]: 'auto' },
    bottom: { default: 0, [closing]: 'auto' },
    width: { default: null, [closing]: 0 },
    height: { default: null, [closing]: 0 },
    padding: { default: null, [closing]: 0 },
    borderWidth: { default: null, [closing]: 0 },
    backgroundColor: { default: colors.scrim, [closing]: 'transparent' },
    boxShadow: { default: null, [closing]: `0 0 0 100vmax ${colors.scrim}` },
  },
});
