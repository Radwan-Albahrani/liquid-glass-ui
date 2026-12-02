import * as stylex from '@stylexjs/stylex';
import {
  Toolbar as Root,
  ToolbarButton as ButtonPart,
  ToolbarGroup as GroupPart,
  ToolbarSeparator as SeparatorPart,
} from '@ui-sdk/react/toolbar';
import type { ComponentProps, ReactNode } from 'react';
import { font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { buttonLook, ButtonFace, usePressRef, type ButtonSize } from './Button';
import { GlassLayer, glassHost } from './Glass';
import { merge } from './merge';
import { pressRef } from './press';

const styles = stylex.create({
  // the bar itself is only a row: its groups are the glass capsules, as in macOS 26
  bar: {
    display: 'flex',
    alignItems: 'center',
    gap: space.md,
    minWidth: 0,
  },
  group: { display: 'inline-flex', alignItems: 'center', gap: 2, padding: 3, borderRadius: radius.pill },
  separator: { width: 1, alignSelf: 'stretch', marginBlock: space.sm, backgroundColor: glass.separator },
  // a window's title as Finder sets it: semibold over a smaller, quieter line (Glisse's toolbar title)
  title: {
    display: 'grid',
    minWidth: 0,
    paddingInline: space.lg,
    paddingBlock: 3,
    fontFamily: font.display,
    fontSize: { default: text.body, [media.desktop]: text.subhead },
    fontWeight: 600,
    lineHeight: 1.2,
    color: glass.fg,
  },
  titleLine: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  subtitle: { fontSize: 11, fontWeight: 400, color: glass.muted },
  // pressed, a button on the capsule darkens at once and fades back, as Glisse's toolbar items do
  item: {
    backgroundColor: { default: 'transparent', ':hover': glass.highlight, ':is([data-pressed], :active)': glass.track },
    transitionProperty: 'background-color, transform',
  },
  spacer: { flexGrow: 1 },
});

/** A row of controls with one tab stop and arrow keys between them (UI SDK's toolbar). Name it with aria-label. */
export function Toolbar({ className, style, ...props }: ComponentProps<typeof Root>) {
  return <Root {...props} {...merge(stylex.props(styles.bar), { className, style })} />;
}

/** A glass capsule holding a few related buttons. A press on any of them swells the capsule, as Glisse's does. */
export function ToolbarGroup({
  className,
  style,
  children,
  ref,
  ...props
}: ComponentProps<typeof GroupPart> & { children?: ReactNode }) {
  return (
    <GroupPart
      {...props}
      ref={usePressRef(pressRef, ref)}
      {...merge(stylex.props(glassHost, styles.group), { className, style })}
    >
      <GlassLayer />
      {children}
    </GroupPart>
  );
}

export function ToolbarButton({
  size = 'md',
  circle,
  className,
  style,
  children,
  ...props
}: Omit<ComponentProps<typeof ButtonPart>, 'children'> & { size?: ButtonSize; circle?: boolean; children?: ReactNode }) {
  const look = buttonLook({ variant: circle ? 'circle' : 'glass', size, bare: true, extra: styles.item });
  return (
    <ButtonPart {...look} {...props} {...merge(look, { className, style })}>
      <ButtonFace bare>{children}</ButtonFace>
    </ButtonPart>
  );
}

export function ToolbarSeparator({ className, style, ...props }: ComponentProps<typeof SeparatorPart>) {
  return <SeparatorPart {...props} {...merge(stylex.props(styles.separator), { className, style })} />;
}

export const ToolbarTitle = ({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) => (
  <div {...stylex.props(styles.title)}>
    <span {...stylex.props(styles.titleLine)}>{title}</span>
    {subtitle && <span {...stylex.props(styles.titleLine, styles.subtitle)}>{subtitle}</span>}
  </div>
);

export const ToolbarSpacer = () => <span {...stylex.props(styles.spacer)} />;
