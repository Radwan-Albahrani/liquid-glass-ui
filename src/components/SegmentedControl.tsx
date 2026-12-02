import * as stylex from '@stylexjs/stylex';
import { SegmentedControl as Root, SegmentedControlItem as ItemPart } from '@ui-sdk/react/segmented-control';
import { createContext, useContext, useRef, type ComponentProps, type ReactNode } from 'react';
import { colors, font, glass } from '../tokens/tokens.stylex';
import { merge } from './merge';
import { ChoiceFace, facesOf, SelectionParts, withClass } from './Selection';

const Shape = createContext({ stretch: false });

export type SegmentedControlSize = 'sm' | 'md' | 'lg';

const styles = stylex.create({
  // Glisse's segmented control (lg-segmented), measured from UIKit: a 32px capsule, segments as wide as the widest
  // with 13px labels, and a thumb inset 2px; held, the thumb lifts into a lens 24px wider and 16px taller
  root: {
    '--lg-tab-width': 'auto',
    '--lg-segment-label': glass.fg,
    '--lg-foreground': glass.fg,
    '--lg-ring': colors.focus,
    '--lg-field-glass': glass.tint,
    '--lg-field-saturate': glass.saturate,
    '--lg-blur': glass.blur,
    justifySelf: 'start',
    alignSelf: 'start',
    maxWidth: '100%',
    fontFamily: font.sans,
  },
  // in content rather than over it: a plain track, as iOS draws one on a grouped page
  track: {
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
  stretch: { display: 'flex', width: '100%', justifySelf: 'stretch' },
  item: {
    minWidth: 84,
    paddingInline: 14,
    whiteSpace: 'nowrap',
    fontWeight: { default: 400, ':is([data-checked])': 500 },
    opacity: { default: 1, ':is([data-disabled])': 0.4 },
    cursor: { default: 'pointer', ':is([data-disabled])': 'default' },
  },
  // squeezed narrower than its labels, a row grows past its box (to scroll) rather than labels running together
  itemStretch: { minWidth: 'max-content' },
});

export type SegmentedControlProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  /** Its own glass capsule, for a control floating over content. Without, a plain track. */
  glass?: boolean;
  /** Fill the width, segments sharing it equally. */
  stretch?: boolean;
  /** Its height: `sm` 28, `md` 32 (the default) or `lg` 40 px. */
  size?: SegmentedControlSize;
  children?: ReactNode;
};

/**
 * One choice from a few, as a radio group (UI SDK's segmented control), drawn as iOS 26's: the thumb springs to
 * the checked segment; press it and it lifts into a lens over the labels, drag it and it follows, let go and it
 * settles on the segment under it. Segments are as wide as the widest.
 */
export function SegmentedControl({
  glass: floating,
  stretch,
  size,
  className,
  style,
  children,
  ...props
}: SegmentedControlProps) {
  const bar = useRef<HTMLDivElement>(null);
  const look = stylex.props(styles.root, !floating && styles.track, stretch && styles.stretch);
  return (
    <Root
      ref={bar}
      {...props}
      {...merge(withClass('lg-segmented', look), { className, style })}
      data-size={size}
      data-stretch={stretch ? '' : undefined}
      data-glass={floating ? '' : undefined}
    >
      <SelectionParts bar={bar} kind="segmented" faces={facesOf(children)} flat={!floating} equal>
        <Shape.Provider value={{ stretch: !!stretch }}>{children}</Shape.Provider>
      </SelectionParts>
    </Root>
  );
}

export type SegmentedControlItemProps = ComponentProps<typeof ItemPart>;

export function SegmentedControlItem({ className, style, children, ...props }: SegmentedControlItemProps) {
  const shape = useContext(Shape);
  const own = stylex.props(styles.item, shape.stretch && styles.itemStretch);
  return (
    <ItemPart data-value={props.value} {...props} {...merge(withClass('lg-tab', own), { className, style })}>
      <span className="lg-tab-face">
        <ChoiceFace>{children as ReactNode}</ChoiceFace>
      </span>
    </ItemPart>
  );
}
