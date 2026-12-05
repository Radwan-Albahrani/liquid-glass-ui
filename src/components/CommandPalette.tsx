import * as stylex from '@stylexjs/stylex';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@ui-sdk/react/command';
import { Dialog, DialogBackdrop, DialogContent } from '@ui-sdk/react/dialog';
import type { ComponentProps, ReactNode } from 'react';
import { colors, duration, font, layer, media, radius, size, space, text, type } from '../tokens/tokens.stylex';
import { Icon } from './Icon';

const fading = ':is([data-starting-style], [data-ending-style])';

const styles = stylex.create({
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: layer.palette,
    backgroundColor: colors.scrim,
    transitionProperty: 'opacity',
    transitionDuration: duration.base,
    opacity: { default: 1, [fading]: 0 },
  },
  // solid, not glass: it holds a long list over a dimmed page, and a solid panel costs a phone nothing to move
  panel: {
    position: 'fixed',
    zIndex: layer.palette,
    top: { default: 'calc(var(--visual-viewport-top, 0px) + env(safe-area-inset-top) + 8px)', [media.desktop]: '12vh' },
    left: 0,
    right: 0,
    marginInline: 'auto',
    width: { default: 'calc(100% - 16px)', [media.desktop]: 'min(640px, calc(100% - 32px))' },
    maxHeight: {
      default: 'calc(var(--visual-viewport-height, 100dvh) - env(safe-area-inset-top) - 16px)',
      [media.desktop]: '70vh',
    },
    display: 'grid',
    gridTemplateRows: 'auto minmax(0, 1fr) auto',
    borderRadius: radius.lg,
    backgroundColor: colors.raised,
    boxShadow: `0 0 0 0.5px ${colors.separator}, 0 18px 50px rgb(0 0 0 / 0.3)`,
    color: colors.fg,
    outline: 'none',
    overflow: 'hidden',
    transformOrigin: '50% 0',
    transitionProperty: 'transform, opacity',
    transitionDuration: duration.base,
    transitionTimingFunction: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
    transform: { default: 'none', [fading]: 'translateY(-8px) scale(0.98)' },
    opacity: { default: 1, [fading]: 0 },
  },
  command: { display: 'contents' },
  field: {
    display: 'flex',
    alignItems: 'center',
    gap: space.md,
    minHeight: size.touch,
    paddingInline: space.xl,
    paddingBlock: space.sm,
    borderBottomWidth: 0.5,
    borderBottomStyle: 'solid',
    borderBottomColor: colors.separator,
    color: colors.muted,
  },
  input: {
    flexGrow: 1,
    minWidth: 0,
    height: size.touch,
    borderWidth: 0,
    padding: 0,
    backgroundColor: 'transparent',
    color: colors.fg,
    fontFamily: font.sans,
    // 17px on a phone keeps iOS from zooming into the field
    fontSize: type.body,
    outline: 'none',
    '::placeholder': { color: colors.faint },
  },
  list: { overflowY: 'auto', overscrollBehavior: 'contain', paddingBlock: space.sm },
  empty: {
    paddingBlock: space.xxl,
    paddingInline: space.xl,
    textAlign: 'center',
    fontSize: type.subhead,
    color: colors.muted,
    display: { default: 'none', ':is([data-empty])': 'block' },
  },
  groupLabel: {
    paddingInline: space.xl,
    paddingTop: space.md,
    paddingBottom: space.xs,
    fontSize: type.groupHeader,
    fontWeight: 600,
    letterSpacing: '0.02em',
    textTransform: 'uppercase',
    color: colors.muted,
  },
  item: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: space.lg,
    minHeight: size.row,
    marginInline: space.sm,
    paddingInline: space.md,
    borderRadius: radius.sm,
    cursor: 'pointer',
    backgroundColor: { default: 'transparent', ':is([data-highlighted])': colors.accentSoft },
    opacity: { default: 1, ':is([data-disabled])': 0.45, ':is([data-pending])': 0.6 },
  },
  itemIcon: {
    display: 'inline-grid',
    placeItems: 'center',
    width: size.tile,
    height: size.tile,
    borderRadius: radius.tile,
    backgroundColor: colors.idleSoft,
    color: colors.fg,
    fontSize: text.subhead,
  },
  body: { display: 'grid', minWidth: 0 },
  title: { fontSize: type.body, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  hint: { fontSize: type.footnote, color: colors.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  shortcut: { fontSize: type.footnote, color: colors.faint, fontVariantNumeric: 'tabular-nums' },
  footer: {
    display: { default: 'none', [media.desktop]: 'flex' },
    gap: space.lg,
    paddingInline: space.xl,
    paddingBlock: space.sm,
    borderTopWidth: 0.5,
    borderTopStyle: 'solid',
    borderTopColor: colors.separator,
    fontSize: type.footnote,
    color: colors.faint,
  },
});

/**
 * A command palette: search what there is and run what it finds, from the keyboard (⌘K on a desktop) or a pull
 * on a phone. Commands are `PaletteItem`s in `PaletteGroup`s; `onAction` gets the value of the one that ran.
 */
export function CommandPalette({
  open,
  onOpenChange,
  label = 'Search and run',
  placeholder = 'Search or type a command',
  empty = 'Nothing matches',
  footer,
  children,
  ...command
}: Pick<ComponentProps<typeof Command>, 'query' | 'onQueryChange' | 'onAction' | 'filter' | 'status'> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label?: string;
  placeholder?: string;
  empty?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop {...stylex.props(styles.backdrop)} />
      <DialogContent aria-label={label} {...stylex.props(styles.panel)}>
        <Command {...command} {...stylex.props(styles.command)}>
          <div {...stylex.props(styles.field)}>
            <Icon name="search" />
            <CommandInput aria-label={label} placeholder={placeholder} {...stylex.props(styles.input)} />
          </div>
          <CommandList {...stylex.props(styles.list)}>{children}</CommandList>
          <CommandEmpty {...stylex.props(styles.empty)}>{empty}</CommandEmpty>
        </Command>
        {footer && <div {...stylex.props(styles.footer)}>{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}

export function PaletteGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <CommandGroup>
      <CommandGroupLabel {...stylex.props(styles.groupLabel)}>{label}</CommandGroupLabel>
      {children}
    </CommandGroup>
  );
}

/** One command: a glyph, a title, one line of hint, and the keys that run it. `title` is what the search matches. */
export function PaletteItem({
  value,
  title,
  hint,
  icon,
  shortcut,
  keywords,
  disabled,
  onSelect,
}: {
  value: string;
  title: string;
  hint?: ReactNode;
  icon?: ReactNode;
  shortcut?: string;
  keywords?: string[];
  disabled?: boolean;
  onSelect?: ComponentProps<typeof CommandItem>['onSelect'];
}) {
  return (
    <CommandItem
      value={value}
      label={title}
      keywords={keywords}
      shortcut={shortcut}
      disabled={disabled}
      onSelect={onSelect}
      {...stylex.props(styles.item)}
    >
      <span aria-hidden {...stylex.props(styles.itemIcon)}>
        {icon ?? <Icon name="forward" />}
      </span>
      <span {...stylex.props(styles.body)}>
        <span {...stylex.props(styles.title)}>{title}</span>
        {hint && <span {...stylex.props(styles.hint)}>{hint}</span>}
      </span>
      {shortcut ? <CommandShortcut {...stylex.props(styles.shortcut)} /> : <span />}
    </CommandItem>
  );
}
