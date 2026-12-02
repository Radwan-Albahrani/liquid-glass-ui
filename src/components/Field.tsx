import * as stylex from '@stylexjs/stylex';
import {
  Field as Root,
  FieldDescription as DescriptionPart,
  FieldError as ErrorPart,
  FieldLabel as LabelPart,
} from '@ui-sdk/react/field';
import { Button as ButtonPart } from '@ui-sdk/react/button';
import { createInputController, Input as InputPart, InputClear, InputGroup } from '@ui-sdk/react/input';
import { Textarea as TextareaPart } from '@ui-sdk/react/textarea';
import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { springs } from '../motion/presets';
import { createSpring, type Spring } from '../motion/spring';
import { colors, font, glass, media, radius, space, text } from '../tokens/tokens.stylex';
import { buttonLook, ButtonFace, usePressRef } from './Button';
import { GlassLayer, glassHost, type GlassWeight } from './Glass';
import { Icon } from './Icon';
import { merge } from './merge';
import { pressRef } from './press';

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

/* The search button that becomes the search bar, as iOS 26 has it: the circle's glass stretches out into the field
   and back on Glisse's button-width spring (github.com/0kzh/glisse, MIT), the magnifier staying put while the
   field's text comes in beside it, and a close circle grows in where the button was. */

const GAP = 8;

const expanding = stylex.create({
  row: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexGrow: 1,
    minWidth: 0,
    pointerEvents: 'none',
  },
  // what docks: the results over the line the field and the close circle share
  dock: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    flexGrow: 1,
    minWidth: 0,
  },
  // fixed over the visible viewport; place() sets where and how big
  docked: {
    position: 'fixed',
    zIndex: 40,
    top: 0,
    left: 0,
    boxSizing: 'border-box',
    paddingBlock: GAP,
    paddingInline: space.xl,
  },
  results: {
    flexShrink: 1,
    minHeight: 0,
    marginBottom: GAP,
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    pointerEvents: 'auto',
  },
  line: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 0,
  },
  field: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flexShrink: 0,
    height: { default: 44, [media.desktop]: 34 },
    paddingInlineEnd: space.md,
    borderRadius: radius.pill,
    overflow: 'clip',
    pointerEvents: 'auto',
    // a ring for the keyboard only: pressed, the caret says enough (Glisse's field)
    boxShadow: {
      default: `0 0 0 0.5px ${glass.edge}, ${glass.shadow}`,
      ':is([data-focus-ring])': `0 0 0 2px ${colors.focus}, ${glass.shadow}`,
    },
  },
  large: { height: 56 },
  glyph: {
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    alignSelf: 'stretch',
    aspectRatio: '1',
    color: { default: glass.fg, ':is([data-open] > *)': glass.muted },
    transitionProperty: 'color',
    transitionDuration: { default: '180ms', [media.still]: '0s' },
  },
  // the closed field is one button over all of it
  opener: {
    position: 'absolute',
    inset: 0,
    margin: 0,
    padding: 0,
    borderWidth: 0,
    borderRadius: 'inherit',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    outline: 'none',
    WebkitTapHighlightColor: 'transparent',
  },
  close: {
    position: 'absolute',
    insetInlineEnd: 0,
    insetBlock: 0,
    display: 'flex',
    alignItems: 'center',
    pointerEvents: 'auto',
    transform: 'scale(0)',
    visibility: 'hidden',
  },
});

export type ExpandingSearchProps = Omit<ComponentProps<typeof InputPart>, 'size' | 'children'> & {
  /** Names the button, and the field once open. */
  label?: string;
  closeLabel?: string;
  clearLabel?: string;
  /** `md` matches the bar's circles; `lg` the floating button's. */
  size?: 'md' | 'lg';
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** The open field's glass. `thick` (the default) keeps its text readable over busy content; closed it's a glass button. */
  weight?: GlassWeight;
  /** Whether the open field frosts without bending what's behind it (the default). Closed, it bends as a button does. */
  flat?: boolean;
  /**
   * `viewport` docks the open field to the foot of the visible viewport (`visualViewport`), so on a phone it rides on
   * the keyboard or Safari's bar. It is `position: fixed`: keep it out from under an ancestor that clips.
   */
  dock?: 'viewport';
  /** Docked and open, what sits above the field (results); a function is given the height there is room for. */
  children?: ReactNode | ((room: { height: number }) => ReactNode);
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * A glass search button that stretches into a search field across the room its row has, and draws back into the
 * button on close, Escape, or being left empty. Give it the end of a toolbar row, or a row of its own along an edge.
 */
export function ExpandingSearch({
  label = 'Search',
  closeLabel = 'Close search',
  clearLabel = 'Clear',
  placeholder = 'Search',
  size = 'md',
  defaultExpanded = false,
  onExpandedChange,
  weight = 'thick',
  flat = true,
  dock,
  children,
  controller: given,
  className,
  style,
  onKeyDown,
  ...props
}: ExpandingSearchProps) {
  const [open, setOpen] = useState(defaultExpanded);
  const [own] = useState(createInputController);
  const [room, setRoom] = useState(0);
  const controller = given ?? own;
  const docked = open && dock === 'viewport';
  const row = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLSpanElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const spring = useRef<Spring | null>(null);
  const pressed = useRef(false);

  useLayoutEffect(() => {
    const r = line.current;
    const f = field.current;
    const x = close.current;
    if (!r || !f || !x) return;
    // p: 0 the button, 1 the field; its far end makes way for the close circle as it grows
    const paint = (p: number) => {
      const circle = f.offsetHeight;
      const full = Math.max(circle, r.clientWidth - circle - GAP);
      f.style.width = `${circle + (full - circle) * p}px`;
      f.style.marginInlineEnd = `${(circle + GAP) * clamp(p)}px`;
      const shown = String(clamp((p - 0.35) / 0.45));
      for (const part of f.querySelectorAll<HTMLElement>('[data-fades]')) part.style.opacity = shown;
      const q = clamp((p - 0.2) / 0.8);
      x.style.transform = `scale(${q})`;
      x.style.visibility = q > 0 ? 'visible' : 'hidden';
    };
    const s = createSpring(defaultExpanded ? 1 : 0, springs.morph, paint, 0.001);
    spring.current = s;
    paint(s.value);
    const resized = new ResizeObserver(() => {
      paint(s.value);
    });
    resized.observe(r);
    return () => {
      resized.disconnect();
      s.stop();
      spring.current = null;
    };
    // made once: `defaultExpanded` only places it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // docked: laid over the visible viewport, which shrinks above a phone's keyboard and moves as it scrolls
  useLayoutEffect(() => {
    const r = row.current;
    const d = dockRef.current;
    const l = line.current;
    if (!docked || !r || !d || !l) return;
    // the row keeps its place in the page while its field is away
    r.style.minHeight = `${l.offsetHeight}px`;
    const place = () => {
      const view = window.visualViewport;
      const top = view?.offsetTop ?? 0;
      const height = view?.height ?? window.innerHeight;
      // a transformed ancestor moves what's fixed, so it's placed from where it lands
      const box = d.getBoundingClientRect();
      d.style.top = `${top - (box.top - (parseFloat(d.style.top) || 0))}px`;
      d.style.left = `${(view?.offsetLeft ?? 0) - (box.left - (parseFloat(d.style.left) || 0))}px`;
      d.style.width = `${view?.width ?? window.innerWidth}px`;
      d.style.height = `${height}px`;
      // over the keyboard the home indicator's inset is under it; at the screen's foot the field clears it
      const covered = window.innerHeight - (top + height) > 1;
      d.style.paddingBottom = covered ? '' : `max(${GAP}px, env(safe-area-inset-bottom))`;
      const pad = getComputedStyle(d);
      const padding = (parseFloat(pad.paddingTop) || 0) + (parseFloat(pad.paddingBottom) || 0);
      setRoom(Math.max(0, Math.floor(height - padding - l.offsetHeight - GAP)));
    };
    place();
    const view = window.visualViewport;
    view?.addEventListener('resize', place);
    view?.addEventListener('scroll', place);
    window.addEventListener('resize', place);
    return () => {
      view?.removeEventListener('resize', place);
      view?.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
      r.style.minHeight = '';
      for (const key of ['top', 'left', 'width', 'height', 'paddingBottom'] as const) d.style[key] = '';
    };
  }, [docked]);

  const expand = () => {
    flushSync(() => {
      setOpen(true);
    });
    input.current?.focus({ preventScroll: true });
    spring.current?.set(1);
    onExpandedChange?.(true);
  };
  const collapse = (refocus: boolean) => {
    controller.clear();
    pressed.current = false;
    flushSync(() => {
      setOpen(false);
    });
    if (refocus) opener.current?.focus({ preventScroll: true });
    spring.current?.set(0);
    onExpandedChange?.(false);
  };
  const closeLook = buttonLook({ variant: 'circle', size });
  // it answers a press as a glass button does: closed it is one, and a press runs on into the opening
  const pressable = usePressRef(pressRef, field);

  return (
    <div
      ref={row}
      {...stylex.props(expanding.row)}
      onBlur={(e) => {
        // left empty, it goes back to being the button
        if (open && !row.current?.contains(e.relatedTarget) && !controller.getValue()) collapse(false);
      }}
    >
      <div ref={dockRef} data-docked={docked ? '' : undefined} {...stylex.props(expanding.dock, docked && expanding.docked)}>
        {docked && children !== undefined && (
          <div {...stylex.props(expanding.results)}>{typeof children === 'function' ? children({ height: room }) : children}</div>
        )}
        <div ref={line} {...stylex.props(expanding.line)}>
          <InputGroup
            ref={pressable}
            data-open={open ? '' : undefined}
            {...stylex.props(glassHost, expanding.field, size === 'lg' && expanding.large)}
            onPointerDownCapture={() => {
              pressed.current = true;
            }}
            onFocus={() => {
              field.current?.toggleAttribute('data-focus-ring', !pressed.current);
              pressed.current = false;
            }}
            onBlur={() => {
              field.current?.removeAttribute('data-focus-ring');
            }}
          >
            <GlassLayer weight={open ? weight : 'regular'} flat={open && flat} />
            <span {...stylex.props(expanding.glyph)}>
              <Icon name="search" />
            </span>
            <InputPart
              ref={input}
              type="search"
              aria-label={label}
              placeholder={placeholder}
              tabIndex={open ? undefined : -1}
              aria-hidden={open ? undefined : true}
              data-fades=""
              controller={controller}
              onKeyDown={(e) => {
                onKeyDown?.(e);
                if (e.key !== 'Escape' || e.defaultPrevented) return;
                e.preventDefault();
                collapse(true);
              }}
              {...props}
              {...merge(stylex.props(styles.searchInput), { className, style })}
            />
            <InputClear aria-label={clearLabel} data-fades="" {...stylex.props(styles.clear)}>
              <Icon name="close" size={12} strokeWidth={3} />
            </InputClear>
            {!open && (
              <ButtonPart
                ref={opener}
                aria-label={label}
                aria-expanded={false}
                {...stylex.props(expanding.opener)}
                onClick={expand}
              />
            )}
          </InputGroup>
          <span ref={close} {...stylex.props(expanding.close)}>
            <ButtonPart
              {...closeLook}
              aria-label={closeLabel}
              tabIndex={open ? undefined : -1}
              onClick={() => {
                collapse(true);
              }}
            >
              <ButtonFace variant="circle">
                <Icon name="close" />
              </ButtonFace>
            </ButtonPart>
          </span>
        </div>
      </div>
    </div>
  );
}
