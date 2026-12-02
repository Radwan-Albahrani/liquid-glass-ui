import * as stylex from '@stylexjs/stylex';
import { Button as Root } from '@ui-sdk/react/button';
import { useMemo, type ComponentProps, type CSSProperties, type ReactNode, type Ref } from 'react';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { GlassLayer, glassHost, pressable, pressRef } from './Glass';
import { merge } from './merge';

export type ButtonVariant = 'glass' | 'circle' | 'filled' | 'tinted' | 'plain' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const styles = stylex.create({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    flexShrink: 0,
    margin: 0,
    borderWidth: 0,
    borderRadius: radius.pill,
    fontFamily: font.sans,
    fontWeight: 600,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    textDecoration: 'none',
    cursor: { default: 'pointer', ':is([data-disabled])': 'default' },
    opacity: { default: 1, ':is([data-disabled])': 0.45 },
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 2,
  },
  sm: {
    height: { default: 34, [media.desktop]: 28 },
    paddingInline: space.lg,
    fontSize: { default: text.subhead, [media.desktop]: text.footnote },
  },
  md: {
    height: { default: 44, [media.desktop]: 34 },
    paddingInline: space.xl,
    fontSize: { default: text.body, [media.desktop]: text.subhead },
  },
  lg: { height: 52, paddingInline: space.xxxl, fontSize: text.body },
  circleSm: { width: { default: 34, [media.desktop]: 28 }, paddingInline: 0 },
  circleMd: { width: { default: 44, [media.desktop]: 34 }, paddingInline: 0 },
  circleLg: { width: 56, height: 56, paddingInline: 0 },
  glass: { color: glass.fg },
  // filled ones darken while pressed, as Glisse's do (its fill mixed 85% with black)
  filled: {
    backgroundColor: colors.accentFill,
    color: colors.onAccent,
    filter: { default: 'none', ':hover': 'brightness(1.08)', ':is([data-pressed])': 'brightness(0.85)' },
  },
  tinted: {
    backgroundColor: { default: colors.accentSoft, ':hover': colors.hover, ':is([data-pressed])': colors.press },
    color: colors.accent,
  },
  plain: {
    backgroundColor: { default: 'transparent', ':hover': colors.hover, ':is([data-pressed])': colors.press },
    color: colors.accent,
  },
  danger: {
    backgroundColor: colors.badFill,
    color: colors.onAccent,
    filter: { default: 'none', ':hover': 'brightness(1.08)', ':is([data-pressed])': 'brightness(0.85)' },
  },
  // glass buttons on a glass toolbar: no material of their own, a soft fill under the pointer and while held
  bare: {
    backgroundColor: { default: 'transparent', ':hover': glass.highlight, ':active': glass.highlight },
    boxShadow: 'none',
    color: glass.fg,
  },
});

const glassy = (variant: ButtonVariant): variant is 'glass' | 'circle' => variant === 'glass' || variant === 'circle';

/**
 * The look of a button, for any part that should read as one (a menu or sheet trigger, a toolbar button). Give the
 * part `ref={pressRef}` too (or `usePressRef(pressRef, yours)`) for the press, unless it's bare.
 */
export function buttonLook({
  variant = 'glass',
  size = 'md',
  bare = false,
  extra,
}: { variant?: ButtonVariant; size?: ButtonSize; bare?: boolean; extra?: stylex.StyleXStyles } = {}) {
  const circle = variant === 'circle';
  const look = stylex.props(
    stylex.defaultMarker(),
    styles.base,
    styles[size],
    circle && (size === 'sm' ? styles.circleSm : size === 'lg' ? styles.circleLg : styles.circleMd),
    glassy(variant) && !bare && glassHost,
    glassy(variant) ? styles.glass : styles[variant],
    bare && styles.bare,
    pressable,
    extra,
  );
  // a long press keeps pressing, as on iOS, rather than calling up the system's menu
  return { ...look, style: { ...look.style, WebkitTouchCallout: 'none' } as CSSProperties };
}

/** What goes inside a button-looking part: its glass first, when it has one. */
export function ButtonFace({
  variant = 'glass',
  bare = false,
  children,
}: {
  variant?: ButtonVariant;
  bare?: boolean;
  children?: ReactNode;
}) {
  return (
    <>
      {glassy(variant) && !bare && <GlassLayer hover />}
      {children}
    </>
  );
}

export type ButtonProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** No glass of its own: for buttons sitting on a glass toolbar or sheet. */
  bare?: boolean;
  children?: ReactNode;
};

// sets a ref of either kind, returning what undoes it
function setRef<T>(ref: Ref<T>, value: T): () => void {
  if (typeof ref === 'function') {
    const undo = ref(value);
    return typeof undo === 'function' ? undo : () => ref(null);
  }
  if (ref) ref.current = value;
  return () => {
    if (ref) ref.current = null;
  };
}

/** The press and a ref of the caller's on one element. */
export function usePressRef<T extends HTMLElement>(
  press: ((el: T | null) => (() => void) | undefined) | undefined,
  own?: Ref<T>,
) {
  return useMemo(() => {
    if (!own || !press) return own ?? press;
    return (el: T | null) => {
      const unpress = press(el);
      const unref = setRef(own, el);
      return () => {
        unpress?.();
        unref();
      };
    };
  }, [press, own]);
}

/** A button: a glass pill or circle over content, a filled or tinted one in it. Name an icon-only one with aria-label. */
export function Button({ variant = 'glass', size = 'md', bare, children, className, style, ref, ...props }: ButtonProps) {
  const look = buttonLook({ variant, size, bare });
  // a bare button is part of its toolbar's glass: it lights while held, the glass around it presses
  return (
    <Root {...look} {...props} ref={usePressRef(bare ? undefined : pressRef, ref)} {...merge(look, { className, style })}>
      <ButtonFace variant={variant} bare={bare}>
        {children}
      </ButtonFace>
    </Root>
  );
}

const fab = stylex.create({
  spot: {
    position: 'fixed',
    zIndex: 30,
    insetInlineEnd: 18,
    bottom: 'calc(env(safe-area-inset-bottom) + 18px)',
  },
});

/** The one floating action: a large glass circle in the bottom corner, clear of Safari's own bar. */
export function FloatingButton({ children, className, style, ref, ...props }: Omit<ButtonProps, 'variant' | 'size'>) {
  const look = buttonLook({ variant: 'circle', size: 'lg', extra: fab.spot });
  return (
    <Root {...look} {...props} ref={usePressRef(pressRef, ref)} {...merge(look, { className, style })}>
      <ButtonFace variant="circle">{children}</ButtonFace>
    </Root>
  );
}
