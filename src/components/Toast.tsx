import * as stylex from '@stylexjs/stylex';
import {
  Toast as ToastPart,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  createToaster,
  toast,
  type ToastRegionProps,
} from '@ui-sdk/react/toast';
import { easing } from '../tokens/motion.stylex';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { buttonLook } from './Button';
import { GlassLayer, glassHost } from './Glass';
import { Icon } from './Icon';

const GAP = 10;

const styles = stylex.create({
  region: {
    position: 'fixed',
    zIndex: 60,
    top: `calc(env(safe-area-inset-top) + 10px)`,
    // UI SDK centres the region itself (left 50%, translated back by half)
    width: 'min(380px, calc(100vw - 24px))',
    overflow: 'visible',
    backgroundColor: 'transparent',
    borderWidth: 0,
    height: {
      default: 'var(--toast-front-height)',
      ':is([data-expanded])': `calc(var(--toast-stack-height) + (var(--toast-count) - 1) * ${GAP}px)`,
    },
    padding: 0,
    marginBlock: 0,
    listStyle: 'none',
    outline: 'none',
  },
  toast: {
    '--y': {
      default: `calc(var(--toast-index) * ${GAP}px)`,
      ':is([data-expanded])': `calc(var(--toast-offset) + var(--toast-index) * ${GAP}px)`,
    },
    position: 'absolute',
    insetInline: 0,
    top: 0,
    height: { default: 'var(--toast-front-height)', ':is([data-front], [data-expanded])': 'var(--toast-height)' },
    display: 'flex',
    alignItems: 'center',
    gap: space.lg,
    paddingBlock: space.lg,
    paddingInline: space.xl,
    borderRadius: radius.lg,
    fontFamily: font.sans,
    userSelect: 'none',
    translate: 'var(--toast-swipe-x, 0px) calc(var(--y) + var(--toast-swipe-y, 0px))',
    scale: { default: 'calc(1 - var(--toast-index) * 0.05)', ':is([data-expanded])': '1' },
    transformOrigin: '50% 0',
    transitionProperty: { default: 'translate, scale, opacity, height', ':is([data-swiping], [data-starting-style])': 'none' },
    transitionDuration: { default: easing.toastMs, [media.still]: '0s' },
    transitionTimingFunction: easing.toast,
    opacity: { default: 1, ':is([data-ending-style])': 0, ':is([data-starting-style]:not([data-front]))': 0 },
  },
  // the newest drops in from above the top edge
  enter: {
    translate: {
      default: 'var(--toast-swipe-x, 0px) calc(var(--y) + var(--toast-swipe-y, 0px))',
      ':is([data-starting-style][data-front])': '0 calc(-100% - 24px)',
    },
  },
  // toasts tucked behind the front one show only their edge: their content would read through its glass
  tucked: {
    transitionProperty: 'opacity',
    transitionDuration: '200ms',
    opacity: { default: 1, [stylex.when.ancestor(':is(:not([data-front]):not([data-expanded]))')]: 0 },
  },
  solid: {
    backgroundColor: colors.raised,
    boxShadow: `0 0 0 0.5px ${colors.separator}, 0 10px 30px rgb(0 0 0 / 0.22)`,
  },
  icon: { flexShrink: 0, display: 'inline-flex', fontSize: text.title3 },
  // the text and its action share a line while the text keeps room; on a narrow toast the action drops under it
  main: {
    minWidth: 0,
    flexGrow: 1,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: space.lg,
    rowGap: space.md,
  },
  body: { minWidth: 0, flexGrow: 1, flexShrink: 1, flexBasis: '10em', display: 'grid', gap: 2 },
  title: { fontSize: text.subhead, fontWeight: 600, color: glass.fg },
  description: { fontSize: text.footnote, color: glass.muted, lineHeight: 1.35 },
  ok: { color: glass.fg },
  bad: { color: glass.bad },
});

export { createToaster, toast };

/**
 * Place once near the root. Toasts are glass capsules that drop in from the top on phones and stack; `solid` ones
 * are raised panels with no backdrop filter, for a screen whose glass budget is spent.
 */
export function Toaster({ material = 'glass', ...props }: Omit<ToastRegionProps, 'children'> & { material?: 'glass' | 'solid' }) {
  const solid = material === 'solid';
  return (
    <ToastRegion side="top" align="center" maxVisible={3} {...props} {...stylex.props(styles.region)}>
      {(item) => (
        <ToastPart
          {...stylex.props(stylex.defaultMarker(), !solid && glassHost, styles.toast, styles.enter, solid && styles.solid)}
        >
          {!solid && <GlassLayer weight="thick" />}
          {item.type === 'success' && (
            <span {...stylex.props(styles.icon, styles.ok, styles.tucked)}>
              <Icon name="check" />
            </span>
          )}
          {item.type === 'error' && (
            <span {...stylex.props(styles.icon, styles.bad, styles.tucked)}>
              <Icon name="alert" />
            </span>
          )}
          <div {...stylex.props(styles.main)}>
            <div {...stylex.props(styles.body, styles.tucked)}>
              <ToastTitle {...stylex.props(styles.title)} />
              {item.description !== undefined && <ToastDescription {...stylex.props(styles.description)} />}
            </div>
            {item.action && <ToastAction {...buttonLook({ variant: 'tinted', size: 'sm', extra: styles.tucked })} />}
          </div>
          <ToastClose aria-label="Dismiss" {...buttonLook({ variant: 'circle', size: 'sm', bare: true, extra: styles.tucked })}>
            <Icon name="close" size={16} />
          </ToastClose>
        </ToastPart>
      )}
    </ToastRegion>
  );
}
