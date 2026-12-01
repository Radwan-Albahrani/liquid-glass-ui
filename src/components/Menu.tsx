import * as stylex from '@stylexjs/stylex';
import {
  Menu as Root,
  MenuCheckboxItem as CheckboxItemPart,
  MenuContent as ContentPart,
  MenuContextTrigger as ContextTriggerPart,
  MenuGroup,
  MenuGroupLabel as GroupLabelPart,
  MenuItem as ItemPart,
  MenuItemIcon as ItemIconPart,
  MenuItemIndicator as IndicatorPart,
  MenuRadioGroup,
  MenuRadioItem as RadioItemPart,
  MenuSeparator as SeparatorPart,
  MenuTrigger as TriggerPart,
} from '@ui-sdk/react/menu';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import { boxWithin, useLiquid } from '../motion/liquid';
import { springs } from '../motion/presets';
import { easing } from '../tokens/motion.stylex';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { buttonLook, ButtonFace, type ButtonSize, type ButtonVariant } from './Button';
import { GlassLayer, glassHost, type GlassWeight } from './Glass';
import { Icon } from './Icon';
import { merge } from './merge';

const entering = ':is([data-starting-style])';
const leaving = ':is([data-ending-style])';
const lit = ':is([data-highlighted])';
const off = ':is([data-disabled])';

/**
 * The popup motion every glass popup shares (menus, selects, popovers): it grows out of the point it was opened
 * from on a spring that overshoots a little, its content fading and sharpening in as it does, and shrinks back
 * there quickly without overshoot. Transform and opacity only: the frost is never animated.
 */
export const popupMotion = stylex.create({
  surface: {
    transformOrigin: 'var(--transform-origin)',
    transitionProperty: 'transform',
    transitionDuration: { default: easing.popMs, [leaving]: easing.dismissMs, [media.still]: '0s' },
    transitionTimingFunction: { default: easing.pop, [leaving]: easing.dismiss },
    transform: { default: 'none', [entering]: 'scale(0.3)', [leaving]: 'scale(0.5)' },
  },
  wrap: { position: 'absolute', inset: 0, borderRadius: 'inherit', zIndex: -1 },
  // the material and the content fade on their own: an opacity on the popup itself would stop its frost
  layer: {
    transitionProperty: 'opacity',
    transitionDuration: { default: '140ms', [stylex.when.ancestor(':is([data-ending-style])')]: '160ms', [media.still]: '0s' },
    opacity: {
      default: 1,
      [stylex.when.ancestor(':is([data-starting-style])')]: 0,
      [stylex.when.ancestor(':is([data-ending-style])')]: 0,
    },
  },
  content: {
    transitionProperty: 'opacity, filter',
    transitionDuration: { default: '220ms', [stylex.when.ancestor(':is([data-ending-style])')]: '120ms', [media.still]: '0s' },
    transitionTimingFunction: 'ease-out',
    opacity: {
      default: 1,
      [stylex.when.ancestor(':is([data-starting-style])')]: 0,
      [stylex.when.ancestor(':is([data-ending-style])')]: 0,
    },
    filter: {
      default: 'none',
      [stylex.when.ancestor(':is([data-starting-style])')]: 'blur(4px)',
      [stylex.when.ancestor(':is([data-ending-style])')]: 'blur(2px)',
    },
  },
});

const styles = stylex.create({
  popup: {
    minWidth: { default: 250, [media.desktop]: 210 },
    maxWidth: 'min(320px, calc(100vw - 24px))',
    maxHeight: 'var(--available-height)',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    margin: 0,
    padding: { default: space.sm, [media.desktop]: space.xs },
    borderRadius: { default: radius.menu, [media.desktop]: radius.md },
    outline: 'none',
    scrollbarWidth: 'none',
  },
  list: { position: 'relative', display: 'grid' },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0 0',
    borderRadius: { default: radius.md, [media.desktop]: radius.xs },
    backgroundColor: glass.highlight,
    opacity: 0,
    pointerEvents: 'none',
  },
  item: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: space.lg,
    minHeight: { default: 44, [media.desktop]: 28 },
    paddingInline: { default: space.xl, [media.desktop]: space.md },
    borderRadius: { default: radius.md, [media.desktop]: radius.xs },
    fontFamily: font.sans,
    fontSize: { default: text.body, [media.desktop]: text.footnote },
    color: { default: glass.fg, [off]: glass.muted },
    opacity: { default: 1, [off]: 0.6 },
    cursor: { default: 'default', [off]: 'default' },
    outline: 'none',
    userSelect: 'none',
    WebkitTapHighlightColor: 'transparent',
  },
  destructive: { color: { default: glass.bad, [off]: glass.muted } },
  // without the glide (reduced motion), the item itself lights
  itemStill: { backgroundColor: { default: 'transparent', [media.still]: { default: 'transparent', [lit]: glass.highlight } } },
  icon: { display: 'inline-flex', marginInlineStart: 'auto', fontSize: { default: text.body, [media.desktop]: text.subhead } },
  tick: { display: 'inline-flex', width: 18, marginInlineEnd: -4, color: glass.fg },
  label: {
    paddingInline: { default: space.xl, [media.desktop]: space.md },
    paddingBlock: space.sm,
    fontSize: text.footnote,
    fontWeight: 600,
    color: glass.muted,
  },
  separator: {
    height: { default: 8, [media.desktop]: 1 },
    marginBlock: { default: space.xs, [media.desktop]: space.xs },
    marginInline: { default: -8, [media.desktop]: space.md },
    backgroundColor: { default: glass.separator, [media.desktop]: glass.separator },
    opacity: { default: 0.5, [media.desktop]: 1 },
  },
  context: {
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 2,
    transitionProperty: 'transform',
    transitionDuration: { default: easing.popMs, [media.still]: '0s' },
    transitionTimingFunction: easing.pop,
    transform: { default: 'none', ':is([data-open])': 'scale(1.025)' },
  },
  unstyledTrigger: {
    margin: 0,
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: 'inherit',
    font: 'inherit',
    textAlign: 'inherit',
    cursor: 'pointer',
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 4,
    borderRadius: radius.xs,
  },
});

export { Root as Menu, MenuGroup, MenuRadioGroup };

export type MenuTriggerProps = Omit<ComponentProps<typeof TriggerPart>, 'children'> & {
  /** How the trigger looks; `none` leaves it to its children, like a large title that opens a menu. */
  variant?: ButtonVariant | 'none';
  size?: ButtonSize;
  bare?: boolean;
  children?: ReactNode;
};

export function MenuTrigger({ variant = 'circle', size, bare, className, style, children, ...props }: MenuTriggerProps) {
  if (variant === 'none')
    return (
      <TriggerPart {...props} {...merge(stylex.props(styles.unstyledTrigger), { className, style })}>
        {children}
      </TriggerPart>
    );
  const look = buttonLook({ variant, size, bare });
  return (
    <TriggerPart {...look} {...props} {...merge(look, { className, style })}>
      <ButtonFace variant={variant} bare={bare}>
        {children}
      </ButtonFace>
    </TriggerPart>
  );
}

export type MenuContentProps = Omit<ComponentProps<typeof ContentPart>, 'children'> & {
  weight?: GlassWeight;
  children?: ReactNode;
};

/** The glass card. It grows from its trigger (or the press point), and a highlight glides between its items. */
export function MenuContent({
  weight = 'thick',
  className,
  style,
  children,
  sideOffset = 8,
  collisionPadding = 12,
  ...props
}: MenuContentProps) {
  const own = stylex.props(stylex.defaultMarker(), glassHost, styles.popup, popupMotion.surface);
  return (
    <ContentPart sideOffset={sideOffset} collisionPadding={collisionPadding} {...props} {...merge(own, { className, style })}>
      <span {...stylex.props(popupMotion.layer, popupMotion.wrap)}>
        <GlassLayer weight={weight} flat />
      </span>
      <MenuList>{children}</MenuList>
    </ContentPart>
  );
}

// Its own component so it mounts with each opening: the popup renders its children only while open.
function MenuList({ children }: { children?: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  useLiquid(list, highlight, {
    axis: 'y',
    lift: 0,
    travel: { lead: springs.glide, trail: springs.glideTrail },
    attributes: ['data-highlighted'],
    measure: (el) => {
      const item = el.querySelector('[data-highlighted]:not([data-disabled])');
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

export function MenuItem({ className, style, ...props }: ComponentProps<typeof ItemPart>) {
  const own = stylex.props(styles.item, styles.itemStill, props.destructive && styles.destructive);
  return <ItemPart {...props} {...merge(own, { className, style })} />;
}

export function MenuItemIcon({ className, style, ...props }: ComponentProps<typeof ItemIconPart>) {
  return <ItemIconPart {...props} {...merge(stylex.props(styles.icon), { className, style })} />;
}

export function MenuRadioItem({ className, style, children, ...props }: ComponentProps<typeof RadioItemPart>) {
  return (
    <RadioItemPart {...props} {...merge(stylex.props(styles.item, styles.itemStill), { className, style })}>
      {(state) => (
        <>
          <span {...stylex.props(styles.tick)}>
            <IndicatorPart>
              <Icon name="check" size={16} />
            </IndicatorPart>
          </span>
          {typeof children === 'function' ? children(state) : children}
        </>
      )}
    </RadioItemPart>
  );
}

export function MenuCheckboxItem({ className, style, children, ...props }: ComponentProps<typeof CheckboxItemPart>) {
  return (
    <CheckboxItemPart {...props} {...merge(stylex.props(styles.item, styles.itemStill), { className, style })}>
      {(state) => (
        <>
          <span {...stylex.props(styles.tick)}>
            <IndicatorPart>
              <Icon name="check" size={16} />
            </IndicatorPart>
          </span>
          {typeof children === 'function' ? children(state) : children}
        </>
      )}
    </CheckboxItemPart>
  );
}

export function MenuGroupLabel({ className, style, ...props }: ComponentProps<typeof GroupLabelPart>) {
  return <GroupLabelPart {...props} {...merge(stylex.props(styles.label), { className, style })} />;
}

export function MenuSeparator({ className, style, ...props }: ComponentProps<typeof SeparatorPart>) {
  return <SeparatorPart {...props} {...merge(stylex.props(styles.separator), { className, style })} />;
}

/** An area that opens the menu on a right-click or a long press; it lifts a little while its menu is open. */
export function MenuContextTrigger({ className, style, ...props }: ComponentProps<typeof ContextTriggerPart>) {
  return <ContextTriggerPart {...props} {...merge(stylex.props(styles.context), { className, style })} />;
}
