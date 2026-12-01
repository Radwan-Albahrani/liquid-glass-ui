import * as stylex from '@stylexjs/stylex';
import {
  createSegmentedControlController,
  SegmentedControl as Root,
  SegmentedControlIndicator as IndicatorPart,
  SegmentedControlItem as ItemPart,
} from '@ui-sdk/react/segmented-control';
import {
  createContext,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { boxFromVars, boxWithin, itemAt, useLiquid } from '../motion/liquid';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { GlassLayer, glassHost } from './Glass';
import { merge } from './merge';

const Shape = createContext({ glass: false, stretch: false });

const ITEM = '[data-slot="segmented-control-item"]';

const styles = stylex.create({
  root: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'stretch',
    justifySelf: 'start',
    alignSelf: 'start',
    width: 'fit-content',
    maxWidth: '100%',
    padding: 2,
    borderRadius: radius.pill,
    backgroundColor: glass.track,
    // a horizontal drag moves the thumb; a vertical one still scrolls the page
    touchAction: 'pan-y',
    WebkitTapHighlightColor: 'transparent',
    userSelect: 'none',
  },
  glass: { padding: 4, backgroundColor: 'transparent' },
  stretch: { display: 'flex', width: '100%', justifySelf: 'stretch' },
  // UI SDK's indicator part: it measures the checked item into its CSS variables; the pill inside is drawn by
  // the liquid indicator from them
  probe: { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0, borderRadius: 'inherit' },
  pill: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0 0',
    willChange: 'transform',
    borderRadius: radius.pill,
    opacity: 0,
    pointerEvents: 'none',
  },
  fill: {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    backgroundColor: glass.thumb,
    boxShadow: glass.thumbShadow,
  },
  lens: {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    opacity: 0,
    backgroundColor: glass.lens,
    boxShadow: `inset 0 0 0 1px ${glass.lensRim}, inset 0 1px 1px ${glass.lensRim}, ${glass.liftShadow}`,
    backdropFilter: 'saturate(1.6) brightness(1.06)',
  },
  item: {
    position: 'relative',
    zIndex: 1,
    flexGrow: 0,
    flexShrink: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minWidth: 0,
    margin: 0,
    borderWidth: 0,
    borderRadius: radius.pill,
    backgroundColor: 'transparent',
    color: { default: glass.fg, ':is([data-disabled])': colors.faint },
    fontFamily: font.sans,
    fontSize: { default: text.subhead, [media.desktop]: text.footnote },
    fontWeight: 600,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    height: { default: 32, [media.desktop]: 26 },
    paddingInline: { default: space.xl, [media.desktop]: space.lg },
    cursor: { default: 'pointer', ':is([data-disabled])': 'default' },
    outline: 'none',
    // the focus ring sits on the item; the thumb under it shows the choice
    boxShadow: { default: 'none', ':focus-visible': `inset 0 0 0 2px ${colors.focus}` },
  },
  itemGlass: { height: { default: 36, [media.desktop]: 28 } },
  itemStretch: { flexGrow: 1, flexBasis: 0 },
});

export type SegmentedControlProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  /** Its own glass capsule, for a control floating over content. */
  glass?: boolean;
  /** Fill the width, segments sharing it equally. */
  stretch?: boolean;
  children?: ReactNode;
};

/**
 * One choice from a few, as a radio group (UI SDK's segmented control). The thumb is measured from the checked
 * item by UI SDK at any width, and springs there, stretching toward it and settling; press it and drag to choose.
 */
export function SegmentedControl({
  glass: floating,
  stretch,
  controller: given,
  className,
  style,
  children,
  ...props
}: SegmentedControlProps) {
  const root = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const [own] = useState(() => createSegmentedControlController());
  const controller = given ?? own;
  const liquid = useLiquid(root, pill, {
    axis: 'x',
    fill,
    lens,
    attributes: ['style', 'data-checked', 'data-activation-direction'],
    measure: (el) => {
      const probe = el.querySelector<HTMLElement>('[data-slot="segmented-control-indicator"]');
      const box = probe && boxFromVars(probe, 'segmented-control-indicator');
      if (!probe || !box) return null;
      return { box, key: itemAt(box, el.querySelectorAll(ITEM), el), animate: probe.dataset.activationDirection !== 'none' };
    },
  });

  const drag = (down: ReactPointerEvent<HTMLDivElement>) => {
    const el = root.current;
    const item = (down.target as Element).closest<HTMLElement>(ITEM);
    if (!el || !item?.hasAttribute('data-checked') || item.hasAttribute('data-disabled') || down.button !== 0) return;
    const items = [...el.querySelectorAll<HTMLElement>(ITEM)];
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) return;
    const start = boxWithin(item, el);
    const min = boxWithin(first, el).x;
    const max = boxWithin(last, el);
    const scale = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
    const x0 = down.clientX;
    let dragging = false;
    liquid.current?.press(true);
    const move = (e: PointerEvent) => {
      const dx = (e.clientX - x0) / scale;
      if (!dragging && Math.abs(dx) < 6) return;
      dragging = true;
      const x = Math.min(max.x + max.w - start.w, Math.max(min, start.x + dx));
      liquid.current?.follow({ ...start, x });
    };
    const up = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      liquid.current?.press(false);
      if (!dragging) return;
      const at = liquid.current?.rect();
      const mid = at ? at.x + at.w / 2 : 0;
      const nearest = items
        .filter((i) => !i.hasAttribute('data-disabled'))
        .map((i) => ({ i, d: Math.abs(boxWithin(i, el).x + boxWithin(i, el).w / 2 - mid) }))
        .sort((p, q) => p.d - q.d)[0]?.i;
      const value = nearest?.dataset.value ?? nearest?.querySelector('input')?.value;
      if (nearest && value !== undefined && !nearest.hasAttribute('data-checked')) controller.setValue(value);
      else liquid.current?.move(start, true);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  };

  const look = stylex.props(styles.root, floating && glassHost, floating && styles.glass, stretch && styles.stretch);
  return (
    <Root
      ref={root}
      controller={controller}
      {...props}
      {...merge(look, { className, style })}
      data-stretch={stretch ? '' : undefined}
      data-glass={floating ? '' : undefined}
      onPointerDown={drag}
    >
      {floating && <GlassLayer />}
      <IndicatorPart {...stylex.props(styles.probe)}>
        <span ref={pill} {...stylex.props(styles.pill)} data-liquid-pill="">
          <span ref={fill} {...stylex.props(styles.fill)} />
          <span ref={lens} {...stylex.props(styles.lens)} />
        </span>
      </IndicatorPart>
      <Shape.Provider value={{ glass: !!floating, stretch: !!stretch }}>{children}</Shape.Provider>
    </Root>
  );
}

export type SegmentedControlItemProps = ComponentProps<typeof ItemPart>;

export function SegmentedControlItem({ className, style, ...props }: SegmentedControlItemProps) {
  const shape = useContext(Shape);
  const own = stylex.props(styles.item, shape.glass && styles.itemGlass, shape.stretch && styles.itemStretch);
  return <ItemPart data-value={props.value} {...props} {...merge(own, { className, style })} />;
}
