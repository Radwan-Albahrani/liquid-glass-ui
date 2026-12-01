import type { CSSProperties } from 'react';

type ClassName<S> = string | ((state: S) => string | undefined) | undefined;
type Style<S> = CSSProperties | ((state: S) => CSSProperties | undefined) | undefined;

/** Puts the kit's StyleX class and style before a caller's own, keeping UI SDK's state functions working. */
export function merge<S>(
  own: { className?: string; style?: CSSProperties },
  extra: { className?: ClassName<S>; style?: Style<S> },
): { className: ClassName<S>; style: Style<S> } {
  const { className, style } = extra;
  return {
    className:
      typeof className === 'function'
        ? (state: S) => [own.className, className(state)].filter(Boolean).join(' ')
        : [own.className, className].filter(Boolean).join(' ') || undefined,
    style: typeof style === 'function' ? (state: S) => ({ ...own.style, ...style(state) }) : { ...own.style, ...style },
  };
}
