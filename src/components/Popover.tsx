import * as stylex from '@stylexjs/stylex';
import {
  Popover as Root,
  PopoverClose,
  PopoverContent as ContentPart,
  PopoverDescription as DescriptionPart,
  PopoverTitle as TitlePart,
  PopoverTrigger as TriggerPart,
} from '@ui-sdk/react/popover';
import { Tooltip as TooltipRoot, TooltipContent as TipPart, TooltipTrigger } from '@ui-sdk/react/tooltip';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { font, glass, radius, space, text } from '../tokens/tokens.stylex';
import { buttonLook, ButtonFace, usePressRef, type ButtonSize, type ButtonVariant } from './Button';
import { pressRef } from './press';
import { GlassLayer, glassHost } from './Glass';
import { popupMotion } from './Menu';
import { merge } from './merge';

const styles = stylex.create({
  popup: {
    width: 'min(340px, calc(100vw - 24px))',
    maxHeight: 'var(--available-height)',
    overflowY: 'auto',
    margin: 0,
    padding: space.xl,
    borderRadius: radius.lg,
    outline: 'none',
  },
  content: { display: 'grid', gap: space.sm },
  title: { margin: 0, fontFamily: font.display, fontSize: text.body, fontWeight: 700, color: glass.fg },
  description: { margin: 0, fontSize: text.subhead, lineHeight: 1.4, color: glass.muted },
  tip: {
    margin: 0,
    paddingBlock: space.sm,
    paddingInline: space.lg,
    borderRadius: radius.pill,
    fontFamily: font.sans,
    fontSize: text.footnote,
    fontWeight: 500,
    color: glass.fg,
    maxWidth: 260,
  },
});

export { Root as Popover, PopoverClose };

export type PopoverTriggerProps = Omit<ComponentProps<typeof TriggerPart>, 'children'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: ReactNode;
};

export function PopoverTrigger({ variant = 'glass', size, className, style, children, ref, ...props }: PopoverTriggerProps) {
  const look = buttonLook({ variant, size });
  return (
    <TriggerPart {...look} {...props} ref={usePressRef(pressRef, ref)} {...merge(look, { className, style })}>
      <ButtonFace variant={variant}>{children}</ButtonFace>
    </TriggerPart>
  );
}

/** A glass card anchored to its trigger, grown out of it on the same spring as a menu. */
export function PopoverContent({
  className,
  style,
  children,
  ...props
}: ComponentProps<typeof ContentPart> & { children?: ReactNode }) {
  const own = stylex.props(stylex.defaultMarker(), glassHost, styles.popup, popupMotion.surface);
  return (
    <ContentPart sideOffset={8} data-glisse-aside="" {...props} {...merge(own, { className, style })}>
      <span {...stylex.props(popupMotion.layer, popupMotion.wrap)}>
        <GlassLayer weight="thick" flat />
      </span>
      <div {...stylex.props(styles.content, popupMotion.content)}>{children}</div>
    </ContentPart>
  );
}

export function PopoverTitle({ className, style, ...props }: ComponentProps<typeof TitlePart>) {
  return <TitlePart {...props} {...merge(stylex.props(styles.title), { className, style })} />;
}

export function PopoverDescription({ className, style, ...props }: ComponentProps<typeof DescriptionPart>) {
  return <DescriptionPart {...props} {...merge(stylex.props(styles.description), { className, style })} />;
}

/** A short glass label on hover or focus. `children` is the trigger element (render prop): it must forward its ref. */
export function Tooltip({
  tip,
  children,
  ...props
}: ComponentProps<typeof TooltipRoot> & { tip: ReactNode; children: ReactElement }) {
  return (
    <TooltipRoot {...props}>
      <TooltipTrigger render={children} />
      <TipPart
        sideOffset={6}
        data-glisse-aside=""
        {...stylex.props(stylex.defaultMarker(), glassHost, styles.tip, popupMotion.surface)}
      >
        <span {...stylex.props(popupMotion.layer, popupMotion.wrap)}>
          <GlassLayer flat />
        </span>
        <span {...stylex.props(popupMotion.content)}>{tip}</span>
      </TipPart>
    </TooltipRoot>
  );
}
