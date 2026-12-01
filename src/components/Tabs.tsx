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

const TAB = '[data-slot="tabs-tab"]';
const Shape = createContext({ vertical: false, glass: false });

const styles = stylex.create({
  root: { display: 'grid', gap: space.xl, minWidth: 0 },
  rootVertical: { gridTemplateColumns: 'auto minmax(0, 1fr)', alignItems: 'start' },
  list: {
    position: 'relative',
    display: 'inline-flex',
    justifySelf: 'start',
    maxWidth: '100%',
    gap: space.xxs,
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: glass.track,
    overflowX: 'auto',
    scrollbarWidth: 'none',
    touchAction: 'pan-x pan-y',
  },
  listGlass: { backgroundColor: 'transparent', overflowX: 'visible' },
  listVertical: { flexDirection: 'column', borderRadius: radius.lg, padding: space.sm, justifySelf: 'stretch' },
  probe: { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 },
  pill: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0 0',
    willChange: 'transform',
    borderRadius: radius.pill,
    opacity: 0,
  },
  pillVertical: { borderRadius: radius.sm },
  fill: { position: 'absolute', inset: 0, borderRadius: 'inherit', backgroundColor: glass.thumb, boxShadow: glass.thumbShadow },
  lens: {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    opacity: 0,
    backgroundColor: glass.lens,
    boxShadow: `inset 0 0 0 1px ${glass.lensRim}, ${glass.liftShadow}`,
  },
  tab: {
    position: 'relative',
    zIndex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    gap: space.md,
    margin: 0,
    borderWidth: 0,
    borderRadius: radius.pill,
    backgroundColor: 'transparent',
    color: { default: glass.fg, ':is([data-disabled])': colors.faint },
    fontFamily: font.sans,
    fontSize: { default: text.subhead, [media.desktop]: text.footnote },
    fontWeight: 600,
    whiteSpace: 'nowrap',
    height: { default: 34, [media.desktop]: 28 },
    paddingInline: { default: space.xl, [media.desktop]: space.lg },
    cursor: 'pointer',
    outline: 'none',
    boxShadow: { default: 'none', ':focus-visible': `inset 0 0 0 2px ${colors.focus}` },
    WebkitTapHighlightColor: 'transparent',
  },
  tabVertical: {
    justifyContent: 'flex-start',
    borderRadius: radius.sm,
    height: { default: 44, [media.desktop]: 32 },
    fontWeight: 500,
    fontSize: { default: text.body, [media.desktop]: text.subhead },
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
});

export type TabsProps = ComponentProps<typeof Root>;

/** Tabs (UI SDK): one indicator glides between the tabs, the same liquid pill as the segmented control. */
export function Tabs({ className, style, orientation, ...props }: TabsProps) {
  const own = stylex.props(styles.root, orientation === 'vertical' && styles.rootVertical);
  return (
    <Shape.Provider value={{ vertical: orientation === 'vertical', glass: false }}>
      <Root orientation={orientation} {...props} {...merge(own, { className, style })} />
    </Shape.Provider>
  );
}

export type TabsListProps = Omit<ComponentProps<typeof ListPart>, 'children'> & { glass?: boolean; children?: ReactNode };

export function TabsList({ glass: floating, className, style, children, ...props }: TabsListProps) {
  const shape = useContext(Shape);
  const list = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  useLiquid(list, pill, {
    axis: shape.vertical ? 'y' : 'x',
    lift: shape.vertical ? 0.03 : 0.1,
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
  const own = stylex.props(
    styles.list,
    shape.vertical && styles.listVertical,
    floating && glassHost,
    floating && styles.listGlass,
  );
  return (
    <ListPart ref={list} {...props} {...merge(own, { className, style })}>
      {floating && <GlassLayer />}
      <IndicatorPart {...stylex.props(styles.probe)}>
        <span ref={pill} {...stylex.props(styles.pill, shape.vertical && styles.pillVertical)} data-liquid-pill="">
          <span ref={fill} {...stylex.props(styles.fill)} />
          <span ref={lens} {...stylex.props(styles.lens)} />
        </span>
      </IndicatorPart>
      {children}
    </ListPart>
  );
}

export function TabsTab({ className, style, ...props }: ComponentProps<typeof TabPart>) {
  const shape = useContext(Shape);
  return <TabPart {...props} {...merge(stylex.props(styles.tab, shape.vertical && styles.tabVertical), { className, style })} />;
}

export function TabsTabIcon({ className, style, ...props }: ComponentProps<typeof IconPart>) {
  return <IconPart {...props} {...merge(stylex.props(styles.icon), { className, style })} />;
}

export function TabsPanel({ className, style, ...props }: ComponentProps<typeof PanelPart>) {
  return <PanelPart {...props} {...merge(stylex.props(styles.panel), { className, style })} />;
}
