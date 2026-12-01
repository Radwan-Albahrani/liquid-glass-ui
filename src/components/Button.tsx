import * as stylex from '@stylexjs/stylex';
import { Button as Root } from '@ui-sdk/react/button';
import type { ComponentProps, ReactNode } from 'react';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { GlassLayer, glassHost, pressHandlers, pressable, pressableWide } from './Glass';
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
  filled: {
    backgroundColor: colors.accentFill,
    color: colors.onAccent,
    filter: { default: 'none', ':hover': 'brightness(1.08)' },
  },
  tinted: { backgroundColor: { default: colors.accentSoft, ':hover': colors.hover }, color: colors.accent },
  plain: { backgroundColor: { default: 'transparent', ':hover': colors.hover }, color: colors.accent },
  danger: { backgroundColor: colors.badFill, color: colors.onAccent, filter: { default: 'none', ':hover': 'brightness(1.08)' } },
  // glass buttons on a glass toolbar: no material of their own, a soft fill under the pointer
  bare: {
    backgroundColor: { default: 'transparent', ':hover': glass.highlight },
    boxShadow: 'none',
    color: glass.fg,
  },
});

const glassy = (variant: ButtonVariant): variant is 'glass' | 'circle' => variant === 'glass' || variant === 'circle';

/** The look of a button, for any part that should read as one (a menu or sheet trigger, a toolbar button). */
export function buttonLook({
  variant = 'glass',
  size = 'md',
  bare = false,
  extra,
}: { variant?: ButtonVariant; size?: ButtonSize; bare?: boolean; extra?: stylex.StyleXStyles } = {}) {
  const circle = variant === 'circle';
  return {
    ...stylex.props(
      styles.base,
      styles[size],
      circle && (size === 'sm' ? styles.circleSm : size === 'lg' ? styles.circleLg : styles.circleMd),
      glassy(variant) && !bare && glassHost,
      glassy(variant) ? styles.glass : styles[variant],
      bare && styles.bare,
      circle ? pressable : pressableWide,
      extra,
    ),
    ...pressHandlers,
  };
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
      {glassy(variant) && !bare && <GlassLayer />}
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

/** A button: a glass pill or circle over content, a filled or tinted one in it. Name an icon-only one with aria-label. */
export function Button({ variant = 'glass', size = 'md', bare, children, className, style, ...props }: ButtonProps) {
  const look = buttonLook({ variant, size, bare });
  return (
    <Root {...look} {...props} {...merge(look, { className, style })}>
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
export function FloatingButton({ children, className, style, ...props }: Omit<ButtonProps, 'variant' | 'size'>) {
  const look = buttonLook({ variant: 'circle', size: 'lg', extra: fab.spot });
  return (
    <Root {...look} {...props} {...merge(look, { className, style })}>
      <ButtonFace variant="circle">{children}</ButtonFace>
    </Root>
  );
}
