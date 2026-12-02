import * as stylex from '@stylexjs/stylex';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@ui-sdk/react/alert-dialog';
import {
  Dialog as Root,
  DialogBackdrop,
  DialogClose as ClosePart,
  DialogContent as ContentPart,
  DialogDescription as DescriptionPart,
  DialogTitle as TitlePart,
  DialogTrigger as TriggerPart,
} from '@ui-sdk/react/dialog';
import type { ComponentProps, ReactNode } from 'react';
import { easing } from '../tokens/motion.stylex';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { buttonLook, ButtonFace, usePressRef, type ButtonSize, type ButtonVariant } from './Button';
import { pressRef } from './press';
import { GlassLayer, glassHost } from './Glass';
import { popupMotion } from './Menu';
import { merge } from './merge';

const fading = ':is([data-starting-style], [data-ending-style])';

const styles = stylex.create({
  backdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: colors.scrim,
    transitionProperty: 'opacity',
    transitionDuration: { default: '220ms', [media.still]: '0s' },
    opacity: { default: 1, [fading]: 0 },
  },
  // popups sit in the top layer, so no z-index; inset and auto margins centre it
  popup: {
    position: 'fixed',
    inset: 0,
    margin: 'auto',
    height: 'fit-content',
    width: 'min(440px, calc(100vw - 32px))',
    maxHeight: 'calc(100dvh - 48px)',
    overflowY: 'auto',
    padding: space.xxxl,
    borderRadius: radius.sheet,
    display: 'grid',
    gap: space.lg,
    outline: 'none',
    color: glass.fg,
    transformOrigin: '50% 50%',
  },
  zoom: {
    transitionProperty: 'transform',
    transitionDuration: { default: easing.popMs, ':is([data-ending-style])': easing.dismissMs, [media.still]: '0s' },
    transitionTimingFunction: { default: easing.pop, ':is([data-ending-style])': easing.dismiss },
    transform: { default: 'none', ':is([data-starting-style])': 'scale(0.86)', ':is([data-ending-style])': 'scale(0.92)' },
  },
  alert: { width: 'min(320px, calc(100vw - 48px))', textAlign: 'center', padding: space.xxl, gap: space.md },
  title: { margin: 0, fontFamily: font.display, fontSize: text.title3, fontWeight: 700, letterSpacing: '-0.01em' },
  alertTitle: { fontSize: text.body, fontWeight: 600 },
  text: { margin: 0, color: glass.muted, fontSize: text.subhead, lineHeight: 1.4 },
  actions: { display: 'flex', gap: space.md, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: space.sm },
  alertActions: { display: 'grid', gridTemplateColumns: '1fr 1fr', marginTop: space.md },
  content: { display: 'grid', gap: space.lg },
});

export { Root as Dialog };

export type DialogTriggerProps = Omit<ComponentProps<typeof TriggerPart>, 'children'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: ReactNode;
};

export function DialogTrigger({ variant = 'glass', size, className, style, children, ref, ...props }: DialogTriggerProps) {
  const look = buttonLook({ variant, size });
  return (
    <TriggerPart {...look} {...props} ref={usePressRef(pressRef, ref)} {...merge(look, { className, style })}>
      <ButtonFace variant={variant}>{children}</ButtonFace>
    </TriggerPart>
  );
}

/** A centred glass card that zooms in on a spring; thick glass, since it holds muted text. */
export function DialogContent({
  className,
  style,
  children,
  ...props
}: ComponentProps<typeof ContentPart> & { children?: ReactNode }) {
  const own = stylex.props(stylex.defaultMarker(), glassHost, styles.popup, styles.zoom);
  return (
    <>
      <DialogBackdrop {...stylex.props(styles.backdrop)} />
      <ContentPart {...props} {...merge(own, { className, style })}>
        <span {...stylex.props(popupMotion.layer, popupMotion.wrap)}>
          <GlassLayer weight="thick" flat />
        </span>
        <div {...stylex.props(styles.content, popupMotion.content)}>{children}</div>
      </ContentPart>
    </>
  );
}

export function DialogTitle({ className, style, ...props }: ComponentProps<typeof TitlePart>) {
  return <TitlePart {...props} {...merge(stylex.props(styles.title), { className, style })} />;
}

export function DialogDescription({ className, style, ...props }: ComponentProps<typeof DescriptionPart>) {
  return <DescriptionPart {...props} {...merge(stylex.props(styles.text), { className, style })} />;
}

export const DialogActions = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.actions)}>{children}</div>;

export type DialogCloseProps = Omit<ComponentProps<typeof ClosePart>, 'children'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: ReactNode;
};

export function DialogClose({ variant = 'tinted', size, className, style, children, ref, ...props }: DialogCloseProps) {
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

/**
 * Asks before something that can't be undone (UI SDK's alert dialog: focus starts on Cancel). `onAnswer` gets
 * true for the confirming button.
 */
export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = 'Continue',
  cancelLabel = 'Cancel',
  destructive,
  confirmProps,
  onAnswer,
}: {
  open: boolean;
  title: ReactNode;
  text?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** More for the confirming button, such as `data-agent-confirm` so an AI agent leaves it to the person. */
  confirmProps?: Omit<ComponentProps<typeof AlertDialogClose>, 'value' | 'children' | 'ref'>;
  onAnswer: (ok: boolean) => void;
}) {
  const own = stylex.props(stylex.defaultMarker(), glassHost, styles.popup, styles.alert, styles.zoom);
  return (
    <AlertDialog
      open={open}
      onOpenChange={(o, details) => {
        if (!o) onAnswer(details.returnValue === 'confirm');
      }}
    >
      <AlertDialogBackdrop {...stylex.props(styles.backdrop)} />
      <AlertDialogContent {...own}>
        <span {...stylex.props(popupMotion.layer, popupMotion.wrap)}>
          <GlassLayer weight="thick" flat />
        </span>
        <div {...stylex.props(styles.content, popupMotion.content)}>
          <AlertDialogTitle {...stylex.props(styles.title, styles.alertTitle)}>{title}</AlertDialogTitle>
          {text && <AlertDialogDescription {...stylex.props(styles.text)}>{text}</AlertDialogDescription>}
          <div {...stylex.props(styles.actions, styles.alertActions)}>
            <AlertDialogClose {...buttonLook({ variant: 'tinted', size: 'lg' })} ref={pressRef}>
              {cancelLabel}
            </AlertDialogClose>
            <AlertDialogClose
              {...confirmProps}
              {...buttonLook({ variant: destructive ? 'danger' : 'filled', size: 'lg' })}
              ref={pressRef}
              value="confirm"
            >
              {confirmLabel}
            </AlertDialogClose>
          </div>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
