import * as stylex from '@stylexjs/stylex';
import {
  Field as Root,
  FieldDescription as DescriptionPart,
  FieldError as ErrorPart,
  FieldLabel as LabelPart,
} from '@ui-sdk/react/field';
import { Input as InputPart, InputClear, InputGroup } from '@ui-sdk/react/input';
import { Textarea as TextareaPart } from '@ui-sdk/react/textarea';
import type { ComponentProps } from 'react';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { GlassLayer, glassHost } from './Glass';
import { Icon } from './Icon';
import { merge } from './merge';

const invalid = ':is([aria-invalid="true"], [data-invalid])';

const styles = stylex.create({
  field: { display: 'grid', gap: space.sm, minWidth: 0 },
  label: { fontSize: text.footnote, fontWeight: 600, color: colors.muted, paddingInline: space.xs },
  description: { margin: 0, fontSize: text.footnote, color: colors.muted, paddingInline: space.xs },
  error: { margin: 0, fontSize: text.footnote, color: colors.bad, paddingInline: space.xs },
  // content fields are solid: a filled well, no hairline, the iOS grouped look
  input: {
    width: '100%',
    minWidth: 0,
    height: { default: 44, [media.desktop]: 34 },
    paddingInline: space.lg,
    borderWidth: 0,
    borderRadius: { default: radius.sm, [media.desktop]: radius.xs },
    backgroundColor: colors.panel,
    color: colors.fg,
    fontFamily: font.sans,
    fontSize: { default: text.body, [media.desktop]: text.subhead },
    outline: 'none',
    boxShadow: {
      default: `inset 0 0 0 1px ${colors.line}`,
      ':focus-visible': `inset 0 0 0 2px ${colors.focus}`,
      [invalid]: `inset 0 0 0 2px ${colors.bad}`,
    },
    '::placeholder': { color: colors.faint },
  },
  textarea: {
    height: 'auto',
    minHeight: 96,
    paddingBlock: space.md,
    lineHeight: 1.4,
    resize: 'vertical',
  },
  search: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: space.sm,
    height: { default: 40, [media.desktop]: 34 },
    paddingInline: space.lg,
    borderRadius: radius.pill,
    backgroundColor: glass.track,
    color: glass.muted,
    minWidth: 0,
    boxShadow: { default: 'none', ':focus-within': `inset 0 0 0 2px ${colors.focus}` },
  },
  searchGlass: {
    backgroundColor: 'transparent',
    boxShadow: {
      default: `0 0 0 0.5px ${glass.edge}, ${glass.shadow}`,
      ':focus-within': `0 0 0 2px ${colors.focus}, ${glass.shadow}`,
    },
  },
  searchInput: {
    flexGrow: 1,
    minWidth: 0,
    height: '100%',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: glass.fg,
    fontFamily: font.sans,
    fontSize: { default: text.body, [media.desktop]: text.subhead },
    outline: 'none',
    '::placeholder': { color: glass.muted },
    '::-webkit-search-cancel-button': { display: 'none' },
  },
  clear: {
    display: { default: 'inline-grid', ':is([hidden])': 'none' },
    placeItems: 'center',
    width: 20,
    height: 20,
    padding: 0,
    borderWidth: 0,
    borderRadius: radius.pill,
    backgroundColor: glass.muted,
    color: colors.panel,
    cursor: 'pointer',
    flexShrink: 0,
  },
});

export function Field({ className, style, ...props }: ComponentProps<typeof Root>) {
  return <Root {...props} {...merge(stylex.props(styles.field), { className, style })} />;
}

export function FieldLabel({ className, style, ...props }: ComponentProps<typeof LabelPart>) {
  return <LabelPart {...props} {...merge(stylex.props(styles.label), { className, style })} />;
}

export function FieldDescription({ className, style, ...props }: ComponentProps<typeof DescriptionPart>) {
  return <DescriptionPart {...props} {...merge(stylex.props(styles.description), { className, style })} />;
}

export function FieldError({ className, style, ...props }: ComponentProps<typeof ErrorPart>) {
  return <ErrorPart {...props} {...merge(stylex.props(styles.error), { className, style })} />;
}

export function Input({ className, style, ...props }: ComponentProps<typeof InputPart>) {
  return <InputPart {...props} {...merge(stylex.props(styles.input), { className, style })} />;
}

export function Textarea({ className, style, ...props }: ComponentProps<typeof TextareaPart>) {
  return <TextareaPart {...props} {...merge(stylex.props(styles.input, styles.textarea), { className, style })} />;
}

/** A search capsule: glass when it floats in a toolbar, a soft well inside content. */
export function SearchField({
  glass: floating,
  clearLabel = 'Clear',
  className,
  style,
  ...props
}: ComponentProps<typeof InputPart> & { glass?: boolean; clearLabel?: string }) {
  return (
    <InputGroup {...stylex.props(styles.search, floating && glassHost, floating && styles.searchGlass)}>
      {floating && <GlassLayer />}
      <Icon name="search" />
      <InputPart type="search" {...props} {...merge(stylex.props(styles.searchInput), { className, style })} />
      <InputClear aria-label={clearLabel} {...stylex.props(styles.clear)}>
        <Icon name="close" size={12} strokeWidth={3} />
      </InputClear>
    </InputGroup>
  );
}
