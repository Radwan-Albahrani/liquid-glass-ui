import * as stylex from '@stylexjs/stylex';
import { Checkbox as CheckboxRoot, CheckboxIndicator } from '@ui-sdk/react/checkbox';
import { Radio as RadioRoot, RadioGroup as RadioGroupRoot, RadioIndicator } from '@ui-sdk/react/radio';
import { Toggle, ToggleGroup } from '@ui-sdk/react/toggle';
import type { ComponentProps, ReactNode } from 'react';
import { easing } from '../tokens/motion.stylex';
import { colors, font, media, radius, space, text } from '../tokens/tokens.stylex';
import { Icon } from './Icon';
import { merge } from './merge';

const checked = ':is([data-checked], [data-indeterminate])';
const holdsChecked = ':has([data-checked])';

const styles = stylex.create({
  box: {
    flexShrink: 0,
    display: 'inline-grid',
    placeItems: 'center',
    width: 22,
    height: 22,
    padding: 0,
    borderWidth: 0,
    borderRadius: 999,
    backgroundColor: { default: 'transparent', [checked]: colors.accentFill },
    boxShadow: { default: `inset 0 0 0 1.5px ${colors.line2}`, [checked]: 'none' },
    color: colors.onAccent,
    cursor: 'pointer',
    transitionProperty: 'background-color, box-shadow',
    transitionDuration: { default: '160ms', [media.still]: '0s' },
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 2,
    opacity: { default: 1, ':is([data-disabled])': 0.45 },
  },
  mark: {
    display: 'inline-flex',
    transitionProperty: 'transform, opacity',
    transitionDuration: { default: easing.pressMs, [media.still]: '0s' },
    transitionTimingFunction: easing.press,
    transform: { default: 'none', ':is([data-starting-style], [data-ending-style])': 'scale(0.4)' },
    opacity: { default: 1, ':is([data-starting-style], [data-ending-style])': 0 },
  },
  dot: { width: 10, height: 10, borderRadius: 999, backgroundColor: colors.onAccent },
  group: { display: 'grid', gap: space.sm },
  row: { display: 'flex', alignItems: 'center', gap: space.lg, cursor: 'pointer', fontSize: text.body },
  card: {
    display: 'grid',
    gridTemplateColumns: '22px minmax(0, 1fr)',
    gap: space.lg,
    alignItems: 'start',
    padding: space.xl,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    boxShadow: { default: `inset 0 0 0 1px ${colors.line}`, [holdsChecked]: `inset 0 0 0 2px ${colors.accent}` },
    cursor: 'pointer',
    transitionProperty: 'box-shadow',
    transitionDuration: '160ms',
  },
  cardTitle: { display: 'block', fontWeight: 600, fontSize: text.body },
  cardHelp: { display: 'block', marginTop: 2, color: colors.muted, fontSize: text.footnote },
  chips: { display: 'flex', flexWrap: 'wrap', gap: space.sm },
  chip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: space.xs,
    height: { default: 34, [media.desktop]: 28 },
    paddingInline: space.lg,
    borderWidth: 0,
    borderRadius: radius.pill,
    backgroundColor: { default: colors.idleSoft, ':hover': colors.press, ':is([data-pressed])': colors.fg },
    color: { default: colors.fg, ':is([data-pressed])': colors.panel },
    fontFamily: font.sans,
    fontSize: { default: text.subhead, [media.desktop]: text.footnote },
    fontWeight: 600,
    cursor: 'pointer',
    transitionProperty: 'background-color, color',
    transitionDuration: '140ms',
    outline: { default: 'none', ':focus-visible': `2px solid ${colors.focus}` },
    outlineOffset: 2,
  },
  count: { fontVariantNumeric: 'tabular-nums', opacity: 0.7 },
});

/** A round iOS checkbox (UI SDK's checkbox). Wrap it with its text in a <label>. */
export function Checkbox({ className, style, ...props }: Omit<ComponentProps<typeof CheckboxRoot>, 'children'>) {
  return (
    <CheckboxRoot {...props} {...merge(stylex.props(styles.box), { className, style })}>
      <CheckboxIndicator {...stylex.props(styles.mark)}>
        <Icon name="check" size={14} strokeWidth={3} />
      </CheckboxIndicator>
    </CheckboxRoot>
  );
}

export function RadioGroup({ className, style, ...props }: ComponentProps<typeof RadioGroupRoot>) {
  return <RadioGroupRoot {...props} {...merge(stylex.props(styles.group), { className, style })} />;
}

export function Radio({ className, style, ...props }: Omit<ComponentProps<typeof RadioRoot>, 'children'>) {
  return (
    <RadioRoot {...props} {...merge(stylex.props(styles.box), { className, style })}>
      <RadioIndicator {...stylex.props(styles.mark, styles.dot)} />
    </RadioRoot>
  );
}

/** A checkbox with its text, as a row: the whole row toggles it. */
export const CheckboxRow = ({
  children,
  ...props
}: Omit<ComponentProps<typeof CheckboxRoot>, 'children'> & { children: ReactNode }) => (
  <label {...stylex.props(styles.row)}>
    <Checkbox {...props} />
    {children}
  </label>
);

/** A radio with its text, as a row. */
export const RadioRow = ({ value, children, disabled }: { value: string; children: ReactNode; disabled?: boolean }) => (
  <label {...stylex.props(styles.row)}>
    <Radio value={value} disabled={disabled} />
    {children}
  </label>
);

/** A radio as a selectable card: the whole card picks. */
export const RadioCard = ({ value, title, help }: { value: string; title: ReactNode; help?: ReactNode }) => (
  <label {...stylex.props(styles.card)}>
    <Radio value={value} />
    <span>
      <span {...stylex.props(styles.cardTitle)}>{title}</span>
      {help && <span {...stylex.props(styles.cardHelp)}>{help}</span>}
    </span>
  </label>
);

/** Filter chips (UI SDK's toggle group): pressing the pressed one clears it unless `required`. */
export function ChipGroup({
  options,
  value,
  onValueChange,
  multiple,
  'aria-label': label,
}: {
  options: { value: string; label: ReactNode; count?: number }[];
  value: string[];
  onValueChange: (value: string[]) => void;
  multiple?: boolean;
  'aria-label': string;
}) {
  return (
    <ToggleGroup
      value={value}
      onValueChange={onValueChange}
      multiple={multiple}
      aria-label={label}
      {...stylex.props(styles.chips)}
    >
      {options.map((o) => (
        <Toggle key={o.value} value={o.value} {...stylex.props(styles.chip)}>
          {o.label}
          {o.count !== undefined && <span {...stylex.props(styles.count)}>{o.count}</span>}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
