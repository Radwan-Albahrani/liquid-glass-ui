import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { colors, media, radius, space } from '../tokens/tokens.stylex';

const styles = stylex.create({
  // a desktop shows the list and what is chosen side by side; a phone one at a time
  split: {
    display: { default: 'block', [media.desktop]: 'grid' },
    gridTemplateColumns: 'minmax(300px, 380px) minmax(0, 1fr)',
    gap: space.xxl,
    alignItems: 'start',
    minWidth: 0,
  },
  list: { minWidth: 0 },
  // the chosen item stays in view while the list scrolls past
  detail: {
    minWidth: 0,
    position: { default: 'static', [media.desktop]: 'sticky' },
    top: 'var(--split-top, 0px)',
    maxHeight: { default: null, [media.desktop]: 'calc(100dvh - var(--split-top, 0px) - 16px)' },
    overflowY: { default: 'visible', [media.desktop]: 'auto' },
    overscrollBehavior: 'contain',
    borderRadius: radius.md,
  },
  emptyDetail: {
    display: { default: 'none', [media.desktop]: 'grid' },
    placeItems: 'center',
    minHeight: 320,
    backgroundColor: colors.panel,
  },
  hideOnPhone: { display: { default: 'none', [media.desktop]: 'block' } },
});

/**
 * An inbox: a list beside the chosen item on a desktop. On a phone it shows the list, or the item once one is
 * `open` (the page then offers a way back). `detail` is what shows when nothing is chosen, on a desktop only.
 */
export function SplitView({
  list,
  detail,
  open,
  placeholder,
  'aria-label': label,
}: {
  list: ReactNode;
  detail: ReactNode;
  open: boolean;
  placeholder?: ReactNode;
  'aria-label'?: string;
}) {
  return (
    <div aria-label={label} {...stylex.props(styles.split)}>
      <div {...stylex.props(styles.list, open && styles.hideOnPhone)}>{list}</div>
      {open ? (
        <div {...stylex.props(styles.detail)}>{detail}</div>
      ) : (
        <div {...stylex.props(styles.detail, styles.emptyDetail)}>{placeholder}</div>
      )}
    </div>
  );
}
