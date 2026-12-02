import * as stylex from '@stylexjs/stylex';
import {
  Select as Root,
  SelectContent as ContentPart,
  SelectItem as ItemPart,
  SelectItemIndicator,
  SelectItemText,
  SelectTrigger as TriggerPart,
  SelectValue,
} from '@ui-sdk/react/select';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import { boxWithin, useLiquid } from '../motion/liquid';
import { springs } from '../motion/presets';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { GlassLayer, glassHost } from './Glass';
import { Icon } from './Icon';
import { popupMotion } from './Menu';
import { merge } from './merge';

const styles = stylex.create({
  trigger: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minWidth: 160,
    height: { default: 44, [media.desktop]: 34 },
    paddingInline: space.lg,
    borderWidth: 0,
    borderRadius: { default: radius.sm, [media.desktop]: radius.xs },
    backgroundColor: colors.panel,
    boxShadow: `inset 0 0 0 1px ${colors.line}`,
    color: colors.fg,
    fontFamily: font.sans,
    fontSize: { default: text.body, [media.desktop]: text.subhead },
    cursor: 'pointer',
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 2,
  },
  chevron: { display: 'inline-flex', color: colors.muted, fontSize: text.footnote },
  popup: {
    minWidth: 'max(var(--anchor-width), 200px)',
    maxHeight: 'min(var(--available-height), 360px)',
    overflowY: 'auto',
    margin: 0,
    padding: space.xs,
    borderRadius: { default: radius.lg, [media.desktop]: radius.md },
    outline: 'none',
    scrollbarWidth: 'none',
  },
  list: { position: 'relative', display: 'grid' },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0 0',
    borderRadius: { default: radius.sm, [media.desktop]: radius.xs },
    backgroundColor: glass.highlight,
    opacity: 0,
    pointerEvents: 'none',
  },
  item: {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: '18px minmax(0, 1fr)',
    alignItems: 'center',
    gap: space.sm,
    minHeight: { default: 44, [media.desktop]: 28 },
    paddingInline: space.md,
    borderRadius: { default: radius.sm, [media.desktop]: radius.xs },
    color: glass.fg,
    fontFamily: font.sans,
    fontSize: { default: text.body, [media.desktop]: text.footnote },
    cursor: 'default',
    outline: 'none',
    userSelect: 'none',
    opacity: { default: 1, ':is([data-disabled])': 0.5 },
  },
  tick: { display: 'inline-flex', gridColumn: 1, gridRow: 1, color: glass.fg },
  text: { gridColumn: 2 },
  // a quieter line under the text, in the list only (the trigger shows the text alone)
  description: {
    gridColumn: 2,
    marginTop: -2,
    paddingBottom: space.xs,
    fontSize: { default: text.footnote, [media.desktop]: text.caption },
    lineHeight: 1.35,
    color: glass.muted,
  },
});

export { Root as Select };

export function SelectTrigger({
  className,
  style,
  placeholder,
  ...props
}: ComponentProps<typeof TriggerPart> & { placeholder?: string }) {
  return (
    <TriggerPart {...props} {...merge(stylex.props(styles.trigger), { className, style })}>
      <SelectValue placeholder={placeholder} />
      <span {...stylex.props(styles.chevron)}>
        <Icon name="down" />
      </span>
    </TriggerPart>
  );
}

/** The list, on thick glass, grown from its trigger; the highlight glides as in a menu. */
export function SelectContent({
  className,
  style,
  children,
  ...props
}: ComponentProps<typeof ContentPart> & { children?: ReactNode }) {
  const own = stylex.props(stylex.defaultMarker(), glassHost, styles.popup, popupMotion.surface);
  return (
    <ContentPart sideOffset={6} data-glisse-aside="" {...props} {...merge(own, { className, style })}>
      <span {...stylex.props(popupMotion.layer, popupMotion.wrap)}>
        <GlassLayer weight="thick" flat />
      </span>
      <SelectList>{children}</SelectList>
    </ContentPart>
  );
}

// Its own component so it mounts with each opening: the popup renders its children only while open.
function SelectList({ children }: { children?: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  useLiquid(list, highlight, {
    axis: 'y',
    lift: 0,
    travel: { lead: springs.glide, trail: springs.glideTrail },
    attributes: ['data-highlighted'],
    measure: (el) => {
      const item = el.querySelector('[data-highlighted]');
      return item ? { box: boxWithin(item, el), key: item } : null;
    },
  });
  return (
    <div ref={list} {...stylex.props(styles.list, popupMotion.content)}>
      <span ref={highlight} {...stylex.props(styles.highlight)} aria-hidden />
      {children}
    </div>
  );
}

/** A choice. UI SDK's item text shows its label (or its children); `description` adds a line under it in the list. */
export function SelectItem({
  description,
  className,
  style,
  children,
  ...props
}: ComponentProps<typeof ItemPart> & { description?: ReactNode; children?: ReactNode }) {
  return (
    <ItemPart {...props} {...merge(stylex.props(styles.item), { className, style })}>
      <SelectItemIndicator {...stylex.props(styles.tick)}>
        <Icon name="check" size={15} strokeWidth={2.6} />
      </SelectItemIndicator>
      <SelectItemText {...stylex.props(styles.text)}>{children}</SelectItemText>
      {description !== undefined && <span {...stylex.props(styles.description)}>{description}</span>}
    </ItemPart>
  );
}
