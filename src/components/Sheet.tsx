import * as stylex from '@stylexjs/stylex';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose as ClosePart,
  DrawerContent as ContentPart,
  DrawerDescription as DescriptionPart,
  DrawerHandle,
  DrawerOutlet as OutletPart,
  DrawerTitle as TitlePart,
  DrawerTrigger as TriggerPart,
  createDrawerController,
} from '@ui-sdk/react/drawer';
import type { ComponentProps, ReactNode } from 'react';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { buttonLook, ButtonFace, usePressRef, type ButtonSize, type ButtonVariant } from './Button';
import { pressRef } from './press';
import { GlassLayer, glassHost } from './Glass';
import { merge } from './merge';

const closing = ':is([data-closed])';

const styles = stylex.create({
  // closing, the dim is a shadow round an empty box: UI SDK eats taps inside a leaving backdrop's box, the page wants them
  backdrop: {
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
  // an inset floating sheet, as iOS 26 draws one: rounded all round, clear of the screen's edges
  sheet: {
    display: 'flex',
    flexDirection: 'column',
    width: { default: 'calc(100% - 16px)', [media.desktop]: 'min(560px, calc(100% - 32px))' },
    height: 'calc(100dvh - 56px)',
    marginInline: 'auto',
    marginBottom: 8,
    borderRadius: radius.sheet,
    outline: 'none',
    color: glass.fg,
    overflow: 'hidden',
  },
  solid: {
    position: 'relative',
    backgroundColor: colors.raised,
    color: colors.fg,
    boxShadow: `0 0 0 0.5px ${colors.separator}, 0 -6px 30px rgb(0 0 0 / 0.18)`,
  },
  grabber: {
    flexShrink: 0,
    alignSelf: 'center',
    width: 36,
    height: 5,
    marginTop: space.sm,
    marginBottom: space.xs,
    padding: 0,
    borderWidth: 0,
    borderRadius: 3,
    backgroundColor: glass.separator,
    cursor: 'grab',
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 3,
    // a taller hit area than the bar it draws
    '::before': { content: '""', position: 'absolute', insetInline: -20, insetBlock: -12 },
    position: 'relative',
  },
  body: {
    minHeight: 0,
    flexGrow: 1,
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    paddingInline: space.xxl,
    paddingBottom: `max(${space.xxl}, env(safe-area-inset-bottom))`,
    display: 'grid',
    alignContent: 'start',
    gap: space.lg,
  },
  title: {
    margin: 0,
    paddingTop: space.sm,
    fontFamily: font.display,
    fontSize: text.title3,
    fontWeight: 700,
    textAlign: 'center',
    letterSpacing: '-0.01em',
  },
  description: { margin: 0, color: glass.muted, fontSize: text.subhead, lineHeight: 1.4, textAlign: 'center' },
  // the page behind recedes a little while the sheet is at its largest
  outlet: {
    minHeight: '100%',
    transformOrigin: '50% 0',
    borderRadius: { default: 0, ':is([data-open])': radius.md },
    overflow: { default: 'visible', ':is([data-open])': 'clip' },
  },
});

export { createDrawerController as createSheetController };

export type SheetProps = ComponentProps<typeof Drawer>;

/**
 * A sheet from the bottom edge (UI SDK's drawer): detents, drag with rubber-banding and iOS-fitted spring
 * physics are UI SDK's; this gives it thick glass and the inset iOS 26 shape.
 */
export function Sheet({ snapPoints = [0.5, 1], ...props }: SheetProps) {
  return <Drawer snapPoints={snapPoints} {...props} />;
}

export type SheetTriggerProps = Omit<ComponentProps<typeof TriggerPart>, 'children'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: ReactNode;
};

export function SheetTrigger({ variant = 'glass', size, className, style, children, ref, ...props }: SheetTriggerProps) {
  const look = buttonLook({ variant, size });
  return (
    <TriggerPart {...look} {...props} ref={usePressRef(pressRef, ref)} {...merge(look, { className, style })}>
      <ButtonFace variant={variant}>{children}</ButtonFace>
    </TriggerPart>
  );
}

export type SheetContentProps = Omit<ComponentProps<typeof ContentPart>, 'children'> & {
  /** The name of the resize handle, for screen readers. */
  handleLabel?: string;
  /** `solid`: an opaque sheet with no backdrop filter, for a form or a long list (cheaper on a phone). */
  material?: 'glass' | 'solid';
  children?: ReactNode;
};

export function SheetContent({
  handleLabel = 'Resize',
  initialFocus = 'content',
  material = 'glass',
  className,
  style,
  children,
  ...props
}: SheetContentProps) {
  const solid = material === 'solid';
  return (
    <>
      <DrawerBackdrop {...stylex.props(styles.backdrop)} />
      <ContentPart
        initialFocus={initialFocus}
        {...props}
        {...merge(stylex.props(!solid && glassHost, styles.sheet, solid && styles.solid), { className, style })}
      >
        {!solid && <GlassLayer weight="thick" />}
        <DrawerHandle aria-label={handleLabel} {...stylex.props(styles.grabber)} />
        <div {...stylex.props(styles.body)}>{children}</div>
      </ContentPart>
    </>
  );
}

export function SheetTitle({ className, style, ...props }: ComponentProps<typeof TitlePart>) {
  return <TitlePart {...props} {...merge(stylex.props(styles.title), { className, style })} />;
}

export function SheetDescription({ className, style, ...props }: ComponentProps<typeof DescriptionPart>) {
  return <DescriptionPart {...props} {...merge(stylex.props(styles.description), { className, style })} />;
}

export type SheetCloseProps = Omit<ComponentProps<typeof ClosePart>, 'children'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: ReactNode;
};

export function SheetClose({ variant = 'filled', size = 'lg', className, style, children, ref, ...props }: SheetCloseProps) {
  const look = buttonLook({ variant, size, bare: variant === 'glass' });
  return (
    <ClosePart
      {...look}
      {...props}
      ref={usePressRef(variant === 'glass' ? undefined : pressRef, ref)}
      {...merge(look, { className, style })}
    >
      <ButtonFace variant={variant} bare={variant === 'glass'}>
        {children}
      </ButtonFace>
    </ClosePart>
  );
}

/** Wrap the page in it, with the sheet's controller: the page scales back while the sheet is fully up. */
export function SheetOutlet({ className, style, ...props }: ComponentProps<typeof OutletPart>) {
  return <OutletPart keyframes={{ scale: [1, 0.94] }} {...props} {...merge(stylex.props(styles.outlet), { className, style })} />;
}
