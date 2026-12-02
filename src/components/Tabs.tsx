import * as stylex from '@stylexjs/stylex';
import {
  Tabs as Root,
  TabsIndicator as IndicatorPart,
  TabsList as ListPart,
  TabsPanel as PanelPart,
  TabsTab as TabPart,
  TabsTabIcon as IconPart,
} from '@ui-sdk/react/tabs';
import { createContext, useContext, useRef, type ComponentProps, type ReactNode } from 'react';
import { boxFromVars, itemAt, useLiquid } from '../motion/liquid';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { GlassLayer, glassHost } from './Glass';
import { merge } from './merge';
import { BadgeMark, badgeName, ChoiceFace, facesOf, NamedLabel, SelectionParts, withClass, type ChoiceBadge } from './Selection';

const TAB = '[data-slot="tabs-tab"]';
// inside a Tabs root, and whether its tabs stack; a tab bar's tabs are drawn as its own
const Shape = createContext({ root: false, vertical: false, bar: false });

const styles = stylex.create({
  root: { display: 'grid', gap: space.xl, minWidth: 0 },
  rootVertical: { gridTemplateColumns: 'auto minmax(0, 1fr)', alignItems: 'start' },
  // the horizontal list is a segmented control (lg-segmented) whose segments keep their own widths
  list: {
    '--lg-tab-width': 'auto',
    '--lg-segment-label': glass.fg,
    '--lg-foreground': glass.fg,
    '--lg-ring': colors.focus,
    '--lg-field-glass': glass.tint,
    '--lg-field-saturate': glass.saturate,
    '--lg-blur': glass.blur,
    justifySelf: 'start',
    maxWidth: '100%',
    fontFamily: font.sans,
  },
  // across its container, the tabs sharing it equally
  listStretch: { display: 'flex', width: '100%', justifySelf: 'stretch' },
  // in content rather than over it: a plain track
  listTrack: {
    '--lg-field-glass': 'transparent',
    '--lg-segment-track': glass.track,
    '--lg-field-shine': '0',
    '--lg-field-outline': 'transparent',
    '--lg-field-shade': 'transparent',
    '--lg-field-inner': 'transparent',
    '--lg-drop': 'transparent',
    '--lg-blur': '0px',
    '--lg-field-saturate': '1',
  },
  tab: {
    paddingInline: 14,
    whiteSpace: 'nowrap',
    fontWeight: { default: 400, ':is([data-selected])': 500 },
    opacity: { default: 1, ':is([data-disabled])': 0.4 },
    cursor: { default: 'pointer', ':is([data-disabled])': 'default' },
  },
  // the vertical list keeps the liquid indicator: a column of rows, as a sidebar's
  listVertical: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    gap: space.xxs,
    borderRadius: radius.lg,
    padding: space.sm,
    backgroundColor: glass.track,
    justifySelf: 'stretch',
  },
  listGlass: { backgroundColor: 'transparent' },
  probe: { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 },
  pill: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0 0',
    willChange: 'transform',
    borderRadius: radius.sm,
    opacity: 0,
  },
  fill: { position: 'absolute', inset: 0, borderRadius: 'inherit', backgroundColor: glass.thumb, boxShadow: glass.thumbShadow },
  lens: {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    opacity: 0,
    backgroundColor: glass.lens,
    boxShadow: `inset 0 0 0 1px ${glass.lensRim}, ${glass.liftShadow}`,
  },
  tabVertical: {
    position: 'relative',
    zIndex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: space.md,
    margin: 0,
    borderWidth: 0,
    borderRadius: radius.sm,
    backgroundColor: 'transparent',
    color: { default: glass.fg, ':is([data-disabled])': colors.faint },
    fontFamily: font.sans,
    fontWeight: 500,
    fontSize: { default: text.body, [media.desktop]: text.subhead },
    whiteSpace: 'nowrap',
    height: { default: 44, [media.desktop]: 32 },
    paddingInline: { default: space.xl, [media.desktop]: space.lg },
    cursor: 'pointer',
    outline: 'none',
    boxShadow: { default: 'none', ':focus-visible': `inset 0 0 0 2px ${colors.focus}` },
    WebkitTapHighlightColor: 'transparent',
  },
  icon: { display: 'inline-flex', color: { default: 'inherit' } },
  panel: {
    minWidth: 0,
    outline: 'none',
    transitionProperty: 'opacity, transform',
    transitionDuration: '220ms',
    transitionTimingFunction: 'cubic-bezier(0.2, 0, 0, 1)',
    opacity: { default: 1, ':is([data-starting-style])': 0 },
    transform: { default: 'none', ':is([data-starting-style])': 'translateY(4px)' },
  },
  // Glisse's tab bar (lg-tab-bar): a capsule of glass, 4px of it round tabs 72 by 52 (84 by 32 without icons),
  // icons over 10px labels; the selection is a well that lifts, held, into a lens 24px wider and 16px taller
  bar: {
    '--lg-foreground': glass.fg,
    '--lg-muted': glass.muted,
    '--lg-fill': glass.accent,
    '--lg-ring': colors.focus,
    '--lg-field-glass': glass.tint,
    '--lg-field-saturate': glass.saturate,
    '--lg-blur': glass.blur,
    fontFamily: font.sans,
    maxWidth: '100%',
    justifySelf: 'center',
  },
  barRoot: { display: 'contents' },
});

export type TabsProps = ComponentProps<typeof Root>;

/** Tabs (UI SDK). A row of tabs is a segmented control whose thumb lifts into a lens; a column, a sidebar's rows. */
export function Tabs({ className, style, orientation, ...props }: TabsProps) {
  const own = stylex.props(styles.root, orientation === 'vertical' && styles.rootVertical);
  return (
    <Shape.Provider value={{ root: true, vertical: orientation === 'vertical', bar: false }}>
      <Root orientation={orientation} {...props} {...merge(own, { className, style })} />
    </Shape.Provider>
  );
}

export type TabsListProps = Omit<ComponentProps<typeof ListPart>, 'children'> & {
  /** Its own glass capsule, for tabs floating over content. Without, a plain track. */
  glass?: boolean;
  /** A row's tabs fill the width, sharing it equally, as a stretched `SegmentedControl`'s segments do. */
  stretch?: boolean;
  children?: ReactNode;
};

export function TabsList(props: TabsListProps) {
  return useContext(Shape).vertical ? <VerticalList {...props} /> : <SegmentedList {...props} />;
}

function SegmentedList({ glass: floating, stretch, className, style, children, ...props }: TabsListProps) {
  const bar = useRef<HTMLDivElement>(null);
  const look = stylex.props(styles.list, !floating && styles.listTrack, stretch && styles.listStretch);
  return (
    <ListPart
      ref={bar}
      {...props}
      {...merge(withClass('lg-segmented', look), { className, style })}
      data-stretch={stretch ? '' : undefined}
    >
      <SelectionParts bar={bar} kind="segmented" faces={facesOf(children)} flat={!floating} equal={stretch}>
        {children}
      </SelectionParts>
    </ListPart>
  );
}

// a column already fills its width
function VerticalList({ glass: floating, stretch: _stretch, className, style, children, ...props }: TabsListProps) {
  const list = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  useLiquid(list, pill, {
    axis: 'y',
    lift: 0.03,
    fill,
    lens,
    attributes: ['style', 'data-selected', 'data-activation-direction'],
    measure: (el) => {
      const probe = el.querySelector<HTMLElement>('[data-slot="tabs-indicator"]');
      const box = probe && boxFromVars(probe, 'active-tab');
      if (!probe || !box) return null;
      return { box, key: itemAt(box, el.querySelectorAll(TAB), el), animate: probe.dataset.activationDirection !== 'none' };
    },
  });
  const own = stylex.props(styles.listVertical, floating && glassHost, floating && styles.listGlass);
  return (
    <ListPart ref={list} {...props} {...merge(own, { className, style })}>
      {floating && <GlassLayer />}
      <IndicatorPart {...stylex.props(styles.probe)}>
        <span ref={pill} {...stylex.props(styles.pill)} data-liquid-pill="">
          <span ref={fill} {...stylex.props(styles.fill)} />
          <span ref={lens} {...stylex.props(styles.lens)} />
        </span>
      </IndicatorPart>
      {children}
    </ListPart>
  );
}

export type TabsTabProps = ComponentProps<typeof TabPart> & {
  /** An icon before the label, or above it in a tab bar. */
  icon?: ReactNode;
  /** A red count on the icon (after the label without one), or `true` for a dot. It's read with the tab's name. */
  badge?: ChoiceBadge;
  /** What the badge adds to the tab's name, when the count alone would be unclear; a dot's is "new" otherwise. */
  badgeLabel?: string;
};

export function TabsTab({ icon, badge, badgeLabel, className, style, children, ...props }: TabsTabProps) {
  const shape = useContext(Shape);
  if (shape.vertical)
    return (
      <TabPart {...props} {...merge(stylex.props(styles.tabVertical), { className, style })}>
        {icon}
        <NamedLabel named={badgeName(badge, badgeLabel)}>{children as ReactNode}</NamedLabel>
        {badge !== undefined && <BadgeMark badge={badge} />}
      </TabPart>
    );
  return (
    <TabPart {...props} {...merge(withClass('lg-tab', stylex.props(!shape.bar && styles.tab)), { className, style })}>
      <span className="lg-tab-face">
        <ChoiceFace icon={icon} badge={badge} badgeLabel={badgeLabel}>
          {children as ReactNode}
        </ChoiceFace>
      </span>
    </TabPart>
  );
}

export function TabsTabIcon({ className, style, ...props }: ComponentProps<typeof IconPart>) {
  return <IconPart {...props} {...merge(stylex.props(styles.icon), { className, style })} />;
}

export function TabsPanel({ className, style, ...props }: ComponentProps<typeof PanelPart>) {
  return <PanelPart {...props} {...merge(stylex.props(styles.panel), { className, style })} />;
}

export type TabBarProps = Omit<ComponentProps<typeof ListPart>, 'children'> &
  Pick<TabsProps, 'value' | 'defaultValue' | 'onValueChange'> & { children?: ReactNode };

/**
 * iOS 26's tab bar (UI SDK's tabs): a capsule of glass whose selection springs between the tabs, lifts while held
 * into a lens that magnifies the icons and labels under it, follows a drag and settles where it's let go. Inside
 * `Tabs` it is that root's list, its panels elsewhere on the page; on its own it keeps its own value.
 */
export function TabBar({ value, defaultValue, onValueChange, className, style, children, ...props }: TabBarProps) {
  const shape = useContext(Shape);
  const bar = useRef<HTMLDivElement>(null);
  const faces = facesOf(children);
  const list = (
    <Shape.Provider value={{ root: true, vertical: false, bar: true }}>
      <ListPart
        ref={bar}
        {...props}
        {...merge(withClass('lg-tab-bar', stylex.props(styles.bar)), { className, style })}
        data-icons={faces.some((face) => face.icon !== undefined) ? '' : undefined}
      >
        <SelectionParts bar={bar} kind="tab-bar" faces={faces}>
          {children}
        </SelectionParts>
      </ListPart>
    </Shape.Provider>
  );
  if (shape.root) return list;
  return (
    <Root value={value} defaultValue={defaultValue} onValueChange={onValueChange} {...stylex.props(styles.barRoot)}>
      {list}
    </Root>
  );
}

export type TabBarItemProps = TabsTabProps;

/** A tab of a TabBar: its `icon` over its label, and a `badge` on the icon. */
export const TabBarItem = TabsTab;
